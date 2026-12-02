import type { Direction, Outcome, ScenarioKind } from "@/types/content";
import { Builder } from "./builder";
import { Rng } from "./rng";
import { ema, rsi, vwap } from "./indicators";
import type { AnnColor, Annotation, Candle, Confluence, Instrument, Scenario, Target } from "./types";

/* ------------------------------------------------------------------ */
/* Instruments (all clearly labelled as simulated)                     */
/* ------------------------------------------------------------------ */

export const INSTRUMENTS: Instrument[] = [
  { symbol: "SIM-EURUSD", name: "Euro / US Dollar (simulated)", base: 1.085, decimals: 5, pip: 0.0001, pipLabel: "pip", unitFactor: 0.0009, spreadPips: 0.8, valuePerPointPerUnit: 1, sizeLabel: "units" },
  { symbol: "SIM-GBPUSD", name: "British Pound / US Dollar (simulated)", base: 1.265, decimals: 5, pip: 0.0001, pipLabel: "pip", unitFactor: 0.001, spreadPips: 1.2, valuePerPointPerUnit: 1, sizeLabel: "units" },
  { symbol: "SIM-NAS100", name: "Nasdaq 100 index (simulated)", base: 18250, decimals: 2, pip: 1, pipLabel: "point", unitFactor: 0.0013, spreadPips: 1.5, valuePerPointPerUnit: 1, sizeLabel: "per point" },
  { symbol: "SIM-XAUUSD", name: "Gold / US Dollar (simulated)", base: 2350, decimals: 2, pip: 0.1, pipLabel: "pip", unitFactor: 0.0011, spreadPips: 2.5, valuePerPointPerUnit: 1, sizeLabel: "oz" },
  { symbol: "SIM-BTCUSD", name: "Bitcoin / US Dollar (simulated)", base: 64000, decimals: 1, pip: 1, pipLabel: "point", unitFactor: 0.0022, spreadPips: 8, valuePerPointPerUnit: 1, sizeLabel: "BTC" },
];

const TF_SECONDS: Record<string, number> = { "5m": 300, "15m": 900, "1H": 3600 };

/* ------------------------------------------------------------------ */
/* Unit-space scenario description                                     */
/* ------------------------------------------------------------------ */

type UAnn =
  | { type: "zone"; from: number; to: number; top: number; bottom: number; color: AnnColor; label?: string }
  | { type: "level"; from: number; to: number; x: number; color: AnnColor; label?: string; dashed?: boolean }
  | { type: "marker"; index: number; x: number; text: string; color: AnnColor; pos: "up" | "down" }
  | { type: "segment"; a: [number, number]; b: [number, number]; color: AnnColor; label?: string; dashed?: boolean };

interface UTarget {
  id: string;
  question: string;
  conceptId: string;
  answerMode: Target["answerMode"];
  from: number;
  to: number;
  top: number;
  bottom: number;
  explanation: string;
}

interface UScenario {
  title: string;
  tf: "5m" | "15m" | "1H";
  cut: number;
  ann: UAnn[];
  targets: UTarget[];
  overlays?: ("ema20" | "ema50" | "vwap")[];
  vwapAnchor?: number;
  rsi?: boolean;
  present: string[];
  absent: string[];
  plan: { entry: number; stop: number; target: number; invalidation: number };
  concepts: string[];
  before: string;
  after: string;
  sessionStartIndex?: number; // index aligned to 13:30 UTC (5m) or 00:00 (others)
}

interface Ctx {
  b: Builder;
  r: Rng;
  bull: boolean;
  ok: boolean;
  /** pick label text for bull / bear orientation */
  L: (bullText: string, bearText: string) => string;
}

const up = "up" as const;
const dn = "down" as const;

/* ------------------------------------------------------------------ */
/* Generators — all written in bullish orientation, mirrored later     */
/* ------------------------------------------------------------------ */

