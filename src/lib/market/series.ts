import { buildScenario, INSTRUMENTS, TRADEABLE_SCENARIOS } from "./scenarios";
import { Rng } from "./rng";
import type { Candle, Instrument } from "./types";

/**
 * Long synthetic series built by chaining randomly chosen scenario segments
 * (trends, ranges, sweeps, failed breakouts…). Each segment is shifted so it opens
 * exactly where the previous one closed; a constant shift preserves OHLC validity.
 * Clearly SIMULATED: used when real data is unavailable.
 */
export function syntheticSeries(seed: number, length = 700, instrumentSymbol?: string): { candles: Candle[]; instrument: Instrument; timeframe: string } {
  const r = new Rng(seed * 7 + 3);
  const instrument = instrumentSymbol ? (INSTRUMENTS.find((i) => i.symbol === instrumentSymbol) ?? INSTRUMENTS[0]) : r.pick(INSTRUMENTS);
  const out: Candle[] = [];
  let t = 1704067200 + (seed % 300) * 3600;
  const tf = 3600;
  let k = 0;
  while (out.length < length && k < 200) {
    const kind = r.pick(TRADEABLE_SCENARIOS.filter((x) => x !== "news-spike" || r.next() < 0.3));
    const sc = buildScenario({ kind, seed: seed * 101 + k, instrument: instrument.symbol });
    k++;
    const prevClose = out.length ? out[out.length - 1].close : sc.candles[0].open;
    const shift = prevClose - sc.candles[0].open;
    // keep prices positive and near the base by occasionally re-centring through the shift
    for (const c of sc.candles) {
      const n = { time: t, open: c.open + shift, high: c.high + shift, low: c.low + shift, close: c.close + shift, volume: c.volume };
      if (n.low <= 0) continue;
      const f = Math.pow(10, instrument.decimals);
      out.push({ time: n.time, open: Math.round(n.open * f) / f, high: Math.round(n.high * f) / f, low: Math.round(n.low * f) / f, close: Math.round(n.close * f) / f, volume: n.volume });
      t += tf;
      if (out.length >= length) break;
    }
  }
  return { candles: out, instrument, timeframe: "1H" };
}

export const REAL_MARKETS = [
  { symbol: "BTCUSDT", name: "Bitcoin / Tether", decimals: 1, pip: 1, from: 2019 },
  { symbol: "ETHUSDT", name: "Ether / Tether", decimals: 2, pip: 0.1, from: 2019 },
  { symbol: "SOLUSDT", name: "Solana / Tether", decimals: 3, pip: 0.01, from: 2021 },
  { symbol: "BNBUSDT", name: "BNB / Tether", decimals: 2, pip: 0.1, from: 2019 },
  { symbol: "XRPUSDT", name: "XRP / Tether", decimals: 4, pip: 0.0001, from: 2019 },
  { symbol: "ADAUSDT", name: "Cardano / Tether", decimals: 4, pip: 0.0001, from: 2019 },
] as const;

export const REAL_INTERVALS = ["15m", "1h", "4h"] as const;
export type RealInterval = (typeof REAL_INTERVALS)[number];

export function instrumentForReal(symbol: string): Instrument {
  const m = REAL_MARKETS.find((x) => x.symbol === symbol) ?? REAL_MARKETS[0];
  return { symbol: m.symbol, name: m.name, base: 0, decimals: m.decimals, pip: m.pip, pipLabel: "point", unitFactor: 0, spreadPips: 1, valuePerPointPerUnit: 1, sizeLabel: "units" };
}
