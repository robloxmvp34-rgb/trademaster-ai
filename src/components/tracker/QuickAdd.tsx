"use client";

import { useMemo, useState } from "react";
import { Check, Zap } from "lucide-react";
import { useStore, uid } from "@/store";
import type { TrackedTrade, TrackedTrader } from "@/store/types";
import { Button, cn, Select } from "@/components/ui";
import { parseNum } from "./TradeForm";
import { fmtUnit, mainUnit, resultFromPnl, Segmented, UNITS, unitShort, type Unit } from "./shared";

/** A compact one-row form for logging a trade quickly on a phone. Saved as "claimed only", dated now. */
export function QuickAdd({ trader }: { trader: TrackedTrader }) {
  const all = useStore((s) => s.trackedTrades);
  const upsert = useStore((s) => s.upsertTrackedTrade);
  const currency = useStore((s) => s.profile.currency);
  const mine = useMemo(() => all.filter((t) => t.traderId === trader.id), [all, trader.id]);
  const recent = useMemo(() => [...new Set(mine.map((t) => t.instrument))].slice(0, 30), [mine]);
  const [instrument, setInstrument] = useState("");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [pnl, setPnl] = useState("");
  const [unit, setUnit] = useState<Unit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const u: Unit = unit ?? mainUnit(mine) ?? "currency";

  function save() {
    setError(null);
    const ins = instrument.trim().toUpperCase();
    if (!ins) return setError("Instrument?");
    if (ins.length > 24) return setError("Instrument is too long.");
    const n = parseNum(pnl);
    if (pnl.trim() !== "" && !Number.isFinite(n)) return setError("P&L must be a number.");
    const result: TrackedTrade["result"] = pnl.trim() === "" ? "open" : resultFromPnl(n);
    upsert({ id: uid(), traderId: trader.id, date: new Date().toISOString(), instrument: ins, direction, entry: null, exit: null, size: "", pnl: Number.isFinite(n) ? n : 0, pnlUnit: u, result, evidence: "claimed", source: "", notes: "" });
    setSaved(result === "open" ? `${ins} logged as open` : `${ins} ${fmtUnit(n, u, currency)} logged`);
    setInstrument("");
    setPnl("");
    setTimeout(() => setSaved(null), 2500);
  }

  return (
    <section className="card relative overflow-hidden p-4" aria-label="Quick add a trade">
      <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-electric/10 blur-3xl" />
      <div className="relative mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <Zap className="h-4 w-4 text-electric" /> Quick add
        </h3>
        <p className="hidden truncate text-[11px] text-faint sm:block">Dated now · claimed only · edit later for details</p>
      </div>
      <form
        className="relative grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input aria-label="Instrument" className="input h-11 uppercase placeholder:normal-case" list="tt-quick-instruments" placeholder="Instrument" value={instrument} onChange={(e) => setInstrument(e.target.value)} />
        <datalist id="tt-quick-instruments">
          {recent.map((i) => (
            <option key={i} value={i} />
          ))}
        </datalist>
        <Segmented
          label="Direction"
          value={direction}
          onChange={setDirection}
          className="h-11"
          options={[
            { value: "long", label: "Long", activeCls: "bg-bull/15 text-bull" },
            { value: "short", label: "Short", activeCls: "bg-bear/15 text-bear" },
          ]}
        />
        <input aria-label={`P&L in ${unitShort(u, currency)}`} inputMode="decimal" className={cn("input h-11 font-semibold tabular-nums", parseNum(pnl) > 0 && "text-bull", parseNum(pnl) < 0 && "text-bear")} placeholder="P&L (blank = open)" value={pnl} onChange={(e) => setPnl(e.target.value)} />
        <Select ariaLabel="P&L unit" className="h-11" value={u} onChange={(v) => setUnit(v as Unit)} options={UNITS.map((x) => ({ value: x, label: unitShort(x, currency) }))} />
        <Button type="submit" variant="primary" className="col-span-2 h-11 md:col-span-1">
          {saved ? <Check className="h-4 w-4" /> : null} Save
        </Button>
      </form>
      <div className="relative mt-2 min-h-[16px] text-xs" aria-live="polite">
        {error ? <span className="text-bear">{error}</span> : saved ? <span className="text-emerald">{saved}</span> : <span className="text-[11px] text-faint sm:hidden">Dated now · claimed only · edit later for details</span>}
      </div>
    </section>
  );
}