const G: Record<ScenarioKind, (c: Ctx) => UScenario> = {
  anatomy({ b, L }) {
    b.walk(5, 1.2, { noise: 0.4 });
    b.bar(3.4, { hi: 0.7, lo: 0.45, vol: 1.6 });
    const a = b.i;
    b.bar(2.3, { hi: 0.3, lo: 0.8 });
    const bear = b.i;
    b.bar(2.55, { hi: 1.9, lo: 0.12 });
    const star = b.i;
    b.bar(2.35, { hi: 0.15, lo: 1.6 });
    b.walk(4, 3.1, { noise: 0.35 });
    const A = b.bars[a];
    return {
      title: "Anatomy of a candlestick",
      tf: "1H",
      cut: b.i,
      ann: [
        { type: "zone", from: a, to: a, top: Math.max(A.o, A.c), bottom: Math.min(A.o, A.c), color: "emerald", label: "Body" },
        { type: "marker", index: a, x: A.h, text: L("High (upper wick)", "Low (lower wick)"), color: "electric", pos: up },
        { type: "marker", index: a, x: A.l, text: L("Low (lower wick)", "High (upper wick)"), color: "electric", pos: dn },
        { type: "level", from: a - 1, to: a + 1, x: A.o, color: "muted", label: "Open", dashed: true },
        { type: "level", from: a - 1, to: a + 1, x: A.c, color: "amber", label: "Close", dashed: true },
        { type: "marker", index: bear, x: b.bars[bear].h, text: L("Bearish candle", "Bullish candle"), color: "bear", pos: up },
        { type: "marker", index: star, x: b.bars[star].h, text: L("Long upper wick: rejection", "Long lower wick: rejection"), color: "violet", pos: up },
      ],
      targets: [
        {
          id: "wick",
          question: L("Click the candle with the longest upper wick.", "Click the candle with the longest lower wick."),
          conceptId: "l1-candlestick-anatomy",
          answerMode: "candle",
          from: star,
          to: star,
          top: b.bars[star].h,
          bottom: b.bars[star].l,
          explanation: L(
            "This candle pushed far higher intrabar but closed near its open, leaving a long upper wick. Wicks show prices that traded but were rejected by the close.",
            "This candle pushed far lower intrabar but closed near its open, leaving a long lower wick. Wicks show prices that traded but were rejected by the close.",
          ),
        },
      ],
      present: ["Clear candle bodies and wicks"],
      absent: ["Break of structure", "Liquidity sweep"],
      plan: { entry: b.x, stop: b.x - 2, target: b.x + 4, invalidation: b.x - 1.5 },
      concepts: ["l1-candlestick-anatomy", "l1-bull-bear-candles"],
      before: "A handful of candles showing every part of a candlestick: open, close, high, low, body and wicks.",
      after: "Anatomy examples have no 'outcome': the goal is reading each candle correctly.",
    };
  },

  trend({ b, r, ok, L }) {
    b.walk(4, r.j(1), { noise: 0.4 });
    b.walk(7, r.j(6));
    const h1 = b.i;
    b.walk(5, r.j(3.2), { floor: 1.8 });
    const l1 = b.i;
    b.walk(7, r.j(9.5), { floor: 2.8 });
    const h2 = b.i;
    b.walk(5, 6.5, { floor: 5.2 });
    const l2 = b.i;
    b.walk(7, 13, { floor: 6.2 });
    const h3 = b.i;
    b.walk(5, 10, { floor: 9.2, ceil: 12.8 });
    const l3 = b.i;
    b.walk(2, 11, { floor: 9.8, ceil: 12.6 });
    const cut = b.i;
    const hl = b.minLow(l3 - 1, cut);
    const H = [h1, h2, h3].map((i) => b.maxHigh(i - 1, i + 1));
    const Lw = [l1, l2].map((i) => b.minLow(i - 1, i + 1));
    if (ok) b.walk(8, 17).walk(4, 15.2, { floor: 13.5 }).walk(5, 19);
    else b.walk(4, 12.3, { ceil: 12.8 }).walk(7, 8.6).walk(6, 6.2);
    return {
      title: L("Uptrend: higher highs and higher lows", "Downtrend: lower highs and lower lows"),
      tf: "1H",
      cut,
      ann: [
        ...H.map((p, k) => ({ type: "marker" as const, index: p.i, x: p.x, text: k === 0 ? L("H", "L") : L("HH", "LL"), color: "emerald" as AnnColor, pos: up })),
        ...Lw.map((p) => ({ type: "marker" as const, index: p.i, x: p.x, text: L("HL", "LH"), color: "electric" as AnnColor, pos: dn })),
        { type: "marker", index: hl.i, x: hl.x, text: L("HL (latest)", "LH (latest)"), color: "electric", pos: dn },
        { type: "level", from: hl.i, to: b.i, x: hl.x, color: "bear", label: "Invalidation", dashed: true },
      ],
      targets: [
        {
          id: "hl",
          question: L("Click the candle that formed the most recent higher low.", "Click the candle that formed the most recent lower high."),
          conceptId: L("l2-hh-hl", "l2-lh-ll"),
          answerMode: "candle",
          from: hl.i - 1,
          to: hl.i + 1,
          top: hl.x + 1,
          bottom: hl.x,
          explanation: L(
            "After the latest higher high, price pulled back and turned up from this swing low, which sits above the previous higher low. That makes it the protected higher low: the trend idea is invalid if price closes below it.",
            "After the latest lower low, price retraced and turned down from this swing high, which sits below the previous lower high. That makes it the protected lower high: the trend idea is invalid if price closes above it.",
          ),
        },
      ],
      present: [L("Sequence of higher highs and higher lows", "Sequence of lower highs and lower lows"), L("Pullback held above the prior higher low", "Retracement held below the prior lower high")],
      absent: [L("Bearish change of character", "Bullish change of character"), "Equal highs and lows resting just beyond price", "High-impact news imminent"],
      plan: { entry: b.bars[cut].c, stop: hl.x - 0.5, target: b.bars[cut].c + 2 * (b.bars[cut].c - hl.x + 0.5), invalidation: hl.x },
      concepts: ["l1-trends-consolidation", "l2-market-structure", L("l2-hh-hl", "l2-lh-ll")],
      before: L(
        "Price has printed three higher highs and higher lows, and has just bounced from a fresh higher low. Structure favours continuation as long as that low holds.",
        "Price has printed three lower lows and lower highs, and has just turned down from a fresh lower high. Structure favours continuation as long as that high holds.",
      ),
      after: ok
        ? L("The trend continued: price made a new higher high. The protected low held throughout.", "The trend continued: price made a new lower low. The protected high held throughout.")
        : L(
            "The trend failed: price made a lower high, then closed below the protected higher low, which is a shift in structure. Good trend trades still lose sometimes. The stop below the higher low capped the loss.",
            "The trend failed: price made a higher low, then closed above the protected lower high, which is a shift in structure. Good trend trades still lose sometimes. The stop above the lower high capped the loss.",
          ),
    };
  },

  range({ b, r, ok, L }) {
    b.x = 3;
    b.walk(5, 5.8, { ceil: 6.05 });
    b.setHigh(b.i, 6.05);
    const t1 = b.i;
    b.walk(6, 0.3, { floor: 0, ceil: 5.9 });
    b.setLow(b.i, 0);
    const s1 = b.i;
    b.walk(6, 5.85, { floor: 0.2, ceil: 6.0 });
    b.setHigh(b.i, 6.0);
    b.walk(6, 0.4, { floor: 0.05, ceil: 5.9 });
    b.setLow(b.i, 0.05);
    b.walk(5, r.j(4.2), { floor: 0.3, ceil: 5.8 });
    b.walk(4, 0.35, { floor: 0.0, ceil: 5.5 });
    b.setLow(b.i, 0.02);
    b.bar(0.9, { lo: 0.1, hi: 0.15 });
    const cut = b.i;
    if (ok) b.walk(8, 5.7, { floor: 0.5, ceil: 6.0 }).walk(4, 3.2, { floor: 0.5, ceil: 6.0 });
    else b.walk(2, 0.2, { floor: -0.2 }).bar(-1.6, { vol: 1.8, lo: 0.3 }).walk(7, -4.5);
    return {
      title: L("Range: buying near support", "Range: selling near resistance"),
      tf: "1H",
      cut,
      ann: [
        { type: "zone", from: t1, to: b.i, top: 6.05, bottom: 0, color: "electric", label: "Consolidation range" },
        { type: "level", from: t1, to: b.i, x: 6.05, color: "bear", label: L("Range high (resistance)", "Range low (support)") },
        { type: "level", from: s1, to: b.i, x: 0, color: "emerald", label: L("Range low (support)", "Range high (resistance)") },
        { type: "level", from: t1, to: b.i, x: 3.02, color: "muted", label: "Mid-range", dashed: true },
      ],
      targets: [
        {
          id: "rh",
          question: L("Mark the range high (resistance) with a horizontal level.", "Mark the range low (support) with a horizontal level."),
          conceptId: "l1-support-resistance",
          answerMode: "level",
          from: t1,
          to: cut,
          top: 6.55,
          bottom: 5.6,
          explanation: "Price has turned away from this area at least twice. The edge is a zone, not a single exact price.",
        },
        {
          id: "rl",
          question: L("Mark the range low (support) with a horizontal level.", "Mark the range high (resistance) with a horizontal level."),
          conceptId: "l1-trends-consolidation",
          answerMode: "level",
          from: s1,
          to: cut,
          top: 0.45,
          bottom: -0.5,
          explanation: "Three separate tests have held this area. Range traders look to buy near the low and sell near the high, with stops just beyond.",
        },
      ],
      present: ["Price is inside a well-defined range", L("Price is at the range low", "Price is at the range high"), "Multiple prior tests held"],
      absent: [L("Bullish break of structure", "Bearish break of structure"), "Strong trend on this timeframe"],
      plan: { entry: b.bars[cut].c, stop: -0.8, target: 5.6, invalidation: 0 },
      concepts: ["l1-trends-consolidation", "l1-support-resistance", "l2-supply-demand"],
      before: L("Price is oscillating between clear boundaries and is back at the range low after three tests.", "Price is oscillating between clear boundaries and is back at the range high after three tests."),
      after: ok
        ? "The range held. Price rotated back to the opposite boundary, the classic range-trading outcome."
        : L("The range broke. A decisive close below support ended the range-trading idea. Every additional test of a level can absorb the orders defending it, so ranges eventually break.", "The range broke. A decisive close above resistance ended the range-trading idea. Every additional test of a level can absorb the orders defending it, so ranges eventually break."),
    };
  },

  "sr-level"({ b, r, ok, L }) {
    b.x = 9;
    b.walk(8, 0.5, { floor: 0.1 });
    b.barHL(0.95, 1.1, 0.0);
    const t1 = b.i;
    b.walk(6, r.j(5), { floor: 0.6 });
    b.walk(6, 0.6, { floor: 0.25 });
    b.barHL(1.2, 1.35, -0.06);
    const t2 = b.i;
    b.walk(5, r.j(4.4), { floor: 0.8 });
    b.walk(6, 0.7, { floor: 0.3 });
    b.barHL(1.05, 1.25, 0.03);
    const cut = b.i;
    if (ok) b.walk(3, 3).walk(8, r.j(8.5), { floor: 2 });
    else b.bar(0.3, { lo: 0.1 }).bar(-1.3, { vol: 1.9, lo: 0.25 }).walk(4, -1.2, { ceil: -0.2 }).walk(6, -5);
    return {
      title: L("Support level under test", "Resistance level under test"),
      tf: "1H",
      cut,
      ann: [
        { type: "level", from: t1, to: b.i, x: 0, color: "emerald", label: L("Support", "Resistance") },
        { type: "marker", index: t1, x: b.bars[t1].l, text: "Test 1", color: "electric", pos: dn },
        { type: "marker", index: t2, x: b.bars[t2].l, text: "Test 2", color: "electric", pos: dn },
        { type: "marker", index: cut, x: b.bars[cut].l, text: "Test 3", color: "electric", pos: dn },
      ],
      targets: [
        {
          id: "lvl",
          question: L("Mark the support level with a horizontal line.", "Mark the resistance level with a horizontal line."),
          conceptId: "l1-support-resistance",
          answerMode: "level",
          from: t1,
          to: cut,
          top: 0.5,
          bottom: -0.5,
          explanation: L("Three separate swing lows formed at almost the same price. Treat it as a zone a few pips wide, not one exact number.", "Three separate swing highs formed at almost the same price. Treat it as a zone a few pips wide, not one exact number."),
        },
      ],
      present: [L("Price is testing a level that held twice before", "Price is testing a level that held twice before"), L("Rejection wick at the level", "Rejection wick at the level")],
      absent: [L("Higher-timeframe uptrend confirmed", "Higher-timeframe downtrend confirmed"), "Displacement away from the level", "Liquidity sweep below the level"],
      plan: { entry: b.bars[cut].c, stop: -0.9, target: b.bars[cut].c + 2 * (b.bars[cut].c + 0.9), invalidation: 0 },
      concepts: ["l1-support-resistance"],
      before: L(
        "A level has held twice and price is testing it a third time with a small rejection wick. Notice there has been no displacement away from it yet, and each bounce has been weaker.",
        "A level has held twice and price is testing it a third time with a small rejection wick. Notice there has been no displacement away from it yet, and each drop has been weaker.",
      ),
      after: ok
        ? L("Support held and price rallied. The level did its job.", "Resistance held and price dropped. The level did its job.")
        : L("Support broke. Weakening bounces into a level can show buyers being absorbed. A close through the level is the invalidation.", "Resistance broke. Weakening drops from a level can show sellers being absorbed. A close through the level is the invalidation."),
    };
  },

  bos({ b, r, ok, L }) {
    b.walk(4, 0.5, { noise: 0.35 });
    const s0 = b.i;
    b.walk(7, r.j(5));
    b.walk(5, r.j(2.5), { floor: 1.6 });
    const hlI = b.i;
    const sh = b.maxHigh(s0, b.i);
    b.walk(4, sh.x - 0.7, { ceil: sh.x - 0.2, floor: 1.9 });
    b.bar(sh.x + 1.1, { vol: 2.3, hi: 0.2, lo: 0.1 });
    const brk = b.i;
    b.bar(sh.x + 1.8, { vol: 1.5 });
    b.walk(3, sh.x + 0.8, { floor: sh.x + 0.25 });
    const cut = b.i;
    const hl = b.minLow(hlI - 1, hlI + 1);
    if (ok) b.walk(8, sh.x + r.j(6), { floor: sh.x });
    else b.walk(3, sh.x - 0.6).walk(6, hl.x - 1.2).walk(4, hl.x - 2.5);
    return {
      title: L("Bullish break of structure", "Bearish break of structure"),
      tf: "1H",
      cut,
      ann: [
        { type: "level", from: sh.i, to: brk, x: sh.x, color: "electric", label: "BOS" },
        { type: "marker", index: sh.i, x: sh.x, text: L("Swing high", "Swing low"), color: "muted", pos: up },
        { type: "marker", index: hl.i, x: hl.x, text: L("HL", "LH"), color: "emerald", pos: dn },
        { type: "marker", index: brk, x: b.bars[brk].h, text: "Displacement close", color: "violet", pos: up },
      ],
      targets: [
        {
          id: "bos",
          question: L("Click the candle that confirmed the break of structure (first close above the swing high).", "Click the candle that confirmed the break of structure (first close below the swing low)."),
          conceptId: "l2-bos",
          answerMode: "candle",
          from: brk,
          to: brk,
          top: b.bars[brk].h,
          bottom: b.bars[brk].l,
          explanation: L(
            "This candle closed decisively above the prior swing high, with a large body and high volume. A wick through the high alone is weaker evidence than a body close.",
            "This candle closed decisively below the prior swing low, with a large body and high volume. A wick through the low alone is weaker evidence than a body close.",
          ),
        },
      ],
      present: [L("Body close above the prior swing high", "Body close below the prior swing low"), "Displacement candle with high volume", L("Higher low formed before the break", "Lower high formed before the break")],
      absent: ["Price at a major higher-timeframe level against the trade", L("Equal highs directly overhead", "Equal lows directly below")],
      plan: { entry: b.bars[cut].c, stop: hl.x - 0.4, target: b.bars[cut].c + 2 * (b.bars[cut].c - hl.x + 0.4), invalidation: hl.x },
      concepts: ["l2-bos", "l2-market-structure", "l3-displacement"],
      before: L("A strong displacement candle closed above the swing high, and price is now retracing towards the broken level.", "A strong displacement candle closed below the swing low, and price is now retracing towards the broken level."),
      after: ok
        ? "The break was genuine: the broken level held on the retrace and price continued in the direction of the break."
        : L(
            "A failed break. Price fell back below the broken high and then the higher low, trapping breakout buyers. A single BOS is evidence, not a guarantee.",
            "A failed break. Price rose back above the broken low and then the lower high, trapping breakout sellers. A single BOS is evidence, not a guarantee.",
          ),
    };
  },

  choch({ b, r, ok, L }) {
    b.x = 14;
    b.walk(6, r.j(8.5));
    b.walk(4, 11, { ceil: 12.5 });
    b.walk(6, 5);
    const lhStart = b.i;
    b.walk(4, r.j(8), { ceil: 9.5 });
    const lhEnd = b.i;
    b.walk(6, 2, { ceil: 7.6 });
    const lh = b.maxHigh(lhStart, lhEnd + 2);
    const ll = b.minLow(b.i - 2, b.i);
    b.walk(4, lh.x - 0.8, { ceil: lh.x - 0.25 });
    b.bar(lh.x + 0.9, { vol: 2.4, hi: 0.2 });
    const ch = b.i;
    b.walk(3, lh.x + 0.1, { floor: lh.x - 0.6 });
    const cut = b.i;
    if (ok) b.walk(9, lh.x + r.j(6), { floor: lh.x - 0.6 });
    else b.walk(3, lh.x - 1.2).walk(6, ll.x - 1.5);
    return {
      title: L("Bullish change of character", "Bearish change of character"),
      tf: "1H",
      cut,
      ann: [
        { type: "marker", index: lh.i, x: lh.x, text: L("Last lower high", "Last higher low"), color: "amber", pos: up },
        { type: "marker", index: ll.i, x: ll.x, text: L("Lowest low", "Highest high"), color: "muted", pos: dn },
        { type: "level", from: lh.i, to: ch, x: lh.x, color: "violet", label: "CHoCH" },
      ],
      targets: [
        {
          id: "choch",
          question: L("Click the candle that produced the change of character (first close above the last lower high).", "Click the candle that produced the change of character (first close below the last higher low)."),
          conceptId: "l2-choch",
          answerMode: "candle",
          from: ch,
          to: ch,
          top: b.bars[ch].h,
          bottom: b.bars[ch].l,
          explanation: L(
            "During the downtrend each lower high was respected. This is the first candle to close above the most recent lower high: the first sign that sellers have lost control. It is an early warning, not confirmation of a new uptrend.",
            "During the uptrend each higher low was respected. This is the first candle to close below the most recent higher low: the first sign that buyers have lost control. It is an early warning, not confirmation of a new downtrend.",
          ),
        },
      ],
      present: [L("Close above the last lower high", "Close below the last higher low"), "Strong displacement on the break"],
      absent: [L("Higher-timeframe bullish trend", "Higher-timeframe bearish trend"), "Liquidity sweep before the reversal", L("Price in a discount of a larger bullish range", "Price in a premium of a larger bearish range")],
      plan: { entry: b.bars[cut].c, stop: ll.x - 0.4, target: b.bars[cut].c + 1.6 * (b.bars[cut].c - ll.x + 0.4), invalidation: ll.x },
      concepts: ["l2-choch", "l2-mss", "l2-market-structure"],
      before: L(
        "After a clean downtrend, price closed above the last lower high for the first time. Notice the move is still young, and the higher timeframe is bearish.",
        "After a clean uptrend, price closed below the last higher low for the first time. Notice the move is still young, and the higher timeframe is bullish.",
      ),
      after: ok
        ? "The CHoCH marked a genuine reversal: price went on to build a new trend in the opposite direction."
        : "The CHoCH failed. The prior trend resumed and made a new extreme. A first break against the trend is often only a pullback, especially when the higher timeframe disagrees.",
    };
  },

  "liquidity-sweep"({ b, r, ok, L }) {
    b.x = 4;
    b.walk(5, r.j(7), { floor: 1 });
    const rangeHigh = b.maxHigh(0, b.i);
    b.walk(6, 0.4, { floor: 0.05 });
    b.setLow(b.i, 0);
    const e1 = b.i;
    b.walk(5, r.j(4.5), { floor: 0.4, ceil: rangeHigh.x - 0.3 });
    b.walk(6, 0.45, { floor: 0.1 });
    b.setLow(b.i, 0.06);
    b.walk(4, r.j(3.4), { floor: 0.45 });
    b.walk(4, 0.7, { floor: 0.3 });
    b.barHL(1.0, 1.15, -1.25, 1.9);
    const sw = b.i;
    b.bar(3.3, { vol: 2.3, lo: 0.08 });
    const cut = b.i;
    if (ok) b.walk(3, 2.5, { floor: 1.4 }).walk(8, rangeHigh.x + r.j(1.5));
    else b.walk(2, 1.8).walk(5, -1.6).walk(6, -5);
    return {
      title: L("Sell-side liquidity sweep", "Buy-side liquidity sweep"),
      tf: "15m",
      cut,
      ann: [
        { type: "level", from: e1, to: sw, x: 0.03, color: "amber", label: L("Equal lows: sell-side liquidity", "Equal highs: buy-side liquidity") },
        { type: "marker", index: sw, x: -1.25, text: "Sweep", color: "bear", pos: dn },
        { type: "level", from: rangeHigh.i, to: b.i, x: rangeHigh.x, color: "electric", label: L("Buy-side liquidity (draw)", "Sell-side liquidity (draw)"), dashed: true },
        { type: "marker", index: sw + 1, x: b.bars[sw + 1].h, text: "Displacement", color: "violet", pos: up },
      ],
      targets: [
        {
          id: "ssl",
          question: L("Mark where sell-side liquidity was resting before the sweep (horizontal level).", "Mark where buy-side liquidity was resting before the sweep (horizontal level)."),
          conceptId: L("l3-ssl", "l3-bsl"),
          answerMode: "level",
          from: e1,
          to: sw,
          top: 0.55,
          bottom: -0.5,
          explanation: L(
            "Two lows formed at nearly the same price. Stops from long positions and sell-stop entries tend to cluster just below obvious equal lows: that is the sell-side liquidity.",
            "Two highs formed at nearly the same price. Stops from short positions and buy-stop entries tend to cluster just above obvious equal highs: that is the buy-side liquidity.",
          ),
        },
        {
          id: "sweep",
          question: "Click the candle that swept the liquidity.",
          conceptId: "l3-liquidity-sweeps",
          answerMode: "candle",
          from: sw,
          to: sw,
          top: b.bars[sw].h,
          bottom: b.bars[sw].l,
          explanation: L(
            "This candle traded below the equal lows, then closed back above them. Running the level and closing back inside the range is what separates a sweep from a breakdown.",
            "This candle traded above the equal highs, then closed back below them. Running the level and closing back inside the range is what separates a sweep from a breakout.",
          ),
        },
      ],
      present: [L("Equal lows swept", "Equal highs swept"), "Close back inside the range", "Displacement after the sweep", L("Opposing liquidity above at the range high", "Opposing liquidity below at the range low")],
      absent: [L("Bearish higher-timeframe trend", "Bullish higher-timeframe trend"), "High-impact news imminent"],
      plan: { entry: b.bars[cut].c, stop: -1.6, target: rangeHigh.x, invalidation: -1.25 },
      concepts: ["l3-liquidity-sweeps", "l3-ssl", "l3-bsl", "l3-equal-highs-lows", "l3-displacement"],
      before: L(
        "Equal lows were swept by a single candle that closed back above them, followed by a strong bullish displacement candle. Buy-side liquidity sits above at the range high.",
        "Equal highs were swept by a single candle that closed back below them, followed by a strong bearish displacement candle. Sell-side liquidity sits below at the range low.",
      ),
      after: ok
        ? L("Price reversed from the sweep and travelled to the buy-side liquidity at the range high: the textbook outcome.", "Price reversed from the sweep and travelled to the sell-side liquidity at the range low: the textbook outcome.")
        : L(
            "The 'sweep' was the start of a breakdown. Price returned below the sweep low and kept falling. A sweep is only a hypothesis until structure confirms it, and trending markets often run stops and keep going.",
            "The 'sweep' was the start of a breakout. Price returned above the sweep high and kept rising. A sweep is only a hypothesis until structure confirms it, and trending markets often run stops and keep going.",
          ),
    };
  },

  "equal-levels"({ b, r, ok, L }) {
    b.walk(7, 5.9, { ceil: 6.08 });
    b.setHigh(b.i, 6.05);
    const e1 = b.i;
    b.walk(5, r.j(2.6), { ceil: 5.6 });
    b.walk(5, 5.85, { ceil: 6.06 });
    b.setHigh(b.i, 6.08);
    const e2 = b.i;
    b.walk(5, r.j(3), { ceil: 5.7, floor: 1.6 });
    b.walk(4, 4.7, { ceil: 5.8 });
    const cut = b.i;
    const sl = b.minLow(e1, cut);
    if (ok) b.walk(3, 7.6).walk(6, 9.5, { floor: 6.2 });
    else b.walk(3, 5.5, { ceil: 5.95 }).walk(6, sl.x - 0.8).walk(5, sl.x - 3);
    return {
      title: L("Equal highs: buy-side liquidity above", "Equal lows: sell-side liquidity below"),
      tf: "15m",
      cut,
      ann: [
        { type: "level", from: e1, to: cut, x: 6.06, color: "amber", label: L("Equal highs (BSL)", "Equal lows (SSL)") },
        { type: "marker", index: e1, x: b.bars[e1].h, text: L("EQH", "EQL"), color: "amber", pos: up },
        { type: "marker", index: e2, x: b.bars[e2].h, text: L("EQH", "EQL"), color: "amber", pos: up },
        { type: "level", from: sl.i, to: cut, x: sl.x, color: "muted", label: L("Sell-side liquidity", "Buy-side liquidity"), dashed: true },
      ],
      targets: [
        {
          id: "bsl",
          question: L("Mark the buy-side liquidity (horizontal level).", "Mark the sell-side liquidity (horizontal level)."),
          conceptId: L("l3-bsl", "l3-ssl"),
          answerMode: "level",
          from: e1,
          to: cut,
          top: 6.55,
          bottom: 5.65,
          explanation: L(
            "The two highs at almost the same price are 'equal highs'. Buy stops from shorts, and breakout buy orders, are likely resting just above them.",
            "The two lows at almost the same price are 'equal lows'. Sell stops from longs, and breakout sell orders, are likely resting just below them.",
          ),
        },
      ],
      present: [L("Equal highs above current price", "Equal lows below current price"), "Price is rotating back towards the level"],
      absent: ["Liquidity sweep already occurred", "Displacement away from the level", "Change of character"],
      plan: { entry: b.bars[cut].c, stop: sl.x - 0.4, target: 7.4, invalidation: sl.x },
      concepts: ["l3-equal-highs-lows", "l3-bsl", "l3-ssl"],
      before: L("Two clean equal highs sit above price, an obvious pool of buy-side liquidity. Price is heading back up towards them.", "Two clean equal lows sit below price, an obvious pool of sell-side liquidity. Price is heading back down towards them."),
      after: ok
        ? L("Price ran through the equal highs, taking the buy-side liquidity.", "Price ran through the equal lows, taking the sell-side liquidity.")
        : L("Price never reached the equal highs. It rolled over and took the sell-side liquidity below instead. Liquidity is a possible draw, not a guaranteed magnet.", "Price never reached the equal lows. It turned up and took the buy-side liquidity above instead. Liquidity is a possible draw, not a guaranteed magnet."),
    };
  },

  fvg({ b, r, ok, L }) {
    b.x = 2;
    b.walk(6, 0.6, { noise: 0.4 });
    b.walk(4, 1.2, { floor: 0.2 });
    b.bar(1.55, { hi: 0.12, lo: 0.2 });
    const c1 = b.i;
    b.bar(3.7, { hi: 0.12, lo: 0.06, vol: 2.6 });
    b.bar(4.2, { hi: 0.3, lo: 0.25, vol: 1.6 });
    const c3 = b.i;
    const bottom = b.bars[c1].h;
    const top = b.bars[c3].l;
    b.walk(4, r.j(6), { floor: top + 0.3 });
    const swingHi = b.maxHigh(c3, b.i);
    b.walk(5, top - 0.35, { floor: top - 0.45 });
    const cut = b.i;
    if (ok) b.walk(2, top + 0.4, { floor: bottom + 0.15 }).walk(8, swingHi.x + r.j(2.4), { floor: top - 0.2 });
    else b.bar(bottom - 0.7, { vol: 1.8 }).walk(6, -1.5).walk(4, -3);
    return {
      title: L("Bullish fair value gap", "Bearish fair value gap"),
      tf: "15m",
      cut,
      ann: [
        { type: "zone", from: c1, to: b.i, top, bottom, color: "violet", label: L("Bullish FVG", "Bearish FVG") },
        { type: "level", from: c1, to: b.i, x: (top + bottom) / 2, color: "muted", label: "CE (50%)", dashed: true },
        { type: "marker", index: c1 + 1, x: b.bars[c1 + 1].h, text: "Displacement", color: "violet", pos: up },
      ],
      targets: [
        {
          id: "fvg",
          question: L("Draw a rectangle over the bullish fair value gap.", "Draw a rectangle over the bearish fair value gap."),
          conceptId: "l3-fvg",
          answerMode: "zone",
          from: c1,
          to: c3 + 2,
          top,
          bottom,
          explanation: L(
            "Candle 1's high is below candle 3's low, so the middle candle moved so fast that this price range was only traded in one direction. That gap between candle 1's high and candle 3's low is the FVG.",
            "Candle 1's low is above candle 3's high, so the middle candle moved so fast that this price range was only traded in one direction. That gap between candle 1's low and candle 3's high is the FVG.",
          ),
        },
      ],
      present: ["Displacement left a three-candle gap", L("Price has retraced into the bullish FVG", "Price has retraced into the bearish FVG"), "Displacement broke the local range"],
      absent: [L("Prior sell-side liquidity sweep", "Prior buy-side liquidity sweep"), L("Higher-timeframe bearish draw", "Higher-timeframe bullish draw"), "Price closed through the gap"],
      plan: { entry: b.bars[cut].c, stop: bottom - 0.5, target: swingHi.x + 1.2, invalidation: bottom },
      concepts: ["l3-fvg", "l3-displacement", "l3-imbalance"],
      before: L("Strong displacement left a clean bullish FVG, and price has now retraced into it.", "Strong displacement left a clean bearish FVG, and price has now retraced into it."),
      after: ok
        ? "Price respected the gap and continued in the direction of the displacement."
        : L("Price closed straight through the FVG and kept going. FVGs fail often, especially when there was no liquidity sweep beforehand or the higher timeframe disagrees.", "Price closed straight through the FVG and kept going. FVGs fail often, especially when there was no liquidity sweep beforehand or the higher timeframe disagrees."),
    };
  },

  ifvg({ b, r, ok, L }) {
    b.x = 8;
    b.walk(5, 6.6, { floor: 5.9 });
    b.bar(6.1, { lo: 0.12, hi: 0.15 });
    const c1 = b.i;
    b.bar(3.7, { vol: 2.3, hi: 0.08, lo: 0.1 });
    b.bar(3.3, { hi: 0.15, lo: 0.2 });
    const c3 = b.i;
    const top = b.bars[c1].l;
    const bottom = b.bars[c3].h;
    b.walk(4, r.j(2.2), { ceil: bottom - 0.2 });
    b.walk(4, bottom + 0.3, { ceil: top - 0.2 });
    b.bar(top + 0.9, { vol: 2.2, lo: 0.1 });
    const inv = b.i;
    b.walk(2, top + 1.6);
    b.walk(3, top - 0.25, { floor: top - 0.45 });
    const cut = b.i;
    if (ok) b.walk(9, top + r.j(4.5), { floor: top - 0.4 });
    else b.walk(2, bottom - 0.6).walk(6, 1);
    return {
      title: L("Inverse FVG (bearish gap flipped to support)", "Inverse FVG (bullish gap flipped to resistance)"),
      tf: "15m",
      cut,
      ann: [
        { type: "zone", from: c1, to: b.i, top, bottom, color: "violet", label: L("Bearish FVG → inverse FVG", "Bullish FVG → inverse FVG") },
        { type: "marker", index: inv, x: b.bars[inv].h, text: "Close through gap", color: "electric", pos: up },
      ],
      targets: [
        {
          id: "ifvg",
          question: "Draw a rectangle over the fair value gap that has been inverted.",
          conceptId: "l3-ifvg",
          answerMode: "zone",
          from: c1,
          to: c3 + 2,
          top,
          bottom,
          explanation: L(
            "This gap was originally bearish (candle 1's low above candle 3's high). Price later closed above it, so it is watched as potential support from above: an inverse FVG.",
            "This gap was originally bullish (candle 1's high below candle 3's low). Price later closed below it, so it is watched as potential resistance from below: an inverse FVG.",
          ),
        },
      ],
      present: [L("Body close above a bearish FVG", "Body close below a bullish FVG"), "Retest of the inverted gap"],
      absent: ["Higher-timeframe draw confirmed", "Liquidity sweep before the inversion"],
      plan: { entry: b.bars[cut].c, stop: bottom - 0.4, target: top + 3.5, invalidation: bottom },
      concepts: ["l3-ifvg", "l3-fvg"],
      before: L("A bearish FVG was closed through by a strong candle. Price is now back inside the gap from above.", "A bullish FVG was closed through by a strong candle. Price is now back inside the gap from below."),
      after: ok ? "The inverted gap acted as a floor or ceiling from the other side, and price continued." : "The inversion failed: price fell back through the gap. Inverse FVGs are a younger, less-tested idea, so treat them as one input among several.",
    };
  },

  "order-block"({ b, r, ok, L }) {
    b.x = 4;
    b.walk(6, 1.6, { ceil: 4.6 });
    b.walk(3, 2.4, { ceil: 3.2 });
    const priorHigh = b.maxHigh(0, b.i);
    b.bar(1.25, { hi: 0.12, lo: 0.22 });
    const ob = b.i;
    const O = { ...b.bars[ob] };
    b.bar(Math.max(3.9, priorHigh.x - 0.5), { vol: 2.4, lo: 0.06 });
    b.bar(priorHigh.x + 1.1, { vol: 1.9 });
    const brk = b.i;
    b.walk(3, priorHigh.x + 1.9);
    const sh = b.maxHigh(brk, b.i);
    b.walk(5, O.h - 0.12, { floor: O.h - 0.3 });
    const cut = b.i;
    if (ok) b.walk(9, sh.x + r.j(2), { floor: O.l + 0.1 });
    else b.bar(O.l - 0.6, { vol: 1.8 }).walk(6, -2.2);
    return {
      title: L("Bullish order block retest", "Bearish order block retest"),
      tf: "15m",
      cut,
      ann: [
        { type: "zone", from: ob, to: b.i, top: O.h, bottom: O.l, color: "emerald", label: L("Bullish OB", "Bearish OB") },
        { type: "level", from: ob, to: b.i, x: (O.h + O.l) / 2, color: "muted", label: "Mean threshold", dashed: true },
        { type: "level", from: priorHigh.i, to: brk, x: priorHigh.x, color: "electric", label: "BOS" },
      ],
      targets: [
        {
          id: "ob",
          question: L("Click the bullish order block candle.", "Click the bearish order block candle."),
          conceptId: "l3-order-blocks",
          answerMode: "candle",
          from: ob,
          to: ob,
          top: O.h,
          bottom: O.l,
          explanation: L(
            "This is the last down-close candle before the displacement that broke the prior high. Many traders treat its range as the area where buyers stepped in, and watch for a reaction on the return.",
            "This is the last up-close candle before the displacement that broke the prior low. Many traders treat its range as the area where sellers stepped in, and watch for a reaction on the return.",
          ),
        },
      ],
      present: ["Displacement away from the block", L("Break of the prior swing high", "Break of the prior swing low"), "Price has returned to the block"],
      absent: ["Liquidity sweep before the block", L("Price in discount of the higher-timeframe range", "Price in premium of the higher-timeframe range")],
      plan: { entry: b.bars[cut].c, stop: O.l - 0.45, target: sh.x + 0.8, invalidation: O.l },
      concepts: ["l3-order-blocks", "l2-bos", "l3-displacement"],
      before: L("The last bearish candle before a structure-breaking rally is being retested from above.", "The last bullish candle before a structure-breaking drop is being retested from below."),
      after: ok
        ? "The order block held and price continued in the direction of the displacement."
        : L("Price closed below the order block. Many order blocks fail, so a close beyond the block invalidates the idea.", "Price closed above the order block. Many order blocks fail, so a close beyond the block invalidates the idea."),
    };
  },

  breaker({ b, r, ok, L }) {
    b.x = 3;
    b.walk(5, 1.0, { floor: 0.7 });
    const pl = b.minLow(0, b.i);
    b.walk(5, 5.3, { floor: 1.1 });
    b.bar(5.95, { hi: 0.18, lo: 0.1 });
    const bk = b.i;
    const K = { ...b.bars[bk] };
    b.walk(6, pl.x - 0.9, { ceil: K.h - 0.1 });
    const sweep = b.minLow(bk, b.i);
    b.bar(pl.x + 0.9, { vol: 2.1 });
    b.bar(3.6, { vol: 1.9 });
    b.walk(3, K.h + 1.2);
    const brk = b.i;
    b.walk(4, K.h - 0.15, { floor: K.h - 0.35 });
    const cut = b.i;
    if (ok) b.walk(9, K.h + r.j(4), { floor: K.l });
    else b.walk(3, K.l - 1).walk(5, 1.6);
    return {
      title: L("Bullish breaker block", "Bearish breaker block"),
      tf: "15m",
      cut,
      ann: [
        { type: "zone", from: bk, to: b.i, top: K.h, bottom: K.l, color: "electric", label: L("Bullish breaker", "Bearish breaker") },
        { type: "level", from: pl.i, to: sweep.i, x: pl.x, color: "amber", label: L("SSL swept", "BSL swept"), dashed: true },
        { type: "marker", index: brk, x: b.bars[brk].h, text: "Structure broken", color: "violet", pos: up },
      ],
      targets: [
        {
          id: "breaker",
          question: L("Click the candle that forms the bullish breaker.", "Click the candle that forms the bearish breaker."),
          conceptId: "l3-breaker-blocks",
          answerMode: "candle",
          from: bk,
          to: bk,
          top: K.h,
          bottom: K.l,
          explanation: L(
            "This up-close candle at the swing high was the origin of the drop that swept sell-side liquidity. When price broke back above it, the failed bearish order block became a bullish breaker, watched for support from above.",
            "This down-close candle at the swing low was the origin of the rally that swept buy-side liquidity. When price broke back below it, the failed bullish order block became a bearish breaker, watched for resistance from below.",
          ),
        },
      ],
      present: [L("Sell-side liquidity swept first", "Buy-side liquidity swept first"), "Structure broken through the block", "Retest of the breaker"],
      absent: ["High-impact news imminent", "Higher-timeframe draw against the trade"],
      plan: { entry: b.bars[cut].c, stop: K.l - 0.45, target: K.h + 3.5, invalidation: K.l },
      concepts: ["l3-breaker-blocks", "l3-liquidity-sweeps", "l3-order-blocks"],
      before: L("Sell-side liquidity was swept, then price broke back above the up-close candle that started the drop. Price is retesting that candle from above.", "Buy-side liquidity was swept, then price broke back below the down-close candle that started the rally. Price is retesting that candle from below."),
      after: ok ? "The breaker held on the retest and price continued." : "Price closed back through the breaker, so the idea was invalidated. Treat breakers as context, not certainties.",
    };
  },

  "supply-demand"({ b, r, ok, L }) {
    b.x = 7;
    b.walk(6, 3.2, { noise: 0.4 });
    const bs = b.i + 1;
    b.chop(3, 2.5, 3.25);
    const be = b.i;
    const zt = b.maxHigh(bs, be).x;
    const zb = b.minLow(bs, be).x;
    b.bar(4.8, { vol: 2.4 });
    b.bar(6.2, { vol: 1.7 });
    b.walk(4, r.j(7.6), { floor: 5.5 });
    const sh = b.maxHigh(be, b.i);
    b.walk(6, zt - 0.1, { floor: zt - 0.3 });
    const cut = b.i;
    if (ok) b.walk(9, sh.x + r.j(1.8), { floor: zb });
    else b.walk(3, zb - 1).walk(5, -1);
    return {
      title: L("Demand zone retest (drop-base-rally)", "Supply zone retest (rally-base-drop)"),
      tf: "1H",
      cut,
      ann: [
        { type: "zone", from: bs, to: b.i, top: zt, bottom: zb, color: "emerald", label: L("Demand", "Supply") },
        { type: "marker", index: be + 1, x: b.bars[be + 1].h, text: L("Strong departure", "Strong departure"), color: "violet", pos: up },
      ],
      targets: [
        {
          id: "zone",
          question: L("Draw a rectangle over the demand zone.", "Draw a rectangle over the supply zone."),
          conceptId: "l2-supply-demand",
          answerMode: "zone",
          from: bs,
          to: be + 1,
          top: zt,
          bottom: zb,
          explanation: L(
            "Price paused in a small base, then left it aggressively. The base, from its highest to its lowest price, is the demand zone: the area where buying overwhelmed selling.",
            "Price paused in a small base, then left it aggressively. The base, from its highest to its lowest price, is the supply zone: the area where selling overwhelmed buying.",
          ),
        },
      ],
      present: ["Tight base followed by strong departure", "First return to the zone"],
      absent: [L("Bearish structure break on the way down", "Bullish structure break on the way up"), "Zone already tested several times"],
      plan: { entry: b.bars[cut].c, stop: zb - 0.4, target: sh.x, invalidation: zb },
      concepts: ["l2-supply-demand"],
      before: L("Price is returning to a fresh demand zone for the first time.", "Price is returning to a fresh supply zone for the first time."),
      after: ok ? "The fresh zone held on its first retest." : "The zone failed: a close through it signalled that the earlier orders had been absorbed.",
    };
  },

  "break-retest"({ b, r, ok, L }) {
    b.walk(6, 4.7, { ceil: 5.02 });
    b.setHigh(b.i, 5.0);
    const t1 = b.i;
    b.walk(4, r.j(2.5), { ceil: 4.6 });
    b.walk(5, 4.8, { ceil: 5.03 });
    b.setHigh(b.i, 5.02);
    b.walk(4, r.j(3), { ceil: 4.6 });
    b.walk(3, 4.4, { ceil: 4.85 });
    b.bar(6.1, { vol: 2.2, lo: 0.08 });
    const brk = b.i;
    b.walk(3, 6.8, { floor: 5.6 });
    b.walk(4, 5.25, { floor: 4.85 });
    const cut = b.i;
    if (ok) b.walk(9, r.j(9.5), { floor: 4.9 });
    else b.walk(4, 3.6).walk(5, 1.4);
    return {
      title: L("Break and retest of resistance", "Break and retest of support"),
      tf: "1H",
      cut,
      ann: [
        { type: "level", from: t1, to: b.i, x: 5.01, color: "electric", label: L("Resistance → support", "Support → resistance") },
        { type: "marker", index: brk, x: b.bars[brk].h, text: "Breakout close", color: "violet", pos: up },
        { type: "marker", index: cut, x: b.bars[cut].l, text: "Retest", color: "emerald", pos: dn },
      ],
      targets: [
        {
          id: "lvl",
          question: "Mark the level that was broken and is now being retested.",
          conceptId: "l1-support-resistance",
          answerMode: "level",
          from: t1,
          to: cut,
          top: 5.45,
          bottom: 4.6,
          explanation: L("Price capped twice here, then broke out with a strong close. The old resistance is now being tested as support.", "Price held twice here, then broke down with a strong close. The old support is now being tested as resistance."),
        },
      ],
      present: [L("Body close above resistance", "Body close below support"), "Retest of the broken level", "Strong breakout candle"],
      absent: ["Liquidity sweep before the break", "Higher-timeframe confluence"],
      plan: { entry: b.bars[cut].c, stop: 4.3, target: b.bars[cut].c + 2 * (b.bars[cut].c - 4.3), invalidation: 4.6 },
      concepts: ["l1-support-resistance", "l2-bos"],
      before: "A clean breakout closed through a twice-tested level. Price is now retesting it from the other side.",
      after: ok ? "The role reversal held and the breakout continued." : "Fake-out: price slipped back through the level and trapped breakout traders. Many breakouts fail, which is why the stop belongs beyond the level.",
    };
  },

  "fib-ote"({ b, r, ok, L }) {
    b.x = 2;
    b.walk(5, 0.2, { floor: 0 });
    b.setLow(b.i, 0);
    const a = b.i;
    b.walk(8, r.j(10, 0.1), { floor: 0.3 });
    const B = b.maxHigh(a, b.i + 0);
    const R = B.x;
    const lv = (f: number) => R - f * R;
    b.walk(7, lv(0.7), { ceil: R - 0.3, floor: lv(0.79) + 0.05 });
    const cut = b.i;
    if (ok) b.walk(9, R + r.j(3), { floor: lv(0.79) });
    else b.walk(4, 0.5).walk(5, -2.6);
    return {
      title: L("Optimal trade entry in a bullish retracement", "Optimal trade entry in a bearish retracement"),
      tf: "1H",
      cut,
      ann: [
        { type: "segment", a: [a, 0], b: [B.i, R], color: "muted", label: "Impulse", dashed: true },
        { type: "level", from: a, to: b.i, x: lv(0.5), color: "muted", label: "0.5 (equilibrium)", dashed: true },
        { type: "level", from: a, to: b.i, x: lv(0.618), color: "electric", label: "0.618" },
        { type: "level", from: a, to: b.i, x: lv(0.705), color: "violet", label: "0.705" },
        { type: "level", from: a, to: b.i, x: lv(0.79), color: "electric", label: "0.79" },
        { type: "zone", from: B.i, to: b.i, top: lv(0.618), bottom: lv(0.79), color: "violet", label: "OTE" },
      ],
      targets: [
        {
          id: "ote",
          question: "Draw a rectangle over the OTE zone (62–79% retracement of the impulse).",
          conceptId: "l3-ote",
          answerMode: "zone",
          from: B.i,
          to: cut,
          top: lv(0.618),
          bottom: lv(0.79),
          explanation: "Measure from the swing low to the swing high of the impulse. The 62%–79% retracement band (with 70.5% often highlighted) is the 'optimal trade entry' zone in ICT terminology.",
        },
      ],
      present: ["Clear impulse leg", L("Price retraced into the 62–79% band (discount)", "Price retraced into the 62–79% band (premium)")],
      absent: ["Break of the impulse origin", "Liquidity sweep inside the zone", "Higher-timeframe confluence"],
      plan: { entry: b.bars[cut].c, stop: -0.5, target: R + 1, invalidation: 0 },
      concepts: ["l3-ote", "l2-fibonacci", "l3-premium-discount"],
      before: "An impulse leg has retraced deep, into the 62%–79% OTE band.",
      after: ok ? "The retracement ended inside the OTE zone and price exceeded the impulse high." : "The retracement kept going through 100%, breaking the impulse origin. Fibonacci levels are reference points, not support.",
    };
  },

  "ma-pullback"({ b, r, ok, L }) {
    b.walk(20, 4, { noise: 0.45 });
    b.walk(6, 3, { noise: 0.4 });
    b.walk(15, 8, { noise: 0.45 });
    b.walk(5, 6.6, { noise: 0.4 });
    b.walk(14, r.j(11), { noise: 0.45 });
    // pull back until we tag the 20 EMA (computed in unit space; EMA is affine-invariant)
    for (let k = 0; k < 9; k++) {
      const e = ema(b.bars.map((x) => x.c), 20);
      const e20 = e[e.length - 1] as number;
      if (b.x <= e20 + 0.15) break;
      b.bar(Math.max(e20 - 0.05, b.x - r.range(0.35, 0.7)), { hi: 0.12, lo: 0.2 });
    }
    const cut = b.i;
    const e50 = ema(b.bars.map((x) => x.c), 50);
    const e50v = e50[e50.length - 1] as number;
    if (ok) b.walk(10, b.x + r.j(6), { noise: 0.45 });
    else b.walk(4, e50v - 0.9).walk(7, e50v - 4);
    return {
      title: L("Pullback to the 20 EMA in an uptrend", "Pullback to the 20 EMA in a downtrend"),
      tf: "1H",
      cut,
      ann: [],
      targets: [],
      overlays: ["ema20", "ema50"],
      present: [L("20 EMA above 50 EMA", "20 EMA below 50 EMA"), "Price pulled back to the 20 EMA", L("Higher highs and higher lows", "Lower highs and lower lows")],
      absent: [L("Price closed below the 50 EMA", "Price closed above the 50 EMA"), "Bearish divergence on RSI"],
      plan: { entry: b.bars[cut].c, stop: e50v - 0.5, target: b.bars[cut].c + 2 * (b.bars[cut].c - e50v + 0.5), invalidation: e50v },
      concepts: ["l2-moving-averages", "l1-trends-consolidation"],
      before: L("A steady uptrend with the 20 EMA above the 50 EMA has pulled back to the 20 EMA.", "A steady downtrend with the 20 EMA below the 50 EMA has rallied back to the 20 EMA."),
      after: ok ? "The moving average acted as dynamic support or resistance and the trend resumed." : "The pullback became a reversal: price closed through the 50 EMA. Moving averages lag, so they confirm trends late and fail at turning points.",
    };
  },

  rsi({ b, r, ok, L }) {
    b.x = 14;
    b.walk(14, 9.5, { noise: 0.35 });
    b.walk(4, 3.0, { noise: 0.15 });
    const ll1 = b.minLow(b.i - 2, b.i);
    b.walk(6, r.j(6.6), { noise: 0.3 });
    b.walk(11, ll1.x - 0.4, { noise: 0.12, wick: 0.15 });
    b.setLow(b.i, ll1.x - 0.55);
    const ll2 = b.minLow(b.i - 1, b.i);
    b.bar(ll1.x + 0.1, { lo: 0.05 });
    const cut = b.i;
    if (ok) b.walk(10, r.j(8.5), { noise: 0.4 });
    else b.walk(4, ll2.x - 0.9).walk(6, ll2.x - 3.5);
    return {
      title: L("Bullish RSI divergence", "Bearish RSI divergence"),
      tf: "1H",
      cut,
      ann: [
        { type: "segment", a: [ll1.i, ll1.x], b: [ll2.i, ll2.x], color: "amber", label: L("Lower low in price", "Higher high in price") },
        { type: "marker", index: ll2.i, x: ll2.x, text: L("RSI higher low", "RSI lower high"), color: "violet", pos: dn },
      ],
      targets: [],
      rsi: true,
      present: [L("Price lower low with RSI higher low", "Price higher high with RSI lower high"), L("RSI was oversold on the first low", "RSI was overbought on the first high")],
      absent: [L("Bullish break of structure", "Bearish break of structure"), "Liquidity sweep and displacement"],
      plan: { entry: b.bars[cut].c, stop: ll2.x - 0.5, target: b.bars[cut].c + 2 * (b.bars[cut].c - ll2.x + 0.5), invalidation: ll2.x },
      concepts: ["l2-rsi"],
      before: L("Price made a lower low on slowing momentum. RSI printed a higher low, which is bullish divergence.", "Price made a higher high on slowing momentum. RSI printed a lower high, which is bearish divergence."),
      after: ok ? "Momentum divergence preceded a reversal." : "Divergence failed: price kept trending and momentum simply reset. Divergence can persist through several swings, so it is a warning, not an entry signal on its own.",
    };
  },

  vwap({ b, r, ok, L }) {
    b.x = 4;
    b.walk(10, 5.5, { noise: 0.3 });
    const s = b.i + 1;
    b.walk(8, r.j(2.4), { noise: 0.35 });
    b.chop(5, 2.1, 3.2);
    const vw = () => {
      const v = vwap(b.bars.map((x, k) => ({ time: k, open: x.o, high: x.h, low: x.l, close: x.c, volume: x.v })), s);
      return v[v.length - 1] as number;
    };
    b.bar(vw() + 1.2, { vol: 2.6, lo: 0.1 });
    const rec = b.i;
    b.walk(3, vw() + 2);
    b.walk(4, vw() + 0.15, { floor: vw() - 0.1 });
    const cut = b.i;
    const vwCut = vw();
    if (ok) b.walk(10, b.x + r.j(5));
    else b.walk(3, vw() - 1.1).walk(6, 0.4);
    return {
      title: L("VWAP reclaim and retest", "VWAP rejection and retest"),
      tf: "5m",
      cut,
      ann: [
        { type: "marker", index: s, x: b.bars[s].h, text: "Session open (VWAP anchor)", color: "muted", pos: up },
        { type: "marker", index: rec, x: b.bars[rec].h, text: L("Reclaim", "Loss of VWAP"), color: "violet", pos: up },
      ],
      targets: [],
      overlays: ["vwap"],
      vwapAnchor: s,
      sessionStartIndex: s,
      present: [L("Strong close back above VWAP", "Strong close back below VWAP"), "Retest of VWAP holding"],
      absent: ["Major news within minutes", L("Price far above VWAP (extended)", "Price far below VWAP (extended)")],
      plan: { entry: b.bars[cut].c, stop: Math.min(vwCut, b.bars[cut].l) - 0.6, target: b.bars[cut].c + 2 * (b.bars[cut].c - Math.min(vwCut, b.bars[cut].l) + 0.6), invalidation: Math.min(vwCut, b.bars[cut].l) },
      concepts: ["l2-vwap"],
      before: L("After an early sell-off, price reclaimed session VWAP with a high-volume candle and is retesting it.", "After an early rally, price lost session VWAP with a high-volume candle and is retesting it."),
      after: ok ? "VWAP held on the retest and price trended away from it." : "VWAP failed and price chopped back through it. VWAP is a reference for fair value, not a barrier, and it loses meaning in choppy sessions.",
    };
  },

  "power-of-three"({ b, r, ok, L }) {
    b.walk(8, 0.4, { noise: 0.3 });
    const o = b.i + 1;
    b.chop(8, -0.6, 0.75);
    const accEnd = b.i;
    b.walk(4, -r.j(2.6), { noise: 0.25 });
    const man = b.minLow(accEnd, b.i);
    b.bar(-0.9, { vol: 2.2, lo: 0.1 });
    b.bar(0.7, { vol: 2.0 });
    const cut = b.i;
    if (ok) b.walk(12, r.j(7.5), { floor: -0.5 });
    else b.walk(3, -0.6).walk(8, -4.6);
    const end = b.i;
    return {
      title: L("Power of Three: bullish session", "Power of Three: bearish session"),
      tf: "15m",
      cut,
      ann: [
        { type: "level", from: o, to: end, x: b.bars[o].o, color: "muted", label: "Session open", dashed: true },
        { type: "zone", from: o, to: accEnd, top: 0.85, bottom: -0.7, color: "electric", label: "Accumulation" },
        { type: "marker", index: man.i, x: man.x, text: L("Manipulation (Judas swing)", "Manipulation (Judas swing)"), color: "bear", pos: dn },
        { type: "marker", index: Math.min(end, cut + 6), x: b.bars[Math.min(end, cut + 6)].h, text: ok ? "Distribution" : "Continuation lower", color: "emerald", pos: up },
      ],
      targets: [
        {
          id: "judas",
          question: L("Click the low of the manipulation leg (the Judas swing).", "Click the high of the manipulation leg (the Judas swing)."),
          conceptId: "l3-power-of-three",
          answerMode: "candle",
          from: man.i - 1,
          to: man.i + 1,
          top: man.x + 1,
          bottom: man.x,
          explanation: L(
            "After the quiet accumulation, price was driven below the open and the range lows (taking sell-side liquidity), then reversed. That false move is the 'manipulation' or Judas swing in Power of Three.",
            "After the quiet accumulation, price was driven above the open and the range highs (taking buy-side liquidity), then reversed. That false move is the 'manipulation' or Judas swing in Power of Three.",
          ),
        },
      ],
      present: ["Accumulation range after the open", L("Run below the open and the range lows", "Run above the open and the range highs"), L("Close back above the session open", "Close back below the session open")],
      absent: ["High-impact news later in the session confirmed as irrelevant", "Higher-timeframe confluence"],
      plan: { entry: b.bars[cut].c, stop: man.x - 0.4, target: b.bars[cut].c + 2.5 * (b.bars[cut].c - man.x + 0.4), invalidation: man.x },
      concepts: ["l3-power-of-three", "l3-amd", "l3-kill-zones"],
      before: L("Quiet accumulation, a fake-out below the session open, then a reversal back above it.", "Quiet accumulation, a fake-out above the session open, then a reversal back below it."),
      after: ok ? "The session distributed in the opposite direction to the Judas swing, as in the textbook model." : "The 'manipulation' was the real move: price came back through and trended. Power of Three is easy to label in hindsight and much harder in real time.",
    };
  },

  "premium-discount"({ b, r, ok, L }) {
    b.x = 0.6;
    b.walk(4, 0.05, { floor: 0 });
    b.setLow(b.i, 0);
    const a = b.i;
    b.walk(10, r.j(10, 0.08), { floor: 0.3 });
    const H = b.maxHigh(a, b.i);
    const eq = H.x / 2;
    b.walk(7, eq * 0.55, { floor: eq * 0.35, ceil: H.x - 0.4 });
    const cut = b.i;
    if (ok) b.walk(10, H.x + r.j(1.5), { floor: eq * 0.3 });
    else b.walk(4, 0.4).walk(6, -3);
    return {
      title: L("Buying in discount of a dealing range", "Selling in premium of a dealing range"),
      tf: "1H",
      cut,
      ann: [
        { type: "zone", from: H.i, to: b.i, top: H.x, bottom: eq, color: "bear", label: L("Premium", "Discount") },
        { type: "zone", from: H.i, to: b.i, top: eq, bottom: 0, color: "emerald", label: L("Discount", "Premium") },
        { type: "level", from: a, to: b.i, x: eq, color: "muted", label: "Equilibrium (50%)", dashed: true },
      ],
      targets: [
        {
          id: "disc",
          question: L("Draw a rectangle over the discount half of the dealing range.", "Draw a rectangle over the premium half of the dealing range."),
          conceptId: "l3-premium-discount",
          answerMode: "zone",
          from: H.i,
          to: cut,
          top: eq,
          bottom: 0,
          explanation: L(
            "The dealing range runs from the swing low to the swing high. Below the 50% equilibrium is 'discount', where ICT-style traders prefer to look for longs.",
            "The dealing range runs from the swing high to the swing low. Above the 50% equilibrium is 'premium', where ICT-style traders prefer to look for shorts.",
          ),
        },
      ],
      present: [L("Price below equilibrium (discount)", "Price above equilibrium (premium)"), "Defined dealing range"],
      absent: [L("Bullish CHoCH on lower timeframe", "Bearish CHoCH on lower timeframe"), "Liquidity sweep at the entry"],
      plan: { entry: b.bars[cut].c, stop: -0.5, target: H.x, invalidation: 0 },
      concepts: ["l3-premium-discount", "l2-fibonacci"],
      before: L("Price has retraced into the discount half of a bullish dealing range.", "Price has retraced into the premium half of a bearish dealing range."),
      after: ok ? "Price rotated from discount back to the range high." : "Discount kept getting cheaper: price broke the range low. Premium and discount only describe location; they say nothing about timing.",
    };
  },

  "double-top"({ b, r, ok, L }) {
    b.x = 8;
    b.walk(8, 2.2, { floor: 2.0 });
    b.setLow(b.i, 2.0);
    const l1 = b.i;
    b.walk(6, r.j(6.2), { floor: 2.3 });
    const N = b.maxHigh(l1, b.i);
    b.walk(6, 2.3, { floor: 2.1, ceil: N.x - 0.2 });
    b.setLow(b.i, 2.08);
    const l2 = b.i;
    b.walk(3, 4.2, { ceil: N.x - 0.4 });
    const cut = b.i;
    if (ok) b.walk(3, N.x + 1).walk(7, N.x + r.j(4.2));
    else b.walk(3, N.x - 0.7, { ceil: N.x - 0.2 }).walk(6, 0.4);
    return {
      title: L("Double bottom", "Double top"),
      tf: "1H",
      cut,
      ann: [
        { type: "marker", index: l1, x: 2.0, text: L("Bottom 1", "Top 1"), color: "electric", pos: dn },
        { type: "marker", index: l2, x: 2.08, text: L("Bottom 2", "Top 2"), color: "electric", pos: dn },
        { type: "level", from: N.i, to: b.i, x: N.x, color: "amber", label: "Neckline" },
      ],
      targets: [
        {
          id: "neck",
          question: "Mark the neckline of the pattern.",
          conceptId: "l2-chart-patterns",
          answerMode: "level",
          from: N.i,
          to: cut,
          top: N.x + 0.45,
          bottom: N.x - 0.45,
          explanation: L("The neckline is the high between the two bottoms. A close above it is the classic confirmation; before that, the pattern is only a possibility.", "The neckline is the low between the two tops. A close below it is the classic confirmation; before that, the pattern is only a possibility."),
        },
      ],
      present: [L("Two lows at similar prices", "Two highs at similar prices"), "Bounce from the second test"],
      absent: ["Neckline break confirmed", "Higher-timeframe level at the bottoms"],
      plan: { entry: b.bars[cut].c, stop: 1.6, target: N.x + (N.x - 2), invalidation: 2.0 },
      concepts: ["l2-chart-patterns", "l1-support-resistance"],
      before: L("Price tested the same low twice and is bouncing. The neckline has NOT broken yet.", "Price tested the same high twice and is dropping. The neckline has NOT broken yet."),
      after: ok ? "The neckline broke and the pattern completed." : "The pattern never confirmed: the neckline held and the lows broke. Anticipating a pattern before confirmation is a common, costly habit.",
    };
  },

  "pdh-pdl"({ b, r, ok, L }) {
    b.x = 3;
    b.walk(8, r.j(6));
    b.walk(8, r.j(1.2));
    b.walk(8, r.j(4.2));
    const pdh = b.maxHigh(0, 23);
    const pdl = b.minLow(0, 23);
    b.walk(6, pdl.x + 1.6, { floor: pdl.x + 0.5, ceil: pdh.x - 0.3 });
    b.walk(3, pdl.x + 0.35, { floor: pdl.x + 0.12 });
    b.barHL(pdl.x + 0.75, pdl.x + 0.95, pdl.x - 1.0, 1.9);
    const raid = b.i;
    b.bar(pdl.x + 2.2, { vol: 1.9 });
    const cut = b.i;
    if (ok) b.walk(12, pdh.x + 0.6, { floor: pdl.x + 0.5 });
    else b.walk(3, pdl.x + 0.4).walk(8, pdl.x - 3);
    return {
      title: L("Previous day low raid", "Previous day high raid"),
      tf: "1H",
      cut,
      sessionStartIndex: 0,
      ann: [
        { type: "level", from: 24, to: b.i, x: pdh.x, color: "electric", label: L("PDH", "PDL") },
        { type: "level", from: 24, to: b.i, x: pdl.x, color: "amber", label: L("PDL", "PDH") },
        { type: "marker", index: 24, x: b.bars[24].h, text: "New day", color: "muted", pos: up },
        { type: "marker", index: raid, x: b.bars[raid].l, text: "Raid", color: "bear", pos: dn },
      ],
      targets: [
        {
          id: "pdl",
          question: L("Mark the previous day's low.", "Mark the previous day's high."),
          conceptId: "l3-pdh-pdl",
          answerMode: "level",
          from: 24,
          to: cut,
          top: pdl.x + 0.45,
          bottom: pdl.x - 0.45,
          explanation: L("The lowest price traded during the previous daily candle (the first 24 hourly bars). Stops often cluster beyond it.", "The highest price traded during the previous daily candle (the first 24 hourly bars). Stops often cluster beyond it."),
        },
      ],
      present: [L("Previous day low raided", "Previous day high raided"), "Close back inside the previous day's range", "Displacement away from the raid"],
      absent: ["Higher-timeframe draw confirmed", "News catalyst"],
      plan: { entry: b.bars[cut].c, stop: pdl.x - 1.35, target: pdh.x, invalidation: pdl.x - 1.0 },
      concepts: ["l3-pdh-pdl", "l3-liquidity-sweeps"],
      before: L("Today price raided below yesterday's low, then closed back above it with displacement.", "Today price raided above yesterday's high, then closed back below it with displacement."),
      after: ok ? L("Price reversed and travelled across the range to the previous day high.", "Price reversed and travelled across the range to the previous day low.") : "The raid was a genuine breakout; price expanded beyond yesterday's range.",
    };
  },

  inducement({ b, r, ok, L }) {
    b.x = 6;
    b.walk(6, 2.1);
    b.bar(1.4, { lo: 0.2, hi: 0.1 });
    const ob = b.i;
    const O = { ...b.bars[ob] };
    b.bar(3.9, { vol: 2.2 });
    b.bar(5.7, { vol: 1.8 });
    b.walk(3, r.j(6.6), { floor: 5 });
    b.walk(4, 4.0, { floor: 3.75 });
    b.setLow(b.i, 3.7);
    const idm = b.i;
    b.walk(3, 5.3, { floor: 3.9 });
    const top = b.maxHigh(ob, b.i);
    b.walk(4, O.h - 0.08, { floor: O.h - 0.25 });
    const cut = b.i;
    if (ok) b.walk(9, top.x + r.j(1.5), { floor: O.l });
    else b.walk(3, O.l - 1).walk(5, -1);
    return {
      title: L("Inducement taken before the demand zone", "Inducement taken before the supply zone"),
      tf: "15m",
      cut,
      ann: [
        { type: "zone", from: ob, to: b.i, top: O.h, bottom: O.l, color: "emerald", label: L("Demand / OB", "Supply / OB") },
        { type: "marker", index: idm, x: 3.7, text: "Inducement (IDM)", color: "amber", pos: dn },
        { type: "level", from: idm, to: cut, x: 3.7, color: "amber", dashed: true },
      ],
      targets: [
        {
          id: "idm",
          question: L("Click the candle that formed the inducement low.", "Click the candle that formed the inducement high."),
          conceptId: "l3-inducement",
          answerMode: "candle",
          from: idm - 1,
          to: idm + 1,
          top: 4.2,
          bottom: 3.7,
          explanation: L(
            "This minor pullback low formed above the real zone. Early buyers placed stops beneath it, so price took that low before reaching the zone below.",
            "This minor pullback high formed below the real zone. Early sellers placed stops above it, so price took that high before reaching the zone above.",
          ),
        },
      ],
      present: ["Inducement swing taken", L("Price tapped the demand zone", "Price tapped the supply zone"), "Original zone created displacement"],
      absent: [L("Lower-timeframe bullish CHoCH at the zone", "Lower-timeframe bearish CHoCH at the zone"), "High-impact news imminent"],
      plan: { entry: b.bars[cut].c, stop: O.l - 0.4, target: top.x, invalidation: O.l },
      concepts: ["l3-inducement", "l3-order-blocks", "l2-supply-demand"],
      before: L("Price took the minor inducement low and is now tapping the demand zone that started the rally.", "Price took the minor inducement high and is now tapping the supply zone that started the drop."),
      after: ok ? "Once the inducement was cleared, the zone produced the reaction." : "The zone failed after the inducement was taken: one more trap than expected. Without a confirmation shift, every swing can be labelled 'inducement' in hindsight.",
    };
  },

  "news-spike"({ b, r, ok }) {
    b.chop(22, -0.6, 0.6, 0.6);
    b.barHL(3.6, 5.3, -0.35, 4);
    const sp = b.i;
    const cut = sp;
    b.barHL(1.1, 3.9, 0.6, 3.6);
    b.barHL(-1.2, 1.5, -2.2, 3.1);
    if (ok) b.walk(4, 0.8, { noise: 0.8 }).walk(10, r.j(6), { noise: 0.7 });
    else b.walk(4, -2.2, { noise: 0.8 }).walk(10, -r.j(6), { noise: 0.7 });
    return {
      title: "High-impact news release",
      tf: "5m",
      cut,
      sessionStartIndex: sp,
      ann: [
        { type: "marker", index: sp, x: b.bars[sp].h, text: "News release", color: "amber", pos: up },
        { type: "zone", from: 0, to: sp - 1, top: 0.85, bottom: -0.85, color: "muted", label: "Pre-news compression" },
      ],
      targets: [],
      present: ["Huge range candle at the release", "Spreads typically widen at release"],
      absent: ["Retest or structure after the spike", "Clear trend before the release", "Defined risk level"],
      plan: { entry: b.bars[cut].c, stop: -0.6, target: b.bars[cut].c + 4, invalidation: -0.35 },
      concepts: ["l4-news-fundamentals", "l4-volatility", "l5-fomo"],
      before: "A scheduled high-impact release produced a huge candle. There is no structure yet, only the spike itself.",
      after: "The spike whipsawed sharply in both directions before a direction emerged. Chasing the first candle would have meant a wide stop, slippage and a coin-flip. Standing aside until structure forms is a professional decision.",
    };
  },

  volatility({ b, r, ok, L }) {
    b.chop(30, -0.5, 0.5, 0.5);
    b.bar(2.0, { vol: 2.6, hi: 0.3, lo: 0.1 });
    const cut = b.i;
    if (ok) b.walk(3, 3.6, { noise: 0.9 }).walk(9, r.j(8), { noise: 1.0, wick: 0.6 });
    else b.bar(1.1, { vol: 2.2 }).walk(3, -2.4, { noise: 0.9 }).walk(7, -5, { noise: 1.0, wick: 0.6 });
    return {
      title: L("Volatility expansion after compression (up)", "Volatility expansion after compression (down)"),
      tf: "15m",
      cut,
      ann: [
        { type: "zone", from: 0, to: cut - 1, top: 0.55, bottom: -0.55, color: "muted", label: "Low-volatility regime" },
        { type: "marker", index: cut, x: b.bars[cut].h, text: "Expansion", color: "violet", pos: up },
      ],
      targets: [],
      present: ["Tight compression for many bars", "Large range expansion candle"],
      absent: ["Retest of the compression boundary", "Higher-timeframe trend context"],
      plan: { entry: b.bars[cut].c, stop: -0.7, target: b.bars[cut].c + 2 * (b.bars[cut].c + 0.7), invalidation: -0.55 },
      concepts: ["l4-volatility", "l4-regimes"],
      before: "After a long, tight, low-volatility range, a single large candle has broken out.",
      after: ok ? "The expansion continued: volatility regimes often shift abruptly after compression." : "False breakout: the expansion reversed and ran the other way. The regime changed, but not in the direction of the first candle. Position size should shrink when volatility jumps.",
    };
  },
};

