import type { Direction, Outcome } from "@/types/content";
import { buildScenario, INSTRUMENTS } from "./scenarios";
import { Rng } from "./rng";
import type { Candle, Instrument, Scenario } from "./types";

export interface SmtPair {
  seed: number;
  direction: Direction;
  outcome: Outcome;
  primary: Scenario; // the market that DID take liquidity
  secondary: { candles: Candle[]; instrument: Instrument };
  /** display order: which chart (A or B) is the primary */
  primaryIsA: boolean;
  sweepIndex: number;
  priorIndex: number; // where the earlier swing (equal lows/highs) formed
  cut: number;
}

/**
 * Two correlated simulated markets (EURUSD-like and GBPUSD-like). The primary sweeps its prior
 * low (bull) / high (bear); the secondary tracks it closely but FAILS to make the new extreme.
 * That failure is SMT divergence in ICT terminology: an interpretive signal, not a guarantee.
 */
export function buildSmtPair(seed: number, direction?: Direction, outcome?: Outcome): SmtPair {
  const r = new Rng(seed * 19 + 11);
  const dir: Direction = direction ?? (r.next() < 0.5 ? "bull" : "bear");
  const out: Outcome = outcome ?? (r.next() < 0.6 ? "success" : "failure");
  const [i1, i2] = r.next() < 0.5 ? [INSTRUMENTS[0], INSTRUMENTS[1]] : [INSTRUMENTS[1], INSTRUMENTS[0]];
  const primary = buildScenario({ kind: "liquidity-sweep", direction: dir, outcome: out, seed, instrument: i1.symbol });
  const sweep = primary.targets.find((t) => t.id === "sweep")!.zone.from;
  const lvl = primary.annotations.find((a) => a.type === "level");
  const prior = lvl && lvl.type === "level" ? lvl.from : Math.max(0, sweep - 12);

  const u1 = i1.base * i1.unitFactor;
  const u2 = i2.base * i2.unitFactor;
  const k = 0.85 + r.next() * 0.25; // relative beta
  const f = Math.pow(10, i2.decimals);
  const round = (x: number) => Math.round(x * f) / f;
  // small, smooth idiosyncratic drift so the two markets are correlated but not identical
  let drift = 0;
  const map = (p: number) => i2.base + ((p - i1.base) / u1) * u2 * k + drift * u2;
  const sec: Candle[] = primary.candles.map((c) => {
    drift = drift * 0.92 + r.gauss() * 0.12;
    const o = map(c.open);
    const cl = map(c.close);
    const h = map(c.high);
    const l = map(c.low);
    return { time: c.time, open: o, close: cl, high: Math.max(h, l, o, cl), low: Math.min(h, l, o, cl), volume: Math.round(c.volume * (0.8 + r.next() * 0.4)) };
  });
  // enforce the divergence: around the sweep, the secondary stays beyond its own prior extreme
  const bull = dir === "bull";
  const priorExt = bull ? Math.min(...sec.slice(prior - 1, sweep - 1).map((c) => c.low)) : Math.max(...sec.slice(prior - 1, sweep - 1).map((c) => c.high));
  const floor = bull ? priorExt + 0.45 * u2 : priorExt - 0.45 * u2;
  for (let i = sweep - 1; i <= Math.min(sec.length - 1, sweep + 1); i++) {
    const c = sec[i];
    if (bull) {
      const lift = Math.max(0, floor - c.low);
      sec[i] = { ...c, low: c.low + lift, open: Math.max(c.open, c.low + lift), close: Math.max(c.close, c.low + lift), high: Math.max(c.high, c.low + lift) };
    } else {
      const drop = Math.max(0, c.high - floor);
      sec[i] = { ...c, high: c.high - drop, open: Math.min(c.open, c.high - drop), close: Math.min(c.close, c.high - drop), low: Math.min(c.low, c.high - drop) };
    }
  }
  // keep candles continuous where we adjusted opens/closes
  for (let i = 1; i < sec.length; i++) {
    const c = sec[i];
    const o = c.open;
    sec[i] = { ...c, high: Math.max(c.high, o, c.close), low: Math.min(c.low, o, c.close) };
  }
  const secondary = sec.map((c) => ({ ...c, open: round(c.open), high: round(c.high), low: round(c.low), close: round(c.close) }));
  return { seed, direction: dir, outcome: out, primary, secondary: { candles: secondary, instrument: i2 }, primaryIsA: r.next() < 0.5, sweepIndex: sweep, priorIndex: prior, cut: primary.cut };
}
