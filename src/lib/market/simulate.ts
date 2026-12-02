import type { Candle, Instrument } from "./types";

export interface SimOrder {
  direction: "long" | "short";
  type: "market" | "limit";
  entry: number; // limit price (ignored for market: fills at next open)
  stop: number;
  target: number;
  size: number; // units (P&L per 1.0 price move = size * instrument.valuePerPointPerUnit)
}

export interface SimCosts {
  spread: number; // in price units (full spread)
  slippage: number; // extra adverse price on stop/market fills
  commission: number; // flat per round trip in account currency
}

export interface SimResult {
  status: "unfilled" | "stopped" | "target" | "open" | "invalid";
  entryIndex: number | null;
  exitIndex: number | null;
  fillPrice: number | null;
  exitPrice: number | null;
  grossPnl: number;
  costs: number;
  netPnl: number;
  rMultiple: number; // net, relative to planned risk
  plannedRisk: number; // account currency
  mae: number; // max adverse excursion (price)
  mfe: number; // max favourable excursion (price)
  notes: string[];
}

export function costsFor(inst: Instrument, commission = 0): SimCosts {
  return { spread: inst.spreadPips * inst.pip, slippage: inst.spreadPips * inst.pip * 0.5, commission };
}

/**
 * Bar-by-bar simulation from `startIndex` (first candle AFTER the decision).
 * Conservative assumptions: if stop and target are both inside one candle, the stop is assumed hit first;
 * long entries pay half the spread above mid and exits receive half below (and vice versa for shorts);
 * stop and market fills add slippage. Gaps through the stop fill at the open.
 */
export function simulateTrade(candles: Candle[], startIndex: number, o: SimOrder, inst: Instrument, costs: SimCosts): SimResult {
  const long = o.direction === "long";
  const notes: string[] = [];
  const half = costs.spread / 2;
  const base: SimResult = { status: "invalid", entryIndex: null, exitIndex: null, fillPrice: null, exitPrice: null, grossPnl: 0, costs: 0, netPnl: 0, rMultiple: 0, plannedRisk: 0, mae: 0, mfe: 0, notes };
  if (long ? !(o.stop < o.entry && o.target > o.entry) : !(o.stop > o.entry && o.target < o.entry)) {
    notes.push(long ? "For a long, the stop must be below entry and the target above it." : "For a short, the stop must be above entry and the target below it.");
    return base;
  }
  if (o.size <= 0) {
    notes.push("Position size must be positive.");
    return base;
  }
  const plannedRisk = Math.abs(o.entry - o.stop) * o.size * inst.valuePerPointPerUnit;
  let fill: number | null = null;
  let ei: number | null = null;
  let k = startIndex;
  for (; k < candles.length; k++) {
    const c = candles[k];
    if (o.type === "market") {
      fill = long ? c.open + half + costs.slippage : c.open - half - costs.slippage;
      ei = k;
      break;
    }
    // limit: a long limit fills when the ask (bid + spread) trades at or below the entry
    if (long ? c.low + costs.spread <= o.entry : c.high - costs.spread >= o.entry) {
      fill = long ? Math.min(o.entry, c.open + half) : Math.max(o.entry, c.open - half);
      ei = k;
      break;
    }
    // price ran to target without filling: order is cancelled
    if (long ? c.high >= o.target : c.low <= o.target) {
      notes.push("Price reached the target area before your limit order filled, so the order was cancelled (a missed trade, not a loss).");
      return { ...base, status: "unfilled", plannedRisk };
    }
  }
  if (fill === null || ei === null) return { ...base, status: "unfilled", plannedRisk, notes: [...notes, "Your limit order was never filled."] };

  let mae = 0;
  let mfe = 0;
  for (let i = ei; i < candles.length; i++) {
    const c = candles[i];
    // on the fill bar, only consider movement after the fill: approximated by the full bar (conservative for stops)
    const adverse = long ? fill - c.low : c.high - fill;
    const fav = long ? c.high - fill : fill - c.low;
    mae = Math.max(mae, adverse);
    mfe = Math.max(mfe, fav);
    const stopHit = long ? c.low - half <= o.stop : c.high + half >= o.stop;
    const tgtHit = long ? c.high - half >= o.target : c.low + half <= o.target;
    if (stopHit) {
      const gap = long ? c.open < o.stop : c.open > o.stop;
      const px = gap ? c.open : o.stop;
      const exit = long ? px - costs.slippage : px + costs.slippage;
      if (gap) notes.push("Price gapped through your stop, so it filled worse than planned.");
      if (tgtHit) notes.push("Stop and target were both inside one candle; the simulator conservatively assumes the stop was hit first.");
      return finish("stopped", i, exit);
    }
    if (tgtHit) return finish("target", i, o.target);
  }
  const last = candles[candles.length - 1].close;
  return finish("open", candles.length - 1, long ? last - half : last + half);

  function finish(status: SimResult["status"], xi: number, exitPx: number): SimResult {
    const gross = (long ? exitPx - (fill as number) : (fill as number) - exitPx) * o.size * inst.valuePerPointPerUnit;
    const spreadCost = costs.spread * o.size * inst.valuePerPointPerUnit;
    const net = gross - costs.commission;
    if (status === "open") notes.push("The trade was still open at the end of the data and has been marked to market.");
    return {
      status,
      entryIndex: ei,
      exitIndex: xi,
      fillPrice: fill,
      exitPrice: exitPx,
      grossPnl: gross,
      costs: spreadCost + costs.commission,
      netPnl: net,
      rMultiple: plannedRisk > 0 ? net / plannedRisk : 0,
      plannedRisk,
      mae,
      mfe,
      notes,
    };
  }
}

/** Classify what actually happened after a decision point (for prediction grading). */
export function classifyFuture(candles: Candle[], cut: number, horizon = 18): "bullish" | "bearish" | "consolidation" {
  const end = Math.min(candles.length - 1, cut + horizon);
  const ranges = candles.slice(Math.max(0, cut - 14), cut + 1).map((c) => c.high - c.low);
  const atr = ranges.reduce((a, b) => a + b, 0) / Math.max(1, ranges.length);
  const delta = candles[end].close - candles[cut].close;
  if (delta > 2 * atr) return "bullish";
  if (delta < -2 * atr) return "bearish";
  return "consolidation";
}
