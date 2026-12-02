"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { AlertTriangle, Crosshair, Repeat } from "lucide-react";
import { useStore } from "@/store";
import { STRATEGY_MAP } from "@/lib/content";
import { Badge, Button, cn, Modal, Tip, type Tone } from "@/components/ui";
import type { Strategy } from "@/types/content";

/* ---------------- taxonomy helpers ---------------- */

export const FAMILY_TONE: Record<Strategy["family"], Tone> = {
  "ICT / SMC": "violet",
  "Price Action": "emerald",
  Indicator: "electric",
  Session: "amber",
  "Mean Reversion": "muted",
  Trend: "emerald",
};

export const DIFFICULTY_TONE: Record<Strategy["difficulty"], Tone> = { Beginner: "emerald", Intermediate: "electric", Advanced: "violet" };
export const DIFFICULTY_RANK: Record<Strategy["difficulty"], number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };

/** Market strings are free text in the content; these buckets make them filterable. */
export const MARKET_BUCKETS: { id: string; label: string; test: RegExp }[] = [
  { id: "forex", label: "Forex", test: /forex|usd|eur|gbp|jpy/i },
  { id: "indices", label: "Indices", test: /ind(ex|ices)|ES\b|NQ|DAX|FTSE|YM\b/i },
  { id: "stocks", label: "Stocks", test: /stock|equit|large-cap(?! crypto)/i },
  { id: "crypto", label: "Crypto", test: /crypto|btc|eth/i },
  { id: "commodities", label: "Gold & commodities", test: /gold|xau|commodit|oil/i },
];

export const TF_BUCKETS: { id: string; label: string; test: RegExp }[] = [
  { id: "scalp", label: "1m–5m", test: /\b[135]m\b|1m–5m/ },
  { id: "m15", label: "15m–30m", test: /15m|30m/ },
  { id: "h1", label: "1H", test: /\b1H\b/ },
  { id: "h4", label: "4H", test: /\b4H\b/ },
  { id: "daily", label: "Daily+", test: /daily|weekly/i },
];

export const marketsOf = (s: Strategy) => MARKET_BUCKETS.filter((b) => s.markets.some((m) => b.test.test(m))).map((b) => b.id);
export const timeframesOf = (s: Strategy) => TF_BUCKETS.filter((b) => s.timeframes.some((t) => b.test.test(t))).map((b) => b.id);

/* ---------------- traits ---------------- */

export const TRAITS: { key: keyof Strategy["traits"]; label: string; low: string; high: string }[] = [
  { key: "complexity", label: "Complexity", low: "simple", high: "complex" },
  { key: "frequency", label: "Frequency", low: "few setups", high: "many setups" },
  { key: "screenTime", label: "Screen time", low: "little", high: "a lot" },
  { key: "discretion", label: "Discretion", low: "rule-based", high: "judgement-heavy" },
  { key: "newsSensitivity", label: "News sensitivity", low: "low", high: "high" },
];

export const TRAIT_NOTE = "Qualitative 1–5 ratings to help you compare how a strategy is traded. They are editorial judgements, not performance statistics, and say nothing about profitability.";

export function TraitBars({ traits, className, dense }: { traits: Strategy["traits"]; className?: string; dense?: boolean }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center gap-1.5">
        <span className="label text-[10px]">Qualitative traits</span>
        <Tip text={TRAIT_NOTE} />
      </div>
      <dl className={cn("grid gap-x-4", dense ? "gap-y-1" : "gap-y-1.5")}>
        {TRAITS.map((t) => (
          <div key={t.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <dt className="truncate text-[11px] text-muted">{t.label}</dt>
            <dd className="flex items-center gap-1" aria-label={`${t.label}: ${traits[t.key]} of 5 (${traits[t.key] >= 4 ? t.high : traits[t.key] <= 2 ? t.low : "moderate"})`}>
              <Pips value={traits[t.key]} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Pips({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cn("h-1.5 w-4 rounded-full", i < value ? (value >= 4 ? "bg-violet" : value === 3 ? "bg-electric" : "bg-emerald") : "bg-line")} />
      ))}
    </span>
  );
}

/* ---------------- focus mechanism ---------------- */

export const MAX_FOCUS = 2;

/**
 * Focus strategies live in plan.focusStrategies. Adding a third opens a firm
 * warning that explains why switching prevents evidence building, and lets the
 * user consciously swap one out instead.
 */
export function useFocus() {
  const focus = useStore((s) => s.plan.focusStrategies);
  const setPlan = useStore((s) => s.setPlan);
  const [pending, setPending] = useState<string | null>(null);

  const isFocus = useCallback((id: string) => focus.includes(id), [focus]);
  const toggle = useCallback(
    (id: string) => {
      if (focus.includes(id)) return setPlan({ focusStrategies: focus.filter((x) => x !== id) });
      if (focus.length >= MAX_FOCUS) return setPending(id);
      setPlan({ focusStrategies: [...focus, id] });
    },
    [focus, setPlan],
  );
  const swap = (out: string) => {
    if (!pending) return;
    setPlan({ focusStrategies: [...focus.filter((x) => x !== out), pending] });
    setPending(null);
  };

  const pendingS = pending ? STRATEGY_MAP.get(pending) : undefined;
  const modal = (
    <Modal
      open={!!pendingS}
      onClose={() => setPending(null)}
      title="Two focus strategies is the limit"
      footer={
        <Button variant="primary" onClick={() => setPending(null)}>
          Keep my current focus
        </Button>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="flex gap-3 rounded-xl border border-amber/30 bg-amber/[.07] p-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
          <p className="leading-relaxed text-muted">
            You already have {MAX_FOCUS} focus strategies. Spreading attention across more means none of them collects enough trades to tell you anything. Constant switching is one of the most common reasons learners never build evidence: every strategy looks broken after a few losses, so the next one gets picked, and the sample resets to zero.
          </p>
        </div>
        <p className="text-muted">
          If you genuinely want to study <span className="font-medium text-ink">{pendingS?.name}</span> instead, swap it for one of your current focus strategies. Ideally, finish a full backtest (50+ trades) on the one you drop first.
        </p>
        <ul className="space-y-2">
          {focus.map((id) => {
            const s = STRATEGY_MAP.get(id);
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-panel-2/60 px-3 py-2">
                <span className="min-w-0 truncate font-medium">{s?.name ?? id}</span>
                <Button size="sm" variant="outline" onClick={() => swap(id)}>
                  <Repeat className="h-3.5 w-3.5" /> Swap out
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
  return { focus, isFocus, toggle, modal };
}

export function FocusButton({ active, onClick, size = "sm", className }: { active: boolean; onClick: () => void; size?: "sm" | "md"; className?: string }) {
  return (
    <Button size={size} variant={active ? "primary" : "outline"} onClick={onClick} aria-pressed={active} className={className}>
      <Crosshair className="h-3.5 w-3.5" />
      {active ? "In focus" : "Set as focus"}
    </Button>
  );
}

/* ---------------- small bits ---------------- */

export function ChipList({ items, max, tone = "muted" }: { items: string[]; max?: number; tone?: Tone }) {
  const shown = max ? items.slice(0, max) : items;
  const rest = max ? items.length - shown.length : 0;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((m) => (
        <Badge key={m} tone={tone} className="max-w-full truncate whitespace-normal">
          {m}
        </Badge>
      ))}
      {rest > 0 && (
        <Badge tone="muted" className="text-faint">
          +{rest}
        </Badge>
      )}
    </div>
  );
}

export function StrategyLink({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <Link prefetch={false} href={`/strategies/${id}`} className={cn("rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", className)}>
      {children}
    </Link>
  );
}
