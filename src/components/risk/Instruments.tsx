"use client";

import { useState } from "react";
import { AlertTriangle, Flame } from "lucide-react";
import { Badge, Card, cn, Notice, Select } from "@/components/ui";
import { CURRENCIES, Explain, Formula, FUTURES, FX_PAIRS, money, num, NumInput, pct, pipSizeOf, pipValue, quoteOf, Range, rateLabel, Result, Seg } from "./shared";
import type { Currency } from "@/store/types";

/* ---------------- Forex pip value ---------------- */
export function PipValue({ cur }: { cur: Currency }) {
  const [pair, setPair] = useState("GBP/USD");
  const [lots, setLots] = useState(1);
  const [acct, setAcct] = useState<Currency>(cur);
  const [rate, setRate] = useState(NaN);
  const rl = rateLabel(pair, acct);
  const units = lots * 100000;
  const pv = pipValue(pair, units, acct, rate);
  const pvQuote = units * pipSizeOf(pair);
  const sizes = [
    { label: "Standard (1.00)", u: 100000 },
    { label: "Mini (0.10)", u: 10000 },
    { label: "Micro (0.01)", u: 1000 },
  ];
  return (
    <Card title="Forex pip value" subtitle="What one pip is worth in your account currency">
      <div className="grid grid-cols-2 gap-3">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-muted">Pair</span>
          <Select
            ariaLabel="Currency pair"
            value={pair}
            onChange={(v) => {
              setPair(v);
              setRate(NaN);
            }}
            options={FX_PAIRS.map((p) => ({ value: p, label: p }))}
          />
        </label>
        <NumInput label="Lot size" value={lots} onChange={setLots} suffix="lots" min={0} step={0.01} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted">Account currency</span>
        <Seg
          label="Account currency"
          value={acct}
          onChange={(c) => {
            setAcct(c);
            setRate(NaN);
          }}
          options={CURRENCIES.map((c) => ({ id: c, label: c }))}
        />
      </div>
      {rl && (
        <div className="mt-3">
          <NumInput label={rl.title} value={rate} onChange={setRate} min={0} placeholder="Enter rate" hint={rl.hint} />
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Result big label={`Per pip · ${num(lots, 2)} lots`} value={Number.isFinite(pv) ? money(pv, acct) : "—"} sub={Number.isFinite(pv) ? `${pair} pip = ${pipSizeOf(pair)}` : "Enter the exchange rate"} />
        <Result label={`In ${quoteOf(pair)} (quote)`} value={money(pvQuote, quoteOf(pair))} sub="Before conversion" tone="muted" />
      </div>
      <table className="mt-3 w-full text-xs">
        <tbody>
          {sizes.map((s) => {
            const v = pipValue(pair, s.u, acct, rate);
            return (
              <tr key={s.u} className="border-t border-line/70">
                <td className="py-1.5 text-muted">{s.label}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">{Number.isFinite(v) ? money(v, acct) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Explain>
        <Formula>pip value = units × pip size ÷ rate</Formula>. The pip value is fixed in the <em>quote</em> currency (the second one) and must be converted to your account currency. Rates are never fetched silently; use the live rate from your broker.
      </Explain>
    </Card>
  );
}

/* ---------------- Futures tick values ---------------- */
export function FuturesTicks({ cur }: { cur: Currency }) {
  const [id, setId] = useState("ES");
  const [customTick, setCustomTick] = useState(0.25);
  const [customValue, setCustomValue] = useState(12.5);
  const [contracts, setContracts] = useState(1);
  const [move, setMove] = useState(10);
  const [rate, setRate] = useState(NaN);
  const spec = FUTURES.find((f) => f.id === id);
  const tick = spec ? spec.tick : customTick;
  const tv = spec ? spec.tickValue : customValue;
  const ticks = tick > 0 ? Math.round((move / tick) * 1e6) / 1e6 : NaN;
  const pointValue = tick > 0 ? tv / tick : NaN;
  const usd = ticks * tv * contracts;
  const acctVal = cur === "USD" ? usd : rate > 0 ? usd / rate : NaN;
  return (
    <Card title="Futures tick values" subtitle="CME contract specifications · values in US dollars">
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {[...FUTURES.map((f) => f.id), "custom"].map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setId(x)}
            aria-pressed={id === x}
            className={cn("rounded-lg border px-2 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", id === x ? "border-emerald/50 bg-emerald/10 text-emerald" : "border-line bg-panel-2 text-muted hover:text-ink")}
          >
            {x === "custom" ? "Custom" : x}
          </button>
        ))}
      </div>
      <div className="mt-2 text-xs text-muted">{spec ? `${spec.name}: ${spec.tick} = $${spec.tickValue} per tick per contract` : "Enter your contract's tick size and tick value."}</div>
      {!spec && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <NumInput label="Tick size" value={customTick} onChange={setCustomTick} min={0} />
          <NumInput label="Tick value" value={customValue} onChange={setCustomValue} prefix="$" min={0} />
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumInput label="Price move" value={move} onChange={setMove} suffix="points" min={0} hint={Number.isFinite(ticks) ? `= ${num(ticks, ticks % 1 ? 2 : 0)} ticks` : undefined} />
        <NumInput label="Contracts" value={contracts} onChange={setContracts} min={0} step={1} />
      </div>
      {cur !== "USD" && (
        <div className="mt-3">
          <NumInput label={`Optional: 1 ${cur} = ? USD`} value={rate} onChange={setRate} min={0} placeholder="Enter rate to convert" hint="You enter this; nothing is fetched." />
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Result big label="P&L for this move" value={Number.isFinite(usd) ? money(usd, "USD") : "—"} sub={cur !== "USD" ? (Number.isFinite(acctVal) ? `≈ ${money(acctVal, cur)}` : `Add a rate to see ${cur}`) : undefined} />
        <Result label="Per full point" value={Number.isFinite(pointValue) ? money(pointValue, "USD") : "—"} sub="per contract" tone="muted" />
      </div>
      <Explain>
        <Formula>P&amp;L = (move ÷ tick size) × tick value × contracts</Formula>. Micros (MES, MNQ) are one tenth of the E-minis, which makes them the sensible size for small accounts. Always confirm specifications with the exchange or your broker.
      </Explain>
    </Card>
  );
}

/* ---------------- Leverage consequences ---------------- */
export function Leverage({ cur, defaultAccount }: { cur: Currency; defaultAccount: number }) {
  const [equity, setEquity] = useState(defaultAccount);
  const [mode, setMode] = useState<"lev" | "size">("lev");
  const [lev, setLev] = useState(10);
  const [size, setSize] = useState(defaultAccount * 10);
  const [marginPct, setMarginPct] = useState(3.33);
  const [closeOut, setCloseOut] = useState(50);
  const notional = mode === "lev" ? equity * lev : size;
  const effLev = equity > 0 ? notional / equity : NaN;
  const margin = (notional * marginPct) / 100;
  const tooBig = margin > equity;
  const closeMove = notional > 0 ? (equity - (closeOut / 100) * margin) / notional : NaN;
  const wipeMove = notional > 0 ? equity / notional : NaN;

  return (
    <Card title="Leverage consequences" subtitle="What an ordinary adverse price move does to the whole account" glow="violet" action={<Badge tone={effLev > 10 ? "bear" : effLev > 3 ? "amber" : "emerald"}>{num(effLev, 1)}× effective</Badge>}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <NumInput label="Account equity" value={equity} onChange={setEquity} prefix={cur} min={0} />
        <div className="min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-muted">Set exposure by</span>
          <Seg
            label="Set exposure by"
            value={mode}
            onChange={(m) => {
              if (m === "size") setSize(Math.round(notional));
              else setLev(Math.min(100, Math.max(1, Math.round(effLev || 1))));
              setMode(m);
            }}
            options={[
              { id: "lev", label: "Leverage" },
              { id: "size", label: "Position size" },
            ]}
          />
        </div>
      </div>
      <div className="mt-3">
        {mode === "lev" ? (
          <Range label="Effective leverage (position value ÷ equity)" value={lev} onChange={setLev} min={1} max={100} step={1} format={(v) => `${v}:1 · ${money(equity * v, cur, 0)}`} />
        ) : (
          <>
            <Range label="Position value (notional)" value={Math.min(size, equity * 100)} onChange={setSize} min={0} max={Math.max(equity * 100, 1)} step={Math.max(1, Math.round(equity / 100))} format={(v) => money(v, cur, 0)} />
            <NumInput className="mt-2" label="Exact position value" value={size} onChange={setSize} prefix={cur} min={0} />
          </>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumInput label="Broker margin requirement" value={marginPct} onChange={setMarginPct} suffix="%" min={0} max={100} step={0.01} tip="3.33% = 30:1, the UK/EU retail maximum on major FX pairs. Indices are often 5% (20:1)." />
        <NumInput label="Margin close-out level" value={closeOut} onChange={setCloseOut} suffix="%" min={0} max={100} tip="UK/EU retail CFD rules require positions to be closed when equity falls to 50% of the margin used." />
      </div>

      <div className="mt-4 space-y-2">
        {[0.01, 0.02, 0.05].map((m) => {
          const loss = notional * m;
          const left = equity - loss;
          const lvl = margin > 0 ? left / margin : Infinity;
          const status = left <= 0 ? { t: "Account wiped out", tone: "bear" as const } : lvl <= closeOut / 100 ? { t: "Positions force-closed", tone: "bear" as const } : lvl <= 1 ? { t: "Margin call zone", tone: "amber" as const } : { t: "Survives", tone: "emerald" as const };
          const share = equity > 0 ? loss / equity : NaN;
          return (
            <div key={m} className="rounded-xl border border-line bg-panel-2/50 px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium">{m * 100}% move against you</span>
                <Badge tone={status.tone}>{status.t}</Badge>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-panel">
                  <div className={cn("h-full rounded-full", share >= 0.5 ? "bg-bear" : share >= 0.1 ? "bg-amber" : "bg-emerald")} style={{ width: `${Math.min(100, share * 100)}%` }} />
                </div>
                <span className="w-32 text-right font-mono text-xs tabular-nums">
                  −{money(loss, cur, 0)} <span className="text-faint">({pct(share, 0)})</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Result label="Margin used" value={money(margin, cur, 0)} sub={tooBig ? "Exceeds equity: cannot open" : `${pct(equity > 0 ? margin / equity : NaN, 0)} of equity`} tone={tooBig ? "bear" : "muted"} />
        <Result label="Move to close-out" value={Number.isFinite(closeMove) ? (closeMove <= 0 ? "Immediate" : pct(closeMove, 2)) : "—"} sub={Number.isFinite(wipeMove) ? `${pct(wipeMove, 2)} move erases the account` : undefined} tone={closeMove < 0.05 ? "bear" : "amber"} />
      </div>
      {effLev > 20 && (
        <div className="mt-3">
          <Notice tone="bear" icon={<Flame className="h-4 w-4" />}>
            At {num(effLev, 0)}:1 an adverse move of just {pct(wipeMove, 1)} erases the account. Major FX pairs move that much in a normal week; indices can move it in minutes around news. Gaps can jump straight past stops.
          </Notice>
        </div>
      )}
      <Explain>
        Leverage multiplies <em>exposure</em>, not skill. <Formula>loss = position value × % move</Formula>. Margin is a deposit, not your risk: your real risk is set by position size and stop. UK retail accounts have negative balance protection, but many other jurisdictions and professional accounts do not.
      </Explain>
    </Card>
  );
}

export function MartingaleWarning() {
  return (
    <section className="card relative overflow-hidden border-bear/40 p-5" aria-labelledby="martingale-h">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-bear/15 blur-3xl" />
      <div className="relative flex gap-4">
        <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bear/15 text-bear sm:flex">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h2 id="martingale-h" className="font-display text-base font-semibold text-bear">
            Never increase risk to win back losses
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            <strong className="text-ink">Martingale sizing</strong> doubles the stake after each loss so that one win recovers everything. <strong className="text-ink">Revenge sizing</strong> is the emotional version: a bigger trade taken to &ldquo;get it back&rdquo;. Both feel logical and both end the same way. Losing streaks are normal: a 50% win-rate strategy sees six or more losses in a row far more often than intuition suggests. Doubling from 1%, six straight losses have already cost 63% of the account, and the seventh trade would need to risk 64%, more than is left.
          </p>
          <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {Array.from({ length: 8 }, (_, i) => {
              const r = Math.pow(2, i);
              return (
                <div key={i} className={cn("rounded-lg border px-2 py-1.5 text-center", r >= 32 ? "border-bear/50 bg-bear/10" : r >= 8 ? "border-amber/40 bg-amber/10" : "border-line bg-panel-2")}>
                  <div className="text-[10px] text-faint">Trade {i + 1}</div>
                  <div className="font-mono text-xs font-semibold tabular-nums">{r}%</div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            The rule: after a loss, risk stays the same or goes <em>down</em>. Hitting your daily loss limit ends the day. Recovery comes from many small, plan-compliant trades, not one big one.
          </p>
        </div>
      </div>
    </section>
  );
}
