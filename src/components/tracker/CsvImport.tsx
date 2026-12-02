"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, FileSpreadsheet, Upload } from "lucide-react";
import { useStore, uid } from "@/store";
import type { TrackedTrade, TrackedTrader } from "@/store/types";
import { Badge, Button, cn, Modal } from "@/components/ui";
import { CSV_COLUMNS, validateCsv } from "./csv";
import { EVIDENCE, fmtDate, fmtUnit, pnlTone, RESULT_LABEL, RESULT_TONE } from "./shared";

export function CsvImport({ open, onClose, trader }: { open: boolean; onClose: () => void; trader: TrackedTrader }) {
  const all = useStore((s) => s.trackedTrades);
  const upsert = useStore((s) => s.upsertTrackedTrade);
  const currency = useStore((s) => s.profile.currency);
  const existing = useMemo(() => all.filter((t) => t.traderId === trader.id), [all, trader.id]);
  const [text, setText] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [includeDupes, setIncludeDupes] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setText(null);
      setFileName("");
      setIncludeDupes(false);
      setDone(null);
    }
  }, [open]);

  // validated against the trades that existed when the file was chosen
  const parsed = useMemo(() => (text === null ? null : validateCsv(text, existing)), [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const valid = parsed?.rows.filter((r) => r.trade) ?? [];
  const bad = parsed?.rows.filter((r) => !r.trade) ?? [];
  const dupes = valid.filter((r) => r.duplicate);
  const toImport = valid.filter((r) => includeDupes || !r.duplicate);

  async function onFile(file?: File | null) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setFileName(file.name);
      setText("");
      return;
    }
    setFileName(file.name);
    setText(await file.text());
    setDone(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function commit() {
    for (const r of toImport) {
      const t: TrackedTrade = { ...r.trade!, id: uid(), traderId: trader.id };
      upsert(t);
    }
    setDone(toImport.length);
    setText(null);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={`Import trades · ${trader.name}`}
      footer={
        done !== null ? (
          <Button variant="primary" onClick={onClose} className="h-10">
            Done
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} className="h-10">
              Cancel
            </Button>
            <Button variant="primary" onClick={commit} disabled={!toImport.length} className="h-10">
              Import {toImport.length || ""} trade{toImport.length === 1 ? "" : "s"}
            </Button>
          </>
        )
      }
    >
      {done !== null ? (
        <div className="flex flex-col items-center py-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald" />
          <p className="mt-3 text-sm font-semibold">
            Imported {done} trade{done === 1 ? "" : "s"} for {trader.name}
          </p>
          <p className="mt-1 text-xs text-muted">They are saved with everything else and included in your data export and sync.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-panel-2/50 p-4 text-xs leading-relaxed text-muted">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
              <FileSpreadsheet className="h-4 w-4 text-electric" /> Expected format
            </div>
            Use the same columns as the tracker&apos;s CSV export:
            <code className="mt-2 block overflow-x-auto whitespace-nowrap rounded-md border border-line bg-panel px-2 py-1.5 font-mono text-[11px] text-ink scrollbar-thin">{CSV_COLUMNS.join(",")}</code>
            <span className="mt-2 block">
              unit is <b className="text-ink">currency</b>, <b className="text-ink">percent</b>, <b className="text-ink">R</b> or <b className="text-ink">pips</b>; result is win, loss, breakeven or open; evidence is verified, screenshot or claimed. Nothing is saved until you confirm the preview.
            </span>
          </div>

          <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-panel-2/30 px-4 py-6 text-sm text-muted transition hover:border-faint hover:text-ink">
            <Upload className="h-5 w-5" />
            {fileName ? <span className="font-medium text-ink">{fileName}</span> : "Choose a CSV file"}
            <span className="text-[11px] text-faint">{fileName ? "Choose a different file" : "Up to 2 MB"}</span>
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Choose CSV file" onChange={(e) => onFile(e.target.files?.[0])} />

          {text === "" && <p className="text-xs text-bear">That file is too large or empty.</p>}
          {parsed?.headerError && (
            <p className="flex items-start gap-1.5 text-xs text-bear" role="alert">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {parsed.headerError}
            </p>
          )}

          {parsed && !parsed.headerError && (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone="emerald">{valid.length - dupes.length} new</Badge>
                {dupes.length > 0 && <Badge tone="amber">{dupes.length} already logged</Badge>}
                {bad.length > 0 && <Badge tone="bear">{bad.length} with errors (skipped)</Badge>}
                {dupes.length > 0 && (
                  <label className="ml-auto inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-muted">
                    <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--emerald))]" checked={includeDupes} onChange={(e) => setIncludeDupes(e.target.checked)} />
                    Import duplicates anyway
                  </label>
                )}
              </div>
              <div className="max-h-[46vh] overflow-auto rounded-xl border border-line scrollbar-thin">
                <table className="w-full min-w-[560px] text-xs">
                  <thead className="sticky top-0 bg-panel-2 text-left text-[10px] uppercase tracking-wider text-faint">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Line</th>
                      <th className="px-3 py-2 font-semibold">Date</th>
                      <th className="px-3 py-2 font-semibold">Trade</th>
                      <th className="px-3 py-2 text-right font-semibold">P&amp;L</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {parsed.rows.map((r) => (
                      <tr key={r.line} className={cn(!r.trade && "bg-bear/[.05]", r.duplicate && !includeDupes && "opacity-60")}>
                        <td className="px-3 py-2 tabular-nums text-faint">{r.line}</td>
                        {r.trade ? (
                          <>
                            <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted">{fmtDate(r.trade.date)}</td>
                            <td className="px-3 py-2">
                              <span className="font-semibold">{r.trade.instrument}</span> <span className={r.trade.direction === "long" ? "text-bull" : "text-bear"}>{r.trade.direction}</span>{" "}
                              <Badge tone={RESULT_TONE[r.trade.result]}>{RESULT_LABEL[r.trade.result]}</Badge> <Badge tone={EVIDENCE[r.trade.evidence].tone}>{EVIDENCE[r.trade.evidence].short}</Badge>
                            </td>
                            <td className={cn("whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums", pnlTone(r.trade.result === "open" ? 0 : r.trade.pnl))}>{r.trade.result === "open" ? "open" : fmtUnit(r.trade.pnl, r.trade.pnlUnit, currency)}</td>
                            <td className="px-3 py-2">{r.duplicate ? <span className="inline-flex items-center gap-1 text-amber"><Copy className="h-3 w-3" /> duplicate</span> : <span className="text-emerald">ready</span>}</td>
                          </>
                        ) : (
                          <td colSpan={4} className="px-3 py-2 text-bear">
                            {r.errors.join(" · ")}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
