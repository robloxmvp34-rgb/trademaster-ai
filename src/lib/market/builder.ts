import { Rng } from "./rng";

/** A candle expressed in abstract "units" in bullish orientation. */
export interface UBar {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface WalkOpts {
  noise?: number;
  wick?: number;
  floor?: number;
  ceil?: number;
  vol?: number;
}

/**
 * Builds candle sequences in abstract price units (bull orientation).
 * Scenarios are later converted to real prices and mirrored for bearish variants.
 * Every bar satisfies h >= max(o,c) and l <= min(o,c) by construction.
 */
export class Builder {
  bars: UBar[] = [];
  x: number;
  constructor(
    public r: Rng,
    start = 0,
  ) {
    this.x = start;
  }

  get i() {
    return this.bars.length - 1;
  }

  private push(o: number, c: number, hiExt: number, loExt: number, vol: number, floor = -Infinity, ceil = Infinity) {
    let h = Math.max(o, c) + Math.max(0, hiExt);
    let l = Math.min(o, c) - Math.max(0, loExt);
    h = Math.max(Math.min(h, ceil), Math.max(o, c));
    l = Math.min(Math.max(l, floor), Math.min(o, c));
    const body = Math.abs(c - o);
    const v = Math.round(1000 * (0.6 + this.r.next() * 0.7) * (1 + body * 0.9) * vol);
    this.bars.push({ o, h, l, c, v });
    this.x = c;
  }

  /** Brownian-bridge walk to `to` over n bars (close of the last bar == to). */
  walk(n: number, to: number, opts: WalkOpts = {}) {
    const { noise = 0.55, wick = 0.32, floor = -Infinity, ceil = Infinity, vol = 1 } = opts;
    n = Math.max(1, Math.round(n));
    const x0 = this.x;
    const S: number[] = [];
    let s = 0;
    for (let k = 0; k < n; k++) {
      s += this.r.gauss() * noise;
      S.push(s);
    }
    const Sn = S[n - 1];
    for (let k = 0; k < n; k++) {
      const f = (k + 1) / n;
      let c = k === n - 1 ? to : x0 + (to - x0) * f + (S[k] - f * Sn);
      c = Math.min(Math.max(c, floor + 0.05), ceil - 0.05);
      if (k === n - 1) c = to;
      const o = this.x;
      this.push(o, c, Math.abs(this.r.gauss()) * wick, Math.abs(this.r.gauss()) * wick, vol, floor, ceil);
    }
    return this;
  }

  /** Explicit bar: opens at the previous close. hi/lo are wick extensions beyond the body. */
  bar(c: number, opts: { hi?: number; lo?: number; vol?: number; o?: number } = {}) {
    const o = opts.o ?? this.x;
    const hi = opts.hi ?? Math.abs(this.r.gauss()) * 0.15;
    const lo = opts.lo ?? Math.abs(this.r.gauss()) * 0.15;
    this.push(o, c, hi, lo, opts.vol ?? 1);
    return this;
  }

  /** Bar with explicit absolute high/low (clamped to remain valid). */
  barHL(c: number, h: number, l: number, vol = 1) {
    const o = this.x;
    this.push(o, c, h - Math.max(o, c), Math.min(o, c) - l, vol);
    return this;
  }

  /** Tight sideways chop around current price within [lo, hi]. */
  chop(n: number, lo: number, hi: number, vol = 0.7) {
    for (let k = 0; k < n; k++) {
      const target = lo + (hi - lo) * (0.2 + 0.6 * this.r.next());
      const o = this.x;
      const c = Math.min(Math.max(target, lo), hi);
      const top = Math.max(o, c);
      const bot = Math.min(o, c);
      this.push(o, c, Math.min(hi - top, Math.abs(this.r.gauss()) * 0.25), Math.min(bot - lo, Math.abs(this.r.gauss()) * 0.25), vol);
    }
    return this;
  }

  maxHigh(from: number, to: number) {
    let best = { i: from, x: -Infinity };
    for (let k = Math.max(0, from); k <= Math.min(to, this.i); k++) if (this.bars[k].h > best.x) best = { i: k, x: this.bars[k].h };
    return best;
  }
  minLow(from: number, to: number) {
    let best = { i: from, x: Infinity };
    for (let k = Math.max(0, from); k <= Math.min(to, this.i); k++) if (this.bars[k].l < best.x) best = { i: k, x: this.bars[k].l };
    return best;
  }
  /** Force a bar's low (keeps candle valid). */
  setLow(i: number, x: number) {
    const b = this.bars[i];
    b.l = Math.min(x, Math.min(b.o, b.c));
  }
  setHigh(i: number, x: number) {
    const b = this.bars[i];
    b.h = Math.max(x, Math.max(b.o, b.c));
  }
}
