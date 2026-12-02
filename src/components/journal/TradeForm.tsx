"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ImagePlus, Trash2 } from "lucide-react";
import { useStore, uid } from "@/store";
import type { JournalTrade } from "@/store/types";
import { STRATEGIES } from "@/lib/content";
import { Badge, Button, cn, Field, fmtMoney, Modal, Notice, Select, Toggle } from "@/components/ui";
import { Chip, compressImage, dataUrlKb, EMOTIONS, fmtR, MISTAKES, RESULT_TONE, resultFromR, SESSIONS, tradeMaths } from "./shared";

type Form = {
  simulated: boolean;
  date: string; // datetime-local value
  instrument: string;
  session: string;
  strategy: string;
  customStrategy: string;
  direction: "long" | "short";
  entry: string;
  stop: string;
  target: string;
  exit: string;
  riskPct: string;
  result: JournalTrade["result"];
  pnlMode: "manual" | "size";
  pnl: string;
  size: string;
  reason: string;
  emotion: string;
  mistakes: string[];
  lessons: string;
  followedPlan: boolean;
  screenshotBefore?: string;
  screenshotAfter?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
const STRATEGY_IDS = new Set(STRATEGIES.map((s) => s.id));

function fromTrade(t: JournalTrade | null, simulated: boolean, defaultRisk: number): Form {
  if (!t)
    return {
      simulated,
      date: toLocalInput(new Date().toISOString()),
      instrument: "",
      session: "London",
      strategy: "",
      customStrategy: "",
      direction: "long",
      entry: "",
      stop: "",
      target: "",
      exit: "",
      riskPct: String(defaultRisk),
      result: "open",
      pnlMode: "manual",
      pnl: "",
      size: "",
      reason: "",
      emotion: "",
      mistakes: [],
      lessons: "",
      followedPlan: true,
    };
  const known = STRATEGY_IDS.has(t.strategy) || t.strategy === "";
  return {
    simulated: t.simulated,
    date: toLocalInput(t.date),
    instrument: t.instrument,
    session: t.session || "Other",
    strategy: known ? t.strategy : "other",
    customStrategy: known ? "" : t.strategy,
    direction: t.direction,
    entry: String(t.entry),
    stop: String(t.stop),
    target: t.target ? String(t.target) : "",
    exit: t.exit === null ? "" : String(t.exit),
    riskPct: String(t.riskPct),
    result: t.result,
    pnlMode: "manual",
    pnl: String(t.pnl),
    size: "",
    reason: t.reason,
    emotion: t.emotion,
    mistakes: t.mistakes,
    lessons: t.lessons,
    followedPlan: t.followedPlan,
    screenshotBefore: t.screenshotBefore,
    screenshotAfter: t.screenshotAfter,
  };
}

export function TradeForm({ open, onClose, trade, defaultSimulated }: { open: boolean; onClose: () => void; trade: JournalTrade | null; defaultSimulated: boolean }) {
  const upsertTrade = useStore((s) => s.upsertTrade);
  const plan = useStore((s) => s.plan);
  const currency = useStore((s) => s.profile.currency);
  const journal = useStore((s) => s.journal);
  const [f, setF] = useState<Form>(() => fromTrade(trade, defaultSimulated, plan.riskPerTradePct));
  const [resultTouched, setResultTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setF(fromTrade(trade, defaultSimulated, plan.riskPerTradePct));
      setResultTouched(!!trade);
      setError(null);
      setImgError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trade?.id]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const entry = num(f.entry);
  const stop = num(f.stop);
  const target = num(f.target);
  const exit = f.exit.trim() === "" ? null : num(f.exit);
  const m = tradeMaths(f.direction, entry, stop, target, exit);
  const autoResult = resultFromR(m.rMultiple);
  const result = resultTouched ? f.result : autoResult;
  const sizePnl = exit !== null && Number.isFinite(exit) && Number.isFinite(entry) && num(f.size) > 0 ? (exit - entry) * (f.direction === "long" ? 1 : -1) * num(f.size) : null;
  const pnlValue = result === "open" ? 0 : f.pnlMode === "size" ? sizePnl : num(f.pnl);
  const riskPct = num(f.riskPct);
  const overRisk = Number.isFinite(riskPct) && riskPct > plan.riskPerTradePct;
  const lowRR = m.rr !== null && m.rr < plan.minRR;

  const instruments = useMemo(() => [...new Set([...journal.map((t) => t.instrument), "EURUSD", "GBPUSD", "USDJPY", "XAUUSD", "NAS100", "US30", "SPX500", "BTCUSD", "ETHUSD"])].filter(Boolean), [journal]);
  const storageKb = useMemo(() => journal.reduce((a, t) => a + dataUrlKb(t.screenshotBefore) + dataUrlKb(t.screenshotAfter), 0), [journal]);
  const thisKb = dataUrlKb(f.screenshotBefore) + dataUrlKb(f.screenshotAfter);

  async function onImage(which: "screenshotBefore" | "screenshotAfter", file?: File | null) {
    if (!file) return;
    setImgError(null);
    try {
      set(which, await compressImage(file));
    } catch (e) {
      setImgError(e instanceof Error ? e.message : "That image could not be processed.");
    }
  }

  function save() {
    setError(null);
    if (!f.instrument.trim()) return setError("Add the instrument you traded.");
    if (!f.date) return setError("Add the date and time of the trade.");
    if (!m.valid) return setError("Entry and stop must be numbers and must differ, so that risk (1R) can be measured.");
    if (!m.stopOnCorrectSide) return setError(`For a ${f.direction} trade the stop must be ${f.direction === "long" ? "below" : "above"} the entry.`);
    if (!Number.isFinite(riskPct) || riskPct < 0) return setError("Risk % must be zero or a positive number.");
    if (f.exit.trim() !== "" && !Number.isFinite(exit as number)) return setError("Exit price must be a number, or left blank for an open trade.");
    if (result !== "open" && (pnlValue === null || !Number.isFinite(pnlValue))) return setError(f.pnlMode === "size" ? "Enter the exit price and a position size so the P&L can be calculated, or switch to manual P&L." : "Enter the realised P&L for a closed trade (use 0 for breakeven).");
    const strategy = f.strategy === "other" ? f.customStrategy.trim() || "Other" : f.strategy;
    const t: JournalTrade = {
      id: trade?.id ?? uid(),
      simulated: f.simulated,
      date: new Date(f.date).toISOString(),
      instrument: f.instrument.trim().toUpperCase(),
      session: f.session,
      strategy,
      direction: f.direction,
      entry,
      stop,
      target: Number.isFinite(target) ? target : 0,
      exit: exit !== null && Number.isFinite(exit) ? exit : null,
      riskPct,
      rr: m.rr,
      result,
      pnl: result === "open" ? 0 : Math.round((pnlValue as number) * 100) / 100,
      rMultiple: result === "open" ? null : m.rMultiple,
      reason: f.reason.trim(),
      emotion: f.emotion,
      mistakes: f.mistakes,
      lessons: f.lessons.trim(),
      followedPlan: f.followedPlan,
      screenshotBefore: f.screenshotBefore,
      screenshotAfter: f.screenshotAfter,
      source: trade?.source ?? "manual",
    };
    setBusy(true);
    try {
      upsertTrade(t);
      // persist middleware swallows quota errors silently on some browsers; verify the write landed
      const raw = localStorage.getItem("trademaster-ai");
      if (raw && !raw.includes(t.id)) throw new Error("quota");
      onClose();
    } catch {
      setError("Your browser storage is full, so the trade could not be saved permanently. Remove screenshots from older trades (or from this one) and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={trade ? "Edit trade" : "Log a trade"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={busy}>
            {trade ? "Save changes" : "Save trade"}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Book */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-line bg-panel-2 p-0.5" role="radiogroup" aria-label="Which book">
            {[
              { v: true, l: "Simulated / paper" },
              { v: false, l: "Real (manually logged)" },
            ].map((o) => (
              <button key={String(o.v)} type="button" role="radio" aria-checked={f.simulated === o.v} onClick={() => set("simulated", o.v)} className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition", f.simulated === o.v ? "bg-panel text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink")}>
                {o.l}
              </button>
            ))}
          </div>
          <Toggle checked={f.followedPlan} onChange={(v) => set("followedPlan", v)} label="I followed my plan" />
        </div>

        {/* Setup */}
        <section>
          <h3 className="label mb-3">Setup</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="Date and time" className="col-span-2 md:col-span-1">
              <input type="datetime-local" className="input" value={f.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
            <Field label="Instrument" className="col-span-2 md:col-span-1">
              <input className="input uppercase" list="tm-instruments" placeholder="e.g. EURUSD" value={f.instrument} onChange={(e) => set("instrument", e.target.value)} />
              <datalist id="tm-instruments">
                {instruments.map((i) => (
                  <option key={i} value={i} />
                ))}
              </datalist>
            </Field>
            <Field label="Session">
              <Select ariaLabel="Session" value={f.session} onChange={(v) => set("session", v)} options={SESSIONS.map((s) => ({ value: s, label: s }))} />
            </Field>
            <Field label="Direction">
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-panel-2 p-0.5" role="radiogroup" aria-label="Direction">
                {(["long", "short"] as const).map((d) => (
                  <button key={d} type="button" role="radio" aria-checked={f.direction === d} onClick={() => set("direction", d)} className={cn("rounded-md py-1.5 text-xs font-semibold capitalize transition", f.direction === d ? (d === "long" ? "bg-bull/15 text-bull" : "bg-bear/15 text-bear") : "text-muted hover:text-ink")}>
                    {d}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Strategy" className="col-span-2">
              <Select ariaLabel="Strategy" value={f.strategy} onChange={(v) => set("strategy", v)} options={[{ value: "", label: "Select a strategy…" }, ...STRATEGIES.map((s) => ({ value: s.id, label: s.name })), { value: "other", label: "Other" }]} />
            </Field>
            {f.strategy === "other" && (
              <Field label="Strategy name" className="col-span-2">
                <input className="input" placeholder="Your own setup" value={f.customStrategy} onChange={(e) => set("customStrategy", e.target.value)} />
              </Field>
            )}
          </div>
        </section>

        {/* Prices */}
        <section>
          <h3 className="label mb-3">Prices and risk</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Field label="Entry">
              <input inputMode="decimal" className="input tabular-nums" value={f.entry} onChange={(e) => set("entry", e.target.value)} />
            </Field>
            <Field label="Stop loss">
              <input inputMode="decimal" className="input tabular-nums" value={f.stop} onChange={(e) => set("stop", e.target.value)} />
            </Field>
            <Field label="Target">
              <input inputMode="decimal" className="input tabular-nums" value={f.target} onChange={(e) => set("target", e.target.value)} />
            </Field>
            <Field label="Exit" hint="Blank while open">
              <input inputMode="decimal" className="input tabular-nums" value={f.exit} onChange={(e) => set("exit", e.target.value)} />
            </Field>
            <Field label="Risk % of account" className="col-span-2 md:col-span-1" hint={`Plan max ${plan.riskPerTradePct}%`}>
              <input inputMode="decimal" className={cn("input tabular-nums", overRisk && "border-amber/60")} value={f.riskPct} onChange={(e) => set("riskPct", e.target.value)} />
            </Field>
          </div>

          <div className="mt-3 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-panel-2/60">
            <Calc label="Planned R:R" value={m.rr === null ? "—" : `1 : ${m.rr.toFixed(2)}`} tone={lowRR ? "text-amber" : undefined} sub={lowRR ? `Below plan minimum ${plan.minRR}` : `Plan minimum ${plan.minRR}`} />
            <Calc label="R-multiple" value={fmtR(m.rMultiple)} tone={m.rMultiple === null ? undefined : m.rMultiple > 0 ? "text-bull" : m.rMultiple < 0 ? "text-bear" : undefined} sub={exit === null ? "Needs an exit price" : "Realised, from exit"} />
            <Calc label="1R distance" value={m.valid ? String(+m.risk.toPrecision(6)) : "—"} sub={m.valid && !m.stopOnCorrectSide ? "Stop on wrong side" : "Entry to stop"} tone={m.valid && !m.stopOnCorrectSide ? "text-bear" : undefined} />
          </div>
          {overRisk && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber">
              <AlertTriangle className="h-3.5 w-3.5" /> This risks more than your plan allows. It will be logged in My Mistakes.
            </p>
          )}
        </section>

        {/* Outcome */}
        <section>
          <h3 className="label mb-3">Outcome</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={<span className="flex items-center gap-2">Result {!resultTouched && exit !== null && <Badge tone="muted">auto from exit</Badge>}</span>}>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Result">
                {(["win", "loss", "breakeven", "open"] as const).map((r) => (
                  <Chip key={r} active={result === r} tone={RESULT_TONE[r] === "bear" ? "bear" : RESULT_TONE[r] === "electric" ? "electric" : "emerald"} onClick={() => (setResultTouched(true), set("result", r))} className="capitalize">
                    {r}
                  </Chip>
                ))}
              </div>
            </Field>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">P&amp;L ({currency})</span>
                <div className="inline-flex rounded-md border border-line bg-panel-2 p-0.5 text-[11px]" role="radiogroup" aria-label="P&L input mode">
                  {(["manual", "size"] as const).map((md) => (
                    <button key={md} type="button" role="radio" aria-checked={f.pnlMode === md} onClick={() => set("pnlMode", md)} className={cn("rounded px-2 py-0.5 font-medium", f.pnlMode === md ? "bg-panel text-ink ring-1 ring-line" : "text-muted")}>
                      {md === "manual" ? "Manual" : "From size"}
                    </button>
                  ))}
                </div>
              </div>
              {f.pnlMode === "manual" ? (
                <input aria-label="Realised profit or loss" inputMode="decimal" className="input tabular-nums" placeholder={result === "open" ? "Open trade: no realised P&L" : "e.g. -50 or 120"} disabled={result === "open"} value={result === "open" ? "" : f.pnl} onChange={(e) => set("pnl", e.target.value)} />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <input aria-label="Position size in units" inputMode="decimal" className="input tabular-nums" placeholder="Units (e.g. 10000)" value={f.size} onChange={(e) => set("size", e.target.value)} />
                  <div className="flex items-center rounded-lg border border-line bg-panel px-3 text-sm tabular-nums" aria-live="polite">
                    {result === "open" ? <span className="text-faint">Open</span> : sizePnl === null ? <span className="text-faint">—</span> : <span className={sizePnl >= 0 ? "text-bull" : "text-bear"}>{fmtMoney(sizePnl, currency)}</span>}
                  </div>
                  <p className="col-span-2 text-[11px] leading-snug text-faint">(Exit − entry) × units, in the quote currency. Contract multipliers, fees and swaps are not included: use manual mode for exact broker figures.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Screenshots */}
        <section>
          <h3 className="label mb-3">Screenshots</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Shot label="Before entry" value={f.screenshotBefore} onPick={(file) => onImage("screenshotBefore", file)} onClear={() => set("screenshotBefore", undefined)} />
            <Shot label="After exit" value={f.screenshotAfter} onPick={(file) => onImage("screenshotAfter", file)} onClear={() => set("screenshotAfter", undefined)} />
          </div>
          {imgError && <p className="mt-2 text-xs text-bear">{imgError}</p>}
          <p className="mt-2 text-[11px] leading-snug text-faint">
            Images are resized to 1280px and compressed in your browser, then saved in local browser storage (typically about 5 MB in total for the whole app). Screenshots currently use about {Math.round((storageKb + (trade ? 0 : thisKb)) / 10.24) / 100} MB. Export a backup from Settings regularly.
          </p>
        </section>

        {/* Psychology */}
        <section className="space-y-4">
          <h3 className="label">Reasoning and psychology</h3>
          <Field label="Reason for entry" hint="Be specific: which conditions of your strategy were present? (Honest, detailed entries earn more XP.)">
            <textarea className="input min-h-[80px] resize-y" value={f.reason} onChange={(e) => set("reason", e.target.value)} placeholder="e.g. London swept the Asian low, displaced up and left a FVG in discount; entry on the retest with the 1H trend." />
          </Field>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted" id="emo-l">
              Emotional state
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="emo-l">
              {EMOTIONS.map((e) => (
                <Chip key={e} active={f.emotion === e} tone={["calm", "confident"].includes(e) ? "emerald" : "amber"} onClick={() => set("emotion", f.emotion === e ? "" : e)}>
                  {e}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted" id="mis-l">
              Mistakes made <span className="text-faint">(select all that apply)</span>
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="mis-l">
              {MISTAKES.map((mk) => (
                <Chip key={mk} tone="bear" active={f.mistakes.includes(mk)} onClick={() => set("mistakes", f.mistakes.includes(mk) ? f.mistakes.filter((x) => x !== mk) : [...f.mistakes, mk])}>
                  {mk}
                </Chip>
              ))}
            </div>
          </div>
          <Field label="Lessons learned">
            <textarea className="input min-h-[64px] resize-y" value={f.lessons} onChange={(e) => set("lessons", e.target.value)} placeholder="What will you repeat, and what will you do differently?" />
          </Field>
        </section>

        {error && (
          <Notice tone="bear" title="Not saved yet">
            {error}
          </Notice>
        )}
      </div>
    </Modal>
  );
}

function Calc({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="min-w-0 px-3 py-2.5">
      <div className="label truncate">{label}</div>
      <div className={cn("mt-0.5 font-display text-base font-semibold tabular-nums sm:text-lg", tone)}>{value}</div>
      <div className="truncate text-[11px] text-faint">{sub}</div>
    </div>
  );
}

function Shot({ label, value, onPick, onClear }: { label: string; value?: string; onPick: (f: File | null | undefined) => void; onClear: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="overflow-hidden rounded-xl border border-dashed border-line bg-panel-2/50">
      {value ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={`${label} screenshot`} className="h-36 w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-3 py-2 text-xs text-white">
            <span>
              {label} · {dataUrlKb(value)} KB
            </span>
            <div className="flex gap-1">
              <button type="button" onClick={() => ref.current?.click()} className="rounded bg-white/15 px-2 py-0.5 hover:bg-white/25">
                Replace
              </button>
              <button type="button" onClick={onClear} className="rounded bg-white/15 p-1 hover:bg-bear/80" aria-label={`Remove ${label} screenshot`}>
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} className="flex h-36 w-full flex-col items-center justify-center gap-1.5 text-muted transition hover:text-ink">
          <ImagePlus className="h-5 w-5" />
          <span className="text-xs font-medium">{label}</span>
          <span className="text-[11px] text-faint">PNG or JPEG, compressed automatically</span>
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={`Upload ${label} screenshot`}
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