/* ------------------------------------------------------------------ */
/* Assembly: unit space → real prices, mirroring for bearish variants */
/* ------------------------------------------------------------------ */

export interface ScenarioRequest {
  kind: ScenarioKind;
  direction?: Direction;
  outcome?: Outcome;
  seed?: number;
  instrument?: string;
}

export function buildScenario(req: ScenarioRequest): Scenario {
  const seed = req.seed ?? 1;
  const r = new Rng(seed * 31 + req.kind.length * 7);
  const direction: Direction = req.direction ?? (r.next() < 0.5 ? "bull" : "bear");
  const outcome: Outcome = req.outcome ?? (r.next() < 0.55 ? "success" : "failure");
  const inst = req.instrument ? (INSTRUMENTS.find((i) => i.symbol === req.instrument) ?? INSTRUMENTS[0]) : INSTRUMENTS[seed % INSTRUMENTS.length];
  const bull = direction === "bull";
  const b = new Builder(r, 0);
  const u = G[req.kind]({ b, r, bull, ok: outcome === "success", L: (x, y) => (bull ? x : y) });

  const unit = inst.base * inst.unitFactor;
  const round = (p: number) => Number(p.toFixed(inst.decimals));
  const P = (x: number) => round(bull ? inst.base + x * unit : inst.base - x * unit);

  const tfSec = TF_SECONDS[u.tf];
  // align: Monday 2024-03-04 00:00 UTC + some weeks; 5m sessions anchor at 13:30 UTC
  const day0 = 1709510400 + (seed % 40) * 7 * 86400;
  const anchorIdx = u.sessionStartIndex ?? 0;
  const anchorTime = u.tf === "5m" ? day0 + 13.5 * 3600 : day0 + (u.tf === "15m" ? 6 * 3600 : 0);
  const t0 = anchorTime - anchorIdx * tfSec;

  const candles: Candle[] = b.bars.map((x, k) => {
    const o = P(x.o);
    const c = P(x.c);
    const hi = bull ? P(x.h) : P(x.l);
    const lo = bull ? P(x.l) : P(x.h);
    return { time: t0 + k * tfSec, open: o, close: c, high: Math.max(hi, o, c), low: Math.min(lo, o, c), volume: x.v };
  });

  const flip = (pos: "up" | "down"): "above" | "below" => (bull ? (pos === "up" ? "above" : "below") : pos === "up" ? "below" : "above");
  const annotations: Annotation[] = u.ann.map((a) => {
    switch (a.type) {
      case "zone": {
        const t = P(a.top);
        const bt = P(a.bottom);
        return { type: "zone", from: a.from, to: a.to, top: Math.max(t, bt), bottom: Math.min(t, bt), color: a.color, label: a.label };
      }
      case "level":
        return { type: "level", from: a.from, to: a.to, price: P(a.x), color: a.color, label: a.label, dashed: a.dashed };
      case "marker":
        return { type: "marker", index: a.index, price: P(a.x), text: a.text, color: a.color, position: flip(a.pos) };
      case "segment":
        return { type: "segment", a: { i: a.a[0], p: P(a.a[1]) }, b: { i: a.b[0], p: P(a.b[1]) }, color: a.color, label: a.label, dashed: a.dashed };
    }
  });

  const targets: Target[] = u.targets.map((t) => {
    const p1 = P(t.top);
    const p2 = P(t.bottom);
    return { id: t.id, question: t.question, conceptId: t.conceptId, answerMode: t.answerMode, explanation: t.explanation, zone: { from: t.from, to: t.to, top: Math.max(p1, p2), bottom: Math.min(p1, p2) } };
  });

  const closes = candles.map((c) => c.close);
  const overlays = (u.overlays ?? []).map((o) => {
    if (o === "ema20") return { name: "EMA 20", color: "electric" as AnnColor, values: ema(closes, 20) };
    if (o === "ema50") return { name: "EMA 50", color: "amber" as AnnColor, values: ema(closes, 50) };
    return { name: "VWAP", color: "violet" as AnnColor, values: vwap(candles, u.vwapAnchor ?? 0) };
  });

  const confluences: Confluence[] = r.shuffle([
    ...u.present.map((label, k) => ({ id: `p${k}`, label, present: true })),
    ...u.absent.map((label, k) => ({ id: `a${k}`, label, present: false })),
  ]);

  return {
    id: `${req.kind}-${direction}-${outcome}-${seed}`,
    kind: req.kind,
    direction,
    outcome,
    seed,
    synthetic: true,
    instrument: inst,
    timeframe: u.tf,
    candles,
    cut: u.cut,
    annotations,
    targets,
    overlays,
    rsi: u.rsi ? rsi(closes, 14) : undefined,
    confluences,
    plan: { bias: direction, entry: P(u.plan.entry), stop: P(u.plan.stop), target: P(u.plan.target), invalidation: P(u.plan.invalidation) },
    title: u.title,
    narrative: { before: u.before, after: u.after },
    conceptIds: u.concepts,
  };
}

