import type { TrackedTrade } from "@/store/types";
import { UNITS } from "./shared";

/** Column order for export and import. Screenshots are not included (they stay in the app). */
export const CSV_COLUMNS = ["date", "instrument", "direction", "entry", "exit", "size", "pnl", "unit", "result", "evidence", "source", "notes"] as const;

const quote = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** Neutralise spreadsheet formulas in free-text cells (prefix with an apostrophe). */
const safeText = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export function tradesToCsv(trades: TrackedTrade[]) {
  const rows = [...trades].sort((a, b) => a.date.localeCompare(b.date)).map((t) =>
    [t.date, safeText(t.instrument), t.direction, t.entry ?? "", t.exit ?? "", safeText(t.size), t.pnl, t.pnlUnit, t.result, t.evidence, safeText(t.source), safeText(t.notes)].map((v) => quote(String(v))).join(","),
  );
  return [CSV_COLUMNS.join(","), ...rows].join("\r\n") + "\r\n";
}

/** RFC 4180-style parser: quoted fields, escaped quotes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export type ImportRow = { line: number; trade: Omit<TrackedTrade, "id" | "traderId"> | null; errors: string[]; duplicate: boolean };

const unText = (v: string) => (v.startsWith("'") && /^'[=+\-@]/.test(v) ? v.slice(1) : v);
const optNum = (v: string): number | null | "bad" => {
  const t = v.trim().replace(/,/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : "bad";
};

export const tradeKey = (t: Pick<TrackedTrade, "date" | "instrument" | "pnl" | "pnlUnit" | "direction">) => `${new Date(t.date).toISOString()}|${t.instrument}|${t.direction}|${t.pnl}|${t.pnlUnit}`;

export function validateCsv(text: string, existing: TrackedTrade[]): { rows: ImportRow[]; headerError: string | null } {
  const table = parseCsv(text);
  if (table.length === 0) return { rows: [], headerError: "The file is empty." };
  const header = table[0].map((h) => h.trim().toLowerCase());
  const idx: Record<string, number> = {};
  for (const c of CSV_COLUMNS) idx[c] = header.indexOf(c);
  const missing = ["date", "instrument", "direction", "pnl", "unit", "result"].filter((c) => idx[c] < 0);
  if (missing.length) return { rows: [], headerError: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Export a CSV from the tracker to see the expected format.` };
  const seen = new Set(existing.map(tradeKey));
  const rows: ImportRow[] = table.slice(1).map((r, k) => {
    const get = (c: string) => (idx[c] >= 0 ? (r[idx[c]] ?? "").trim() : "");
    const errors: string[] = [];
    const d = new Date(get("date"));
    if (!get("date") || Number.isNaN(d.getTime())) errors.push("invalid date");
    const instrument = unText(get("instrument")).toUpperCase();
    if (!instrument) errors.push("no instrument");
    if (instrument.length > 24) errors.push("instrument too long");
    const direction = get("direction").toLowerCase();
    if (direction !== "long" && direction !== "short") errors.push("direction must be long or short");
    const entry = optNum(get("entry"));
    const exit = optNum(get("exit"));
    if (entry === "bad") errors.push("bad entry");
    if (exit === "bad") errors.push("bad exit");
    const pnlRaw = get("pnl").replace(/,/g, "").replace(/^\+/, "");
    const pnl = pnlRaw === "" ? 0 : Number(pnlRaw);
    if (!Number.isFinite(pnl)) errors.push("P&L is not a number");
    const unitRaw = get("unit");
    const unit = (UNITS as string[]).find((u) => u.toLowerCase() === unitRaw.toLowerCase()) as TrackedTrade["pnlUnit"] | undefined;
    if (!unit) errors.push(`unit must be one of ${UNITS.join(", ")}`);
    const result = get("result").toLowerCase() as TrackedTrade["result"];
    if (!["win", "loss", "breakeven", "open"].includes(result)) errors.push("result must be win, loss, breakeven or open");
    else if (Number.isFinite(pnl)) {
      if (result === "win" && pnl <= 0) errors.push("win with P&L ≤ 0");
      if (result === "loss" && pnl >= 0) errors.push("loss with P&L ≥ 0");
      if (result === "breakeven" && pnl !== 0) errors.push("breakeven must be 0");
    }
    const evRaw = get("evidence").toLowerCase() || "claimed";
    const evidence = (["verified", "screenshot", "claimed"].includes(evRaw) ? evRaw : null) as TrackedTrade["evidence"] | null;
    if (!evidence) errors.push("evidence must be verified, screenshot or claimed");
    if (errors.length) return { line: k + 2, trade: null, errors, duplicate: false };
    const trade = {
      date: d.toISOString(),
      instrument,
      direction: direction as "long" | "short",
      entry: entry as number | null,
      exit: exit as number | null,
      size: unText(get("size")).slice(0, 40),
      pnl,
      pnlUnit: unit!,
      result,
      evidence: evidence!,
      source: unText(get("source")),
      notes: unText(get("notes")),
    };
    const key = tradeKey(trade);
    const duplicate = seen.has(key);
    seen.add(key);
    return { line: k + 2, trade, errors, duplicate };
  });
  return { rows, headerError: rows.length ? null : "The file has a header but no trades." };
}

export function downloadText(filename: string, text: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿" + text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "trader";
