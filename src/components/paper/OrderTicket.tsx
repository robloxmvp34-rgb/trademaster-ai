"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Calculator, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { Badge, cn, fmtMoney, Tip } from "@/components/ui";
import type { Currency, TradingPlan } from "@/store/types";
import { toLiveSymbol } from "@/lib/market/livePrices";
import { LiveDot, num, NumField, Seg } from "./bits";
import { fmtQty, openPosition, placeOrder, riskMoney, roundQty, rrOf, sideFee, type DailyRisk } from "./engine";
import { fmtPrice, SYMBOL_GROUPS, symbolInfo } from "./symbols";

type OrderType = "market" | "limit" | "stop";

export function OrderTicket({
  tvSymbol,
  onSymbol,
  livePrice,
  liveStatus,
  feePct,
  onFeePct,
  balance,
  plan,
  daily,
  currency,
  markPrice,
  onPlaced,
}: {
  tvSymbol: string;
  onSymbol: (tv: string) => void;
  livePrice: number | null;
  liveStatus: "idle" | "loading" | "ok" | "error";
  feePct: number;
  onFeePct: (v: number) => void;
  balance: number;
  plan: TradingPlan;
  daily: DailyRisk;
  currency: Currency;
  markPrice: number | null;
  onPlaced: (msg: string) => void;
}) {
  const info = symbolInfo(tvSymbol);
  const liveSym = toLiveSymbol(tvSymbol);
  const mode = liveSym ? "live" : "manual";
  const symbol = liveSym ?? info.label;

  const [dir, setDir] = useState<"long" | "short">("long");
  const [type, setType] = useState<OrderType>("market");
  const [sizing, setSizing] = useState<"risk" | "qty">("risk");
  const [qtyS, setQtyS] = useState("");
  const [riskS, setRiskS] = useState(String(plan.riskPerTradePct));
  const [priceS, setPriceS] = useState("");
  const [stopS, setStopS] = useState("");
  const [targetS, setTargetS] = useState("");
  const [pvS, setPvS] = useState("1");
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feeS, setFeeS] = useState(String(feePct));

  // new symbol → clear prices (they don't carry over between instruments)
  useEffect(() => {
    setPriceS("");
    setStopS("");
    setTargetS("");
    setQtyS("");
    setError(null);
  }, [tvSymbol]);
  useEffect(() => setFeeS(String(feePct)), [feePct]);
  useEffect(() => {
    if (!daily.over) setAck(false);
  }, [daily.over]);

  const pointValue = mode === "live" ? 1 : num(pvS) ?? 0;
  const entry = type === "market" && mode === "live" ? livePrice : num(priceS);
  const stop = num(stopS);
  const target = num(targetS);
  const feeRate = mode === "live" ? feePct / 100 : 0;

  const calc = useMemo(() => {
    const issues: string[] = [];
    const sign = dir === "long" ? 1 : -1;
    const stopOk = stop === null || (entry !== null && sign * (entry - stop) > 0);
    const targetOk = target === null || (entry !== null && sign * (target - entry) > 0);
    if (stop !== null && entry !== null && !stopOk) issues.push(`For a ${dir === "long" ? "long" : "short"}, the stop-loss must be ${dir === "long" ? "below" : "above"} the entry.`);
    if (target !== null && entry !== null && !targetOk) issues.push(`For a ${dir === "long" ? "long" : "short"}, the take-profit must be ${dir === "long" ? "above" : "below"} the entry.`);
    let qty: number | null = null;
    const riskPctWanted = num(riskS);
    if (sizing === "qty") qty = num(qtyS);
    else if (entry !== null && stop !== null && stopOk && riskPctWanted && riskPctWanted > 0 && pointValue > 0) qty = roundQty((balance * riskPctWanted) / 100 / (Math.abs(entry - stop) * pointValue));
    const money = entry !== null && qty ? riskMoney(entry, stopOk ? stop : null, qty, pointValue) : null;
    const pctOfBal = money !== null && balance > 0 ? (money / balance) * 100 : null;
    const rr = entry !== null ? rrOf(dir, entry, stopOk ? stop : null, targetOk ? target : null) : null;
    const fees = entry !== null && qty ? sideFee(feeRate, entry, qty, pointValue) * 2 : 0;
    const notional = entry !== null && qty ? Math.abs(entry * qty * pointValue) : null;
    return { qty, money, pctOfBal, rr, fees, notional, stopOk, targetOk, issues };
  }, [dir, entry, stop, target, sizing, qtyS, riskS, balance, pointValue, feeRate]);

  const overRisk = calc.pctOfBal !== null && calc.pctOfBal > plan.riskPerTradePct + 1e-9;
  const lowRR = calc.rr !== null && calc.rr < plan.minRR;
  const ref = mode === "live" ? livePrice : markPrice;
  const instantFill = type !== "market" && ref !== null && entry !== null && (type === "limit" ? (dir === "long" ? entry >= ref : entry <= ref) : dir === "long" ? entry <= ref : entry >= ref);

  const submit = () => {
    setError(null);
    if (mode === "live" && type === "market" && (liveStatus !== "ok" || livePrice === null)) return setError("Live prices are unavailable, so a market order can't be filled right now.");
    if (entry === null || entry <= 0) return setError(type === "market" ? "Enter the price you see on the chart." : `Enter the ${type} price.`);
    if (calc.issues.length) return setError(calc.issues[0]);
    if (mode === "manual" && !(pointValue > 0)) return setError("Point value must be above zero.");
    if (sizing === "risk" && stop === null) return setError("Sizing by risk needs a stop-loss.");
    if (!calc.qty || calc.qty <= 0) return setError(sizing === "risk" ? "The computed quantity is zero. Widen the risk % or check the stop." : "Enter a quantity above zero.");
    if (daily.over && !ack) return setError("You're over your daily loss limit. Tick the acknowledgement to continue.");
    const base = { symbol, tvSymbol, mode, direction: dir, qty: calc.qty, pointValue, stop: calc.stopOk ? stop : null, target: calc.targetOk ? target : null, note: note.trim(), feeRate, overLimit: daily.over } as const;
    const side = dir === "long" ? "Bought" : "Sold";
    if (type === "market") {
      openPosition({ ...base, entry, riskPct: calc.pctOfBal === null ? null : Math.round(calc.pctOfBal * 100) / 100 });
      onPlaced(`${side} ${fmtQty(calc.qty)} ${symbol} at ${fmtPrice(entry, info.decimals)}`);
    } else {
      placeOrder({ ...base, type, price: entry });
      onPlaced(`${type === "limit" ? "Limit" : "Stop"} ${dir === "long" ? "buy" : "sell"} order placed: ${fmtQty(calc.qty)} ${symbol} at ${fmtPrice(entry, info.decimals)}`);
    }
    setStopS("");
    setTargetS("");
    setNote("");
    setQtyS("");
    setAck(false);
    if (type !== "market" || mode === "manual") setPriceS("");
  };

  const dirWord = dir === "long" ? "Buy" : "Sell";
  const cta =
    type === "market"
      ? `${dirWord} ${calc.qty ? fmtQty(calc.qty) + " " : ""}${info.label} at ${mode === "live" ? "market" : "my price"}`
      : `Place ${type} ${dirWord.toLowerCase()}${calc.qty ? ` · ${fmtQty(calc.qty)}` : ""}`;

  return (
    <section className="card relative overflow-hidden" aria-labelledby="ticket-title">
      <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-24 opacity-70", dir === "long" ? "bg-[radial-gradient(80%_100%_at_50%_0%,rgb(var(--bull)/.14),transparent)]" : "bg-[radial-gradient(80%_100%_at_50%_0%,rgb(var(--bear)/.14),transparent)]")} />
      <div className="relative space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="ticket-title" className="text-sm font-semibold">
              Order ticket
            </h2>
            <p className="mt-0.5 text-xs text-muted">Plan the stop first. Size from risk, not from hope.</p>
          </div>
          {mode === "live" ? (
            <Badge tone={liveStatus === "error" ? "bear" : "emerald"}>
              <LiveDot ok={liveStatus === "ok"} /> {liveStatus === "error" ? "Live prices down" : "Live price"}
            </Badge>
          ) : (
            <Badge tone="amber">Manual prices</Badge>
          )}
        </div>

        {/* Symbol */}
        <div>
          <label htmlFor="ticket-symbol" className="mb-1.5 block text-xs font-medium text-muted">
            Instrument
          </label>
          <div className="flex items-stretch gap-2">
            <select id="ticket-symbol" value={tvSymbol} onChange={(e) => onSymbol(e.target.value)} className="input h-11 min-w-0 flex-1 appearance-none bg-[length:12px] bg-[right_10px_center] bg-no-repeat pr-8" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%23888'%3E%3Cpath d='M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z'/%3E%3C/svg%3E\")" }}>
              {!SYMBOL_GROUPS.some((g) => g.items.some((s) => s.tv === tvSymbol)) && <option value={tvSymbol}>{tvSymbol}</option>}
              {SYMBOL_GROUPS.map((g) => (
                <optgroup key={g.group} label={g.group === "Crypto" ? "Crypto · live prices" : `${g.group} · manual prices`}>
                  {g.items.map((s) => (
                    <option key={s.tv} value={s.tv}>
                      {s.label} · {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="flex min-w-[104px] flex-col items-end justify-center rounded-lg border border-line bg-panel-2 px-3">
              <span className="text-[10px] uppercase tracking-wider text-faint">{mode === "live" ? "Last" : "Your mark"}</span>
              <span className="font-display text-sm font-semibold tabular-nums" aria-live="polite">
                {mode === "live" ? (liveStatus === "ok" && livePrice !== null ? fmtPrice(livePrice, info.decimals) : liveStatus === "error" ? "—" : "…") : markPrice !== null ? fmtPrice(markPrice, info.decimals) : "—"}
              </span>
            </div>
          </div>
          {mode === "manual" && <p className="mt-1.5 text-[11px] leading-snug text-faint">No free live feed exists for this market. Type the price you see on the TradingView chart for entries, exits and stop checks.</p>}
        </div>

        <Seg
          label="Direction"
          value={dir}
          onChange={setDir}
          options={[
            { id: "long", label: <span className="inline-flex items-center gap-1.5"><ArrowUpRight className="h-4 w-4" /> Buy / Long</span>, tone: "bull" },
            { id: "short", label: <span className="inline-flex items-center gap-1.5"><ArrowDownRight className="h-4 w-4" /> Sell / Short</span>, tone: "bear" },
          ]}
        />

        <Seg label="Order type" size="sm" value={type} onChange={setType} options={[{ id: "market", label: "Market" }, { id: "limit", label: "Limit" }, { id: "stop", label: "Stop" }]} />

        {(type !== "market" || mode === "manual") && (
          <NumField
            label={type === "market" ? "Entry price (as shown on your chart)" : `${type === "limit" ? "Limit" : "Stop"} price`}
            value={priceS}
            onChange={setPriceS}
            placeholder={ref !== null ? fmtPrice(ref, info.decimals).replace(/,/g, "") : "0.00"}
            hint={
              instantFill
                ? `This ${type} price is already ${type === "limit" ? "better than" : "through"} the current price, so it will fill on the next check.`
                : type === "limit"
                  ? `Fills when price trades at or ${dir === "long" ? "below" : "above"} this level.`
                  : type === "stop"
                    ? `Fills when price trades at or ${dir === "long" ? "above" : "below"} this level (a breakout entry).`
                    : undefined
            }
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <NumField label="Stop-loss" value={stopS} onChange={setStopS} placeholder="Optional" invalid={!calc.stopOk} />
          <NumField label="Take-profit" value={targetS} onChange={setTargetS} placeholder="Optional" invalid={!calc.targetOk} />
        </div>

        {/* Size */}
        <div className="space-y-3 rounded-xl border border-line bg-panel-2/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-muted">
              <Calculator className="h-3.5 w-3.5 text-electric" /> Position size
            </span>
            <Seg className="w-[176px] shrink-0" size="sm" label="Sizing method" value={sizing} onChange={setSizing} options={[{ id: "risk", label: "Risk %" }, { id: "qty", label: "Quantity" }]} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {sizing === "risk" ? (
              <NumField label="Risk per trade" value={riskS} onChange={setRiskS} unit="%" hint={`Plan: ${plan.riskPerTradePct}%`} />
            ) : (
              <NumField label="Quantity (units)" value={qtyS} onChange={setQtyS} placeholder="0" />
            )}
            <div className="min-w-0">
              <div className="mb-1.5 text-xs font-medium text-muted">{sizing === "risk" ? "Quantity" : "Risk"}</div>
              <div className="flex h-11 items-center rounded-lg border border-dashed border-line px-3 font-display text-sm font-semibold tabular-nums">
                {sizing === "risk" ? (calc.qty ? fmtQty(calc.qty) : <span className="text-xs font-normal text-faint">{stop === null ? "Set a stop" : "—"}</span>) : calc.pctOfBal !== null ? `${calc.pctOfBal.toFixed(2)}%` : <span className="text-xs font-normal text-faint">Set a stop</span>}
              </div>
            </div>
          </div>
          {mode === "manual" && (
            <div className="grid grid-cols-2 items-end gap-3">
              <NumField
                label={
                  <>
                    Point value
                    <Tip text="Account currency per 1.0 price move, per unit. P&L = price move × quantity × point value. Most CFDs and stocks: 1. Futures-style contracts: the multiplier (e.g. 20 for a Nasdaq E-mini)." />
                  </>
                }
                value={pvS}
                onChange={setPvS}
                unit={currency}
              />
              <details className="group rounded-lg border border-line bg-panel px-3 py-2 text-[11px] leading-relaxed text-muted">
                <summary className="flex min-h-[28px] cursor-pointer list-none items-center gap-1.5 font-medium text-ink">
                  <Info className="h-3.5 w-3.5 text-electric" /> How to set this
                </summary>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>Forex: quantity in units (10,000 = 0.1 lot), point value 1.</li>
                  <li>Index CFD at £2 per point: quantity 2, point value 1.</li>
                  <li>Contracts: quantity in contracts, point value = multiplier.</li>
                  <li>No currency conversion is applied.</li>
                </ul>
              </details>
            </div>
          )}
        </div>

        {/* Risk summary */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-line bg-panel-2/40 p-3 text-xs sm:grid-cols-4 lg:grid-cols-2">
          <div>
            <dt className="text-faint">Money at risk</dt>
            <dd className={cn("mt-0.5 font-display text-sm font-semibold tabular-nums", overRisk ? "text-amber" : "text-ink")}>{calc.money !== null ? fmtMoney(calc.money, currency) : "—"}</dd>
          </div>
          <div>
            <dt className="text-faint">% of balance</dt>
            <dd className={cn("mt-0.5 font-display text-sm font-semibold tabular-nums", overRisk ? "text-amber" : "text-ink")}>{calc.pctOfBal !== null ? `${calc.pctOfBal.toFixed(2)}%` : "—"}</dd>
          </div>
          <div>
            <dt className="text-faint">Reward : risk</dt>
            <dd className={cn("mt-0.5 font-display text-sm font-semibold tabular-nums", lowRR ? "text-amber" : "text-ink")}>{calc.rr !== null ? `${calc.rr.toFixed(2)} : 1` : "—"}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-faint">
              Fees (round trip)
              {mode === "live" && <Tip text="Simulated exchange fee charged on entry and exit, based on trade value. Change the rate below." />}
            </dt>
            <dd className="mt-0.5 font-display text-sm font-semibold tabular-nums">{mode === "live" ? (calc.qty ? fmtMoney(calc.fees, currency) : `${feePct}% / side`) : "Not modelled"}</dd>
          </div>
        </dl>

        {mode === "live" && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
            <label htmlFor="fee-pct" className="flex items-center gap-2">
              Trading fee per side
              <span className="relative">
                <input
                  id="fee-pct"
                  inputMode="decimal"
                  className="input h-8 w-20 pr-6 text-xs tabular-nums"
                  value={feeS}
                  onChange={(e) => setFeeS(e.target.value)}
                  onBlur={() => {
                    const v = num(feeS);
                    if (v !== null && v >= 0 && v <= 2) onFeePct(v);
                    else setFeeS(String(feePct));
                  }}
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">%</span>
              </span>
            </label>
            {calc.notional !== null && <span>Trade value {fmtMoney(calc.notional, currency)}</span>}
          </div>
        )}
        {mode === "live" && <p className="-mt-2 text-[11px] text-faint">Crypto prices are in USDT; P&L is counted 1:1 in {currency} for simplicity.</p>}

        {/* Warnings */}
        <div className="space-y-2" aria-live="polite">
          {overRisk && (
            <div className="flex gap-2 rounded-lg border border-amber/30 bg-amber/[.07] px-3 py-2 text-xs text-amber">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                This risks {calc.pctOfBal?.toFixed(2)}% of your balance, above your plan's {plan.riskPerTradePct}% per trade. It will be journalled as outside your plan.
              </span>
            </div>
          )}
          {stop === null && entry !== null && !!calc.qty && (
            <div className="flex gap-2 rounded-lg border border-amber/30 bg-amber/[.07] px-3 py-2 text-xs text-amber">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>No stop-loss means your risk is undefined. Professionals decide where they're wrong before they enter.</span>
            </div>
          )}
          {lowRR && (
            <div className="flex gap-2 rounded-lg border border-line bg-panel-2/60 px-3 py-2 text-xs text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric" />
              <span>
                Reward : risk of {calc.rr?.toFixed(2)} is below your plan's minimum of {plan.minRR}.
              </span>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="ticket-note" className="mb-1.5 block text-xs font-medium text-muted">
            Why am I taking this?
          </label>
          <textarea id="ticket-note" rows={2} className="input min-h-[64px] resize-y" placeholder="Setup, confirmation, where I'm wrong…" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>

        {daily.over && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-bear/40 bg-bear/[.08] p-3 text-xs text-ink">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--bear))]" checked={ack} onChange={(e) => setAck(e.target.checked)} />
            <span>
              <span className="flex items-center gap-1.5 font-semibold text-bear">
                <ShieldAlert className="h-3.5 w-3.5" /> I understand I'm over my daily loss limit
              </span>
              <span className="mt-0.5 block text-muted">Your plan says to stop for the day. This trade will be journalled as outside your plan.</span>
            </span>
          </label>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-bear/30 bg-bear/[.07] px-3 py-2 text-xs text-bear">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={(mode === "live" && type === "market" && liveStatus !== "ok") || (daily.over && !ack)}
          className={cn(
            "flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50",
            dir === "long" ? "bg-bull text-black shadow-[0_10px_30px_-12px_rgb(var(--bull)/.9)] hover:brightness-110" : "bg-bear text-white shadow-[0_10px_30px_-12px_rgb(var(--bear)/.9)] hover:brightness-110",
          )}
        >
          <CheckCircle2 className="h-4 w-4" /> <span className="truncate">{cta}</span>
        </button>
        <p className="text-center text-[11px] text-faint">Simulated money only. No real orders are sent anywhere.</p>
      </div>
    </section>
  );
}
