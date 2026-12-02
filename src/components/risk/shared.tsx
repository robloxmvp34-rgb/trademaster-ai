"use client";

import { useId, type ReactNode } from "react";
import { cn, Tip } from "@/components/ui";
import type { Currency } from "@/store/types";

export const CURRENCIES: Currency[] = ["GBP", "USD", "EUR"];
export const SYMBOL: Record<string, string> = { GBP: "£", USD: "$", EUR: "€", JPY: "¥", CHF: "CHF ", CAD: "C$", AUD: "A$", NZD: "NZ$" };

export const money = (x: number, cur: string, dp = 2) => {
  if (!Number.isFinite(x)) return "—";
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: cur, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(x);
  } catch {
    return `${x.toFixed(dp)} ${cur}`;
  }
};
export const num = (x: number, dp = 2) => (Number.isFinite(x) ? x.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp }) : "—");
export const pct = (x: number, dp = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(dp)}%` : "—");

/** Recharts colour helper bound to the theme tokens. */
export const col = (v: string, a = 1) => `rgb(var(--${v}) / ${a})`;
export const tooltipStyle = {
  contentStyle: { background: "rgb(var(--panel))", border: "1px solid rgb(var(--line))", borderRadius: 10, fontSize: 12, color: "rgb(var(--ink))" },
  itemStyle: { color: "rgb(var(--ink))" },
  labelStyle: { color: "rgb(var(--muted))" },
};

/** Numeric input that keeps the raw text while typing and reports NaN for empty/invalid input. */
export function NumInput({
  label,
  value,
  onChange,
  suffix,
  prefix,
  step = "any",
  min,
  max,
  hint,
  tip,
  className,
  placeholder,
}: {
  label: ReactNode;
  value: number;
  onChange: (v: number) => void;
  suffix?: ReactNode;
  prefix?: ReactNode;
  step?: number | "any";
  min?: number;
  max?: number;
  hint?: ReactNode;
  tip?: ReactNode;
  className?: string;
  placeholder?: string;
}) {
  const id = useId();
  const invalid = Number.isNaN(value) || (min !== undefined && value < min) || (max !== undefined && value > max);
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-xs font-medium text-muted">
        {label}
        {tip && <Tip text={tip} />}
      </label>
      <div className={cn("flex items-center rounded-lg border bg-panel-2 transition focus-within:border-electric/70 focus-within:ring-2 focus-within:ring-electric/20", invalid ? "border-amber/60" : "border-line")}>
        {prefix && <span className="pl-3 text-sm text-faint">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          placeholder={placeholder}
          value={Number.isNaN(value) ? "" : value}
          onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
          aria-invalid={invalid || undefined}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-sm tabular-nums text-ink outline-none placeholder:text-faint [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {suffix && <span className="whitespace-nowrap pr-3 text-xs text-faint">{suffix}</span>}
      </div>
      {hint && <p className="mt-1 text-[11px] leading-snug text-faint">{hint}</p>}
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[]; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-panel-2 p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", value === o.id ? "bg-panel text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Highlighted output block. */
export function Result({ label, value, sub, tone = "emerald", big }: { label: ReactNode; value: ReactNode; sub?: ReactNode; tone?: "emerald" | "electric" | "violet" | "amber" | "bear" | "muted"; big?: boolean }) {
  const t = { emerald: "text-emerald", electric: "text-electric", violet: "text-violet", amber: "text-amber", bear: "text-bear", muted: "text-ink" }[tone];
  return (
    <div className="min-w-0 rounded-xl border border-line bg-panel-2/60 px-3 py-2.5">
      <div className="label truncate">{label}</div>
      <div className={cn("mt-1 font-display font-semibold tabular-nums tracking-tight", big ? "text-2xl" : "text-lg", t)}>{value}</div>
      {sub && <div className="mt-0.5 text-[11px] leading-snug text-muted">{sub}</div>}
    </div>
  );
}

export function Explain({ children }: { children: ReactNode }) {
  return <p className="mt-4 border-t border-line/70 pt-3 text-xs leading-relaxed text-muted">{children}</p>;
}

export function Formula({ children }: { children: ReactNode }) {
  return <code className="rounded-md border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[11px] text-ink">{children}</code>;
}

export function Range({ label, value, onChange, min, max, step, format, id }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string; id?: string }) {
  const rid = useId();
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <label htmlFor={id ?? rid} className="font-medium text-muted">
          {label}
        </label>
        <span className="font-mono tabular-nums text-ink">{format(value)}</span>
      </div>
      <input id={id ?? rid} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[rgb(var(--emerald))]" aria-valuetext={format(value)} />
    </div>
  );
}

/* ---------------- Shared forex maths ---------------- */
export const FX_PAIRS = ["EUR/USD", "GBP/USD", "AUD/USD", "NZD/USD", "USD/CAD", "USD/CHF", "EUR/GBP", "EUR/CHF", "GBP/CHF", "EUR/AUD", "USD/JPY", "EUR/JPY", "GBP/JPY", "AUD/JPY"] as const;

export const pipSizeOf = (pair: string) => (pair.endsWith("JPY") ? 0.01 : 0.0001);
export const quoteOf = (pair: string) => pair.split("/")[1];
export const baseOf = (pair: string) => pair.split("/")[0];

/**
 * Pip value for `units` of a pair, in account currency.
 * `rate` = how many units of the QUOTE currency one unit of the ACCOUNT currency buys
 * (only needed when quote ≠ account). Returns NaN when a rate is needed but missing.
 */
export function pipValue(pair: string, units: number, account: string, rate: number) {
  const inQuote = units * pipSizeOf(pair);
  if (quoteOf(pair) === account) return inQuote;
  if (!(rate > 0)) return NaN;
  return inQuote / rate;
}

export function rateLabel(pair: string, account: string) {
  const q = quoteOf(pair);
  if (q === account) return null;
  const direct = baseOf(pair) === account ? ` (this is simply the ${pair} price)` : "";
  return { title: `Exchange rate: 1 ${account} = ? ${q}`, hint: `You enter this; nothing is fetched. Use your broker's current ${account}/${q} rate${direct}.` };
}

/* ---------------- Futures contract presets (USD-denominated) ---------------- */
export interface FuturesSpec {
  id: string;
  name: string;
  tick: number; // minimum price increment
  tickValue: number; // USD per tick per contract
}
export const FUTURES: FuturesSpec[] = [
  { id: "ES", name: "E-mini S&P 500", tick: 0.25, tickValue: 12.5 },
  { id: "MES", name: "Micro E-mini S&P 500", tick: 0.25, tickValue: 1.25 },
  { id: "NQ", name: "E-mini Nasdaq-100", tick: 0.25, tickValue: 5 },
  { id: "MNQ", name: "Micro E-mini Nasdaq-100", tick: 0.25, tickValue: 0.5 },
  { id: "CL", name: "Crude oil (WTI)", tick: 0.01, tickValue: 10 },
  { id: "GC", name: "Gold", tick: 0.1, tickValue: 10 },
  { id: "6E", name: "Euro FX", tick: 0.00005, tickValue: 6.25 },
];
