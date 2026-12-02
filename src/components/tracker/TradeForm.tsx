"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ImagePlus, Info, Trash2 } from "lucide-react";
import { useStore, uid } from "@/store";
import type { TrackedTrade, TrackedTrader } from "@/store/types";
import { compressImage } from "@/lib/image";
import { Badge, Button, cn, Field, Modal } from "@/components/ui";
import { dataUrlKb, EVIDENCE, EVIDENCE_ORDER, fmtUnit, mainUnit, RESULT_LABEL, RESULT_TONE, resultFromPnl, safeUrl, Segmented, UNITS, unitShort, type Evidence, type Unit } from "./shared";

type Form = {
  date: string;
  instrument: string;
  direction: "long" | "short";
  entry: string;
  exit: string;
  size: string;
  pnl: string;
  unit: Unit;
  result: TrackedTrade["result"];
  evidence: Evidence;
  source: string;
  notes: string;
  screenshot?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
export const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
/** Parse a user-typed number, accepting a leading "+" and thousands separators. NaN when blank or invalid. */
export const parseNum = (s: string) => {
  const t = s.trim().replace(/,/g, "").replace(/^\+/, "");
  return t === "" ? NaN : Number(t);
};

const STORAGE_WARN_KB = 1500;

/** True when localStorage can hold roughly `chars` more characters (plus a margin). */
function hasRoomFor(chars: number) {
  const key = "__tm_tracker_probe";
  try {
    localStorage.setItem(key, "x".repeat(chars + 50_000));
    return true;
  } catch {
    return false;
  } finally {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

function fromTrade(t: TrackedTrade | null, unit: Unit): Form {
  if (!t) return { date: toLocalInput(new Date().toISOString()), instrument: "", direction: "long", entry: "", exit: "", size: "", pnl: "", unit, result: "open", evidence: "claimed", source: "", notes: "" };
  return {
    date: toLocalInput(t.date),
    instrument: t.instrument,
    direction: t.direction,
    entry: t.entry === null ? "" : String(t.entry),
    exit: t.exit === null ? "" : String(t.exit),
    size: t.size,
    pnl: t.result === "open" && t.pnl === 0 ? "" : String(t.pnl),
    unit: t.pnlUnit,
    result: t.result,
    evidence: t.evidence,
    source: t.source,
    notes: t.notes,
    screenshot: t.screenshot,
  };
}

/** Suggested result: open when there is no P&L yet, or an entry without an exit; otherwise from the sign. */
export function suggestResult(pnl: number, hasEntry: boolean, hasExit: boolean): TrackedTrade["result"] {
  if (!Number.isFinite(pnl)) return "open";
  if (hasEntry && !hasExit) return "open";
  return resultFromPnl(pnl);
}

export function TradeForm({ open, onClose, trader, trade }: { open: boolean; onClose: () => void; trader: TrackedTrader; trade: TrackedTrade | null }) {
  const upsert = useStore((s) => s.upsertTrackedTrade);
  const currency = useStore((s) => s.profile.currency);
  const all = useStore((s) => s.trackedTrades);
  const mine = useMemo(() => all.filter((t) => t.traderId === trader.id), [all, trader.id]);
  const defaultUnit = mainUnit(mine) ?? "currency";
  const [f, setF] = useState<Form>(() => fromTrade(trade, defaultUnit));
  const [resultTouched, setResultTouched] = useState(!!trade);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [imgBusy, setImgBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setF(fromTrade(trade, defaultUnit));
      setResultTouched(!!trade);
      setError(null);
      setImgError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trade?.id]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const pnl = parseNum(f.pnl);
  const entry = parseNum(f.entry);
  const exit = parseNum(f.exit);
  const hasEntry = f.entry.trim() !== "";
  const hasExit = f.exit.trim() !== "";
  const suggested = suggestResult(pnl, hasEntry, hasExit);
  const result = resultTouched ? f.result : suggested;

  const instruments = useMemo(() => [...new Set([...all.map((t) => t.instrument), "EURUSD", "GBPUSD", "XAUUSD", "NAS100", "US30", "SPX500", "BTCUSD", "ETHUSD"])].filter(Boolean), [all]);
  const storageKb = useMemo(() => all.reduce((a, t) => a + (t.id === trade?.id ? 0 : dataUrlKb(t.screenshot)), 0), [all, trade?.id]);
  const thisKb = dataUrlKb(f.screenshot);

  // Soft warning: price move and P&L disagree in sign
  const priceWarning =
    hasEntry && hasExit && Number.isFinite(entry) && Number.isFinite(exit) && Number.isFinite(pnl) && pnl !== 0 && exit !== entry && Math.sign((exit - entry) * (f.direction === "long" ? 1 : -1)) !== Math.sign(pnl)
      ? `A ${f.direction} from ${entry} to ${exit} should be a ${(exit - entry) * (f.direction === "long" ? 1 : -1) > 0 ? "profit" : "loss"}. Check the direction, prices or P&L sign.`
      : null;

  async function onImage(file?: File | null) {
    if (!file) return;
    setImgError(null);
    if (!file.type.startsWith("image/")) return setImgError("Please choose an image file (PNG, JPEG or WebP).");
    setImgBusy(true);
    try {
      set("screenshot", await compressImage(file, 1280, 0.7));
    } catch {
      setImgError("That image could not be read. Try a PNG or JPEG.");
    } finally {
      setImgBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function save() {
    setError(null);
    const instrument = f.instrument.trim().toUpperCase();
    if (!instrument) return setError("Add the instrument (e.g. EURUSD, NAS100, BTCUSD).");
    if (instrument.length > 24) return setError("Keep the instrument under 24 characters.");
    const d = new Date(f.date);
    if (!f.date || Number.isNaN(d.getTime())) return setError("Add a valid date and time.");
    if (d.getTime() > Date.now() + 86400000) return setError("The date is in the future. Log trades once they have been taken.");
    if (hasEntry && !(Number.isFinite(entry) && entry > 0)) return setError("Entry must be a positive number, or left blank.");
    if (hasExit && !(Number.isFinite(exit) && exit > 0)) return setError("Exit must be a positive number, or left blank.");
    if (f.pnl.trim() !== "" && !Number.isFinite(pnl)) return setError("P&L must be a number, e.g. 120, -45 or 1.5.");
    if (result !== "open") {
      if (!Number.isFinite(pnl)) return setError("A closed trade needs a P&L. Use 0 for a true breakeven, or mark it as open.");
      if (result === "win" && pnl <= 0) return setError("A win needs a positive P&L. Change the result or the sign.");
      if (result === "loss" && pnl >= 0) return setError("A loss needs a negative P&L (e.g. -40). Change the result or the sign.");
      if (result === "breakeven" && pnl !== 0) return setError("Breakeven means a P&L of exactly 0. If they made or lost a little, log it as a small win or loss so the stats stay honest.");
    }
    if (f.unit === "percent" && Number.isFinite(pnl) && Math.abs(pnl) > 1000) return setError("That percentage looks wrong (over 1000%). Check the unit.");
    if (f.unit === "R" && Number.isFinite(pnl) && Math.abs(pnl) > 100) return setError("Over 100R on one trade is almost certainly a typo. Check the unit.");
    if (f.evidence === "verified" && !f.source.trim()) return setError("“Verified” needs a source (a statement, broker or track-record link) so you can check it again later.");
    const src = f.source.trim();
    if (/^https?:\/\//i.test(src) && !safeUrl(src)) return setError("The source link isn't a valid web address.");

    const t: TrackedTrade = {
      id: trade?.id ?? uid(),
      traderId: trader.id,
      date: d.toISOString(),
      instrument,
      direction: f.direction,
      entry: hasEntry ? entry : null,
      exit: hasExit ? exit : null,
      size: f.size.trim().slice(0, 40),
      pnl: Number.isFinite(pnl) ? Math.round(pnl * 10000) / 10000 : 0,
      pnlUnit: f.unit,
      result,
      evidence: f.evidence,
      source: src,
      notes: f.notes.trim(),
      screenshot: f.screenshot,
    };
    // Saves are batched by the store, so a full quota would fail silently later. Probe for headroom first
    // whenever a new screenshot is being added.
    if (t.screenshot && t.screenshot !== trade?.screenshot && !hasRoomFor(t.screenshot.length)) {
      return setError("Browser storage is nearly full, so this screenshot can't be saved. Remove it (or older screenshots) and try again; the trade itself will save fine without it.");
    }
    upsert(t);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={trade ? `Edit trade · ${trader.name}` : `Add a trade · ${trader.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} className="h-10">
            Cancel
          </Button>
          <Button variant="primary" onClick={save} className="h-10">
            {trade ? "Save changes" : "Save trade"}
          </Button>
        </>
      }
    >
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <section>
          <h3 className="label mb-3">The trade</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="Date and time *" className="col-span-2 md:col-span-1">
              <input type="datetime-local" className="input h-11 sm:h-10" value={f.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
            <Field label="Instrument *" className="col-span-2 md:col-span-1">
              <input className="input h-11 uppercase placeholder:normal-case sm:h-10" list="tt-instruments" placeholder="e.g. EURUSD" value={f.instrument} onChange={(e) => set("instrument", e.target.value)} />
              <datalist id="tt-instruments">
                {instruments.map((i) => (
                  <option key={i} value={i} />
                ))}
              </datalist>
            </Field>
            <div className="col-span-2 md:col-span-1">
              <span className="mb-1.5 block text-xs font-medium text-muted" aria-hidden>
                Direction
              </span>
              <Segmented
                label="Direction"
                value={f.direction}
                onChange={(v) => set("direction", v)}
                className="h-11 sm:h-10"
                options={[
                  { value: "long", label: "Long", activeCls: "bg-bull/15 text-bull" },
                  { value: "short", label: "Short", activeCls: "bg-bear/15 text-bear" },
                ]}
              />
            </div>
            <Field label="Size" className="col-span-2 md:col-span-1" hint="Free text, e.g. 1 lot, 0.5% risk">
              <input className="input h-11 sm:h-10" maxLength={40} placeholder="optional" value={f.size} onChange={(e) => set("size", e.target.value)} />
            </Field>
            <Field label="Entry">
              <input inputMode="decimal" className="input h-11 tabular-nums sm:h-10" placeholder="optional" value={f.entry} onChange={(e) => set("entry", e.target.value)} />
            </Field>
            <Field label="Exit" hint={hasEntry && !hasExit ? "Blank = still open" : undefined}>
              <input inputMode="decimal" className="input h-11 tabular-nums sm:h-10" placeholder="optional" value={f.exit} onChange={(e) => set("exit", e.target.value)} />
            </Field>
          </div>
        </section>

        <section>
          <h3 className="label mb-3">Outcome</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Field label={`P&L (${unitShort(f.unit, currency)})`} hint={result === "open" ? "Optional while open. Open trades are never counted in statistics." : undefined}>
                <input inputMode="decimal" className={cn("input h-11 text-base font-semibold tabular-nums sm:h-10 sm:text-sm", Number.isFinite(pnl) && pnl > 0 && "text-bull", Number.isFinite(pnl) && pnl < 0 && "text-bear")} placeholder="e.g. 120 or -45" value={f.pnl} onChange={(e) => set("pnl", e.target.value)} />
              </Field>
              <Segmented label="P&L unit" value={f.unit} onChange={(v) => set("unit", v)} options={UNITS.map((u) => ({ value: u, label: unitShort(u, currency) }))} />
            </div>
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted">
                Result
                {!resultTouched ? <Badge tone="muted">auto</Badge> : result !== suggested && (
                  <button type="button" className="text-[11px] text-electric hover:underline" onClick={() => setResultTouched(false)}>
                    use suggestion ({RESULT_LABEL[suggested].toLowerCase()})
                  </button>
                )}
              </div>
              <Segmented
                label="Result"
                value={result}
                onChange={(v) => {
                  setResultTouched(true);
                  set("result", v);
                }}
                cols={false}
                className="grid-cols-2 sm:grid-cols-4"
                options={(["win", "loss", "breakeven", "open"] as const).map((r) => ({
                  value: r,
                  label: RESULT_LABEL[r],
                  activeCls: { emerald: "bg-bull/15 text-bull", bear: "bg-bear/15 text-bear", muted: "bg-panel text-ink ring-1 ring-line", electric: "bg-electric/15 text-electric" }[RESULT_TONE[r]],
                }))}
              />
              <p className="mt-2 text-[11px] leading-relaxed text-faint">Suggested from the P&amp;L sign, or open when there is no P&amp;L or no exit yet. Breakeven means exactly 0.</p>
              {Number.isFinite(pnl) && result !== "open" && <p className="mt-1 text-xs text-muted">Will be logged as {fmtUnit(pnl, f.unit, currency)}.</p>}
            </div>
          </div>
          {priceWarning && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-amber">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {priceWarning}
            </p>
          )}
        </section>

        <section>
          <h3 className="label mb-3">Evidence</h3>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Evidence level">
            {EVIDENCE_ORDER.map((e) => {
              const m = EVIDENCE[e];
              const on = f.evidence === e;
              return (
                <button
                  key={e}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("evidence", e)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50",
                    on ? { emerald: "border-emerald/50 bg-emerald/[.07]", amber: "border-amber/50 bg-amber/[.07]", bear: "border-bear/50 bg-bear/[.07]" }[m.tone] : "border-line bg-panel-2/50 hover:border-faint/60",
                  )}
                >
                  <Badge tone={m.tone}>{m.label}</Badge>
                  <p className="mt-1.5 text-[11px] leading-snug text-muted">{m.desc}</p>
                </button>
              );
            })}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <Field label={f.evidence === "verified" ? "Source *" : "Source"} hint="A link, or where it was posted (e.g. Discord #signals, 14:02)">
              <input className="input h-11 sm:h-10" placeholder="https://… or where you saw it" value={f.source} onChange={(e) => set("source", e.target.value)} />
            </Field>
            <Field label="Notes">
              <textarea className="input min-h-[44px] resize-y" rows={2} placeholder="Anything worth remembering" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          </div>
        </section>

        <section>
          <h3 className="label mb-3">Screenshot</h3>
          <div className="flex flex-wrap items-start gap-3">
            {f.screenshot ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.screenshot} alt="Attached screenshot" className="h-28 w-44 rounded-xl border border-line object-cover" />
                <button type="button" onClick={() => set("screenshot", undefined)} className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel text-muted shadow-card hover:text-bear" aria-label="Remove screenshot">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()} disabled={imgBusy} className="flex h-28 w-44 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-panel-2/40 text-xs text-muted transition hover:border-faint hover:text-ink">
                <ImagePlus className="h-5 w-5" />
                {imgBusy ? "Compressing…" : "Add screenshot"}
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Choose screenshot" onChange={(e) => onImage(e.target.files?.[0])} />
            <div className="min-w-0 flex-1 basis-56 space-y-1.5 text-[11px] leading-relaxed text-faint">
              <p className="flex items-start gap-1.5">
                <Info className="mt-0.5 h-3 w-3 shrink-0" /> Images are compressed (max 1280px, JPEG) and stored in this browser alongside everything else. A screenshot is evidence, not proof.
              </p>
              <p className={cn(storageKb + thisKb > STORAGE_WARN_KB && "text-amber")}>
                Tracker screenshots use about {storageKb + thisKb >= 1000 ? `${((storageKb + thisKb) / 1024).toFixed(1)} MB` : `${storageKb + thisKb} KB`}{thisKb ? ` (this one ${thisKb} KB)` : ""}.{storageKb + thisKb > STORAGE_WARN_KB && " Browser storage is usually limited to about 5 MB in total; consider removing older screenshots."}
              </p>
              {imgError && <p className="text-bear">{imgError}</p>}
            </div>
          </div>
        </section>

        {error && (
          <p className="flex items-start gap-1.5 rounded-lg border border-bear/30 bg-bear/[.07] px-3 py-2 text-xs text-bear" role="alert">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
