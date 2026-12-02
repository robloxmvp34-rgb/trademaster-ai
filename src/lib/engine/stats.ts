/** Trading-performance statistics. Pure functions; never fabricate data. */

export interface TradeLike {
  date: string; // ISO
  pnl: number;
  r?: number | null;
  strategy?: string;
  session?: string;
  instrument?: string;
  followedPlan?: boolean;
}

export interface PerfStats {
  count: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number; // 0-1
  avgWin: number;
  avgLoss: number; // positive number
  profitFactor: number | null; // null when there are no losses
  expectancy: number; // per trade, currency
  expectancyR: number | null;
  totalPnl: number;
  maxDrawdown: number; // currency, positive
  maxDrawdownPct: number | null; // relative to starting balance + peak
  ruleAdherence: number | null;
  largestWin: number;
  largestLoss: number;
  longestLosingStreak: number;
}

export function computeStats(trades: TradeLike[], startingBalance?: number): PerfStats {
  const sorted = [...trades].sort((a, b) => a.date.localeCompare(b.date));
  const wins = sorted.filter((t) => t.pnl > 0);
  const losses = sorted.filter((t) => t.pnl < 0);
  const grossW = wins.reduce((a, t) => a + t.pnl, 0);
  const grossL = -losses.reduce((a, t) => a + t.pnl, 0);
  const n = sorted.length;
  let eq = startingBalance ?? 0;
  let peak = eq;
  let mdd = 0;
  let mddPct: number | null = startingBalance ? 0 : null;
  let streak = 0;
  let worst = 0;
  for (const t of sorted) {
    eq += t.pnl;
    peak = Math.max(peak, eq);
    const dd = peak - eq;
    if (dd > mdd) mdd = dd;
    if (startingBalance && peak > 0) mddPct = Math.max(mddPct ?? 0, dd / peak);
    streak = t.pnl < 0 ? streak + 1 : 0;
    worst = Math.max(worst, streak);
  }
  const rs = sorted.map((t) => t.r).filter((r): r is number => typeof r === "number" && Number.isFinite(r));
  const planned = sorted.filter((t) => typeof t.followedPlan === "boolean");
  return {
    count: n,
    wins: wins.length,
    losses: losses.length,
    breakeven: n - wins.length - losses.length,
    winRate: n ? wins.length / n : 0,
    avgWin: wins.length ? grossW / wins.length : 0,
    avgLoss: losses.length ? grossL / losses.length : 0,
    profitFactor: grossL > 0 ? grossW / grossL : null,
    expectancy: n ? (grossW - grossL) / n : 0,
    expectancyR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null,
    totalPnl: grossW - grossL,
    maxDrawdown: mdd,
    maxDrawdownPct: mddPct,
    ruleAdherence: planned.length ? planned.filter((t) => t.followedPlan).length / planned.length : null,
    largestWin: wins.length ? Math.max(...wins.map((t) => t.pnl)) : 0,
    largestLoss: losses.length ? Math.min(...losses.map((t) => t.pnl)) : 0,
    longestLosingStreak: worst,
  };
}

export function equityCurve(trades: TradeLike[], start = 0) {
  const sorted = [...trades].sort((a, b) => a.date.localeCompare(b.date));
  let eq = start;
  return [{ i: 0, equity: start, label: "Start" }, ...sorted.map((t, k) => ({ i: k + 1, equity: (eq += t.pnl), label: t.date.slice(0, 10) }))];
}

export function groupStats<T extends TradeLike>(trades: T[], key: (t: T) => string | undefined) {
  const m = new Map<string, T[]>();
  for (const t of trades) {
    const k = key(t) || "Unspecified";
    m.set(k, [...(m.get(k) ?? []), t]);
  }
  return [...m.entries()].map(([k, list]) => ({ key: k, ...computeStats(list) })).sort((a, b) => b.count - a.count);
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Standard error of a proportion and a rough 95% interval. */
export function winRateInterval(wins: number, n: number) {
  if (n === 0) return { p: 0, low: 0, high: 1, se: 0 };
  const p = wins / n;
  // Wilson score interval: better behaved than the normal approximation for small n
  const z = 1.96;
  const den = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return { p, low: Math.max(0, centre - half), high: Math.min(1, centre + half), se: Math.sqrt((p * (1 - p)) / n) };
}

/** Plain-language verdict on whether a sample is large enough to say anything. */
export function evidenceVerdict(n: number, expectancyR: number | null, rs: number[]) {
  if (n < 20) return { level: "insufficient" as const, text: `Only ${n} trades. This is far too few to draw any conclusion: randomness dominates. Keep collecting data without changing the rules.` };
  const mean = expectancyR ?? 0;
  const sd = rs.length > 1 ? Math.sqrt(rs.reduce((a, r) => a + (r - mean) ** 2, 0) / (rs.length - 1)) : 0;
  const se = sd / Math.sqrt(Math.max(1, rs.length));
  const lo = mean - 1.96 * se;
  const hi = mean + 1.96 * se;
  const ci = `95% interval for expectancy: ${lo.toFixed(2)}R to ${hi.toFixed(2)}R`;
  if (n < 50) return { level: "early" as const, text: `${n} trades: early evidence only. ${ci}. A range this wide is consistent with no edge at all.` };
  if (lo > 0) return { level: "promising" as const, text: `${n} trades with a positive interval (${ci}). That justifies further out-of-sample and forward testing, not live risk yet. Check for overfitting and hindsight bias.` };
  if (hi < 0) return { level: "negative" as const, text: `${n} trades and the evidence points to negative expectancy (${ci}). Review the rules before testing further.` };
  return { level: "inconclusive" as const, text: `${n} trades, still inconclusive (${ci}). The interval includes zero.` };
}