export const ALL_SCENARIOS = Object.keys(G) as ScenarioKind[];
/** scenarios suitable for prediction / trade modes */
export const TRADEABLE_SCENARIOS = ALL_SCENARIOS.filter((k) => k !== "anatomy");
/** scenarios with gradeable identification targets */
export const IDENTIFY_SCENARIOS = ALL_SCENARIOS.filter((k) => !["ma-pullback", "rsi", "vwap", "news-spike", "volatility"].includes(k));

export const SCENARIO_LABEL: Record<ScenarioKind, string> = {
  anatomy: "Candle anatomy",
  trend: "Trend structure",
  range: "Range",
  "sr-level": "Support / resistance",
  bos: "Break of structure",
  choch: "Change of character",
  "liquidity-sweep": "Liquidity sweep",
  "equal-levels": "Equal highs / lows",
  fvg: "Fair value gap",
  ifvg: "Inverse FVG",
  "order-block": "Order block",
  breaker: "Breaker block",
  "supply-demand": "Supply & demand",
  "break-retest": "Break & retest",
  "fib-ote": "Fibonacci / OTE",
  "ma-pullback": "MA pullback",
  rsi: "RSI divergence",
  vwap: "VWAP",
  "power-of-three": "Power of Three",
  "premium-discount": "Premium / discount",
  "double-top": "Double top / bottom",
  "pdh-pdl": "Previous day high / low",
  inducement: "Inducement",
  "news-spike": "News spike",
  volatility: "Volatility regime",
};
