import type { Candle } from "./types";

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  const k = 2 / (period + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      out.push(null);
      continue;
    }
    if (prev === null) {
      // seed with SMA of the first `period` values
      prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
    } else {
      prev = values[i] * k + prev * (1 - k);
    }
    out.push(prev);
  }
  return out;
}

/** RSI with Wilder smoothing. */
export function rsi(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgG = gain / period;
  let avgL = loss / period;
  out[period] = avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL);
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgG = (avgG * (period - 1) + Math.max(d, 0)) / period;
    avgL = (avgL * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL);
  }
  return out;
}

/** Session-anchored VWAP using typical price; null before the anchor index. */
export function vwap(candles: Candle[], anchor = 0): (number | null)[] {
  let pv = 0;
  let v = 0;
  return candles.map((c, i) => {
    if (i < anchor) return null;
    const tp = (c.high + c.low + c.close) / 3;
    pv += tp * c.volume;
    v += c.volume;
    return v === 0 ? null : pv / v;
  });
}

export function atr(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = [];
  let prev: number | null = null;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const tr =
      i === 0
        ? c.high - c.low
        : Math.max(c.high - c.low, Math.abs(c.high - candles[i - 1].close), Math.abs(c.low - candles[i - 1].close));
    if (i < period - 1) {
      out.push(null);
      prev = (prev ?? 0) + tr;
      continue;
    }
    if (i === period - 1) {
      prev = ((prev ?? 0) + tr) / period;
    } else {
      prev = ((prev as number) * (period - 1) + tr) / period;
    }
    out.push(prev);
  }
  return out;
}

/** Simple fractal swing detection (left/right strength). */
export function swings(candles: Candle[], strength = 2) {
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = strength; i < candles.length - strength; i++) {
    let isH = true;
    let isL = true;
    for (let k = 1; k <= strength; k++) {
      if (candles[i - k].high >= candles[i].high || candles[i + k].high > candles[i].high) isH = false;
      if (candles[i - k].low <= candles[i].low || candles[i + k].low < candles[i].low) isL = false;
    }
    if (isH) highs.push(i);
    if (isL) lows.push(i);
  }
  return { highs, lows };
}

/** Detect all three-candle fair value gaps. */
export function findFVGs(candles: Candle[]) {
  const res: { index: number; dir: "bull" | "bear"; top: number; bottom: number }[] = [];
  for (let i = 2; i < candles.length; i++) {
    const a = candles[i - 2];
    const c = candles[i];
    if (c.low > a.high) res.push({ index: i - 1, dir: "bull", top: c.low, bottom: a.high });
    if (c.high < a.low) res.push({ index: i - 1, dir: "bear", top: a.low, bottom: c.high });
  }
  return res;
}

export function isValidCandle(c: Candle) {
  return (
    Number.isFinite(c.open) &&
    Number.isFinite(c.close) &&
    c.high >= Math.max(c.open, c.close) &&
    c.low <= Math.min(c.open, c.close) &&
    c.high >= c.low &&
    c.volume >= 0
  );
}

/**
 * Aggregate base candles into groups of k (higher timeframe). Only pass candles that have
 * already been revealed: the final group may be incomplete, exactly like a live forming candle.
 */
export function aggregate(candles: Candle[], k: number): Candle[] {
  if (k <= 1) return candles;
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i += k) {
    const g = candles.slice(i, i + k);
    out.push({ time: g[0].time, open: g[0].open, close: g[g.length - 1].close, high: Math.max(...g.map((c) => c.high)), low: Math.min(...g.map((c) => c.low)), volume: g.reduce((a, c) => a + c.volume, 0) });
  }
  return out;
}

/** VWAP that resets at each UTC day boundary (session-anchored). */
export function vwapDaily(candles: Candle[]): (number | null)[] {
  let pv = 0;
  let v = 0;
  let day = -1;
  return candles.map((c) => {
    const d = Math.floor(c.time / 86400);
    if (d !== day) {
      day = d;
      pv = 0;
      v = 0;
    }
    pv += ((c.high + c.low + c.close) / 3) * c.volume;
    v += c.volume;
    return v ? pv / v : null;
  });
}

export function tfLabel(sec: number) {
  if (sec % 86400 === 0) return `${sec / 86400}D`;
  if (sec % 3600 === 0) return `${sec / 3600}H`;
  return `${Math.round(sec / 60)}m`;
}
