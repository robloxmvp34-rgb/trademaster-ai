import { api } from "@/lib/base";
import type { Candle } from "./types";

export type CandleResult = { ok: true; candles: Candle[]; source: string } | { ok: false; error: string };

/**
 * Real historical OHLC for Replay/Backtesting. Tries this app's server route first; when the
 * app is hosted statically (no server), fetches the Binance public market-data endpoint directly
 * from the browser. It never invents data: on failure the caller offers a labelled simulation.
 */
export async function fetchCandles(symbol: string, interval: string, limit: number, start?: number): Promise<CandleResult> {
  const q = `symbol=${symbol}&interval=${interval}&limit=${limit}${start ? `&start=${start}` : ""}`;
  try {
    const r = await fetch(api(`/api/market?${q}`));
    if (r.ok || r.status === 502 || r.status === 400) {
      const j = await r.json();
      if (j.ok) return { ok: true, candles: j.candles, source: j.source };
      if (r.status !== 502) return { ok: false, error: j.error };
    }
  } catch {
    /* no server route (static hosting): fall through to a direct fetch */
  }
  try {
    const st = start ?? randomStart(interval, limit);
    const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${interval}&startTime=${st}&limit=${limit}`, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`Binance ${r.status}`);
    const rows = (await r.json()) as (string | number)[][];
    const candles = rows
      .map((k) => ({ time: Math.floor(Number(k[0]) / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }))
      .filter((c) => [c.open, c.high, c.low, c.close].every(Number.isFinite) && c.high >= Math.max(c.open, c.close) && c.low <= Math.min(c.open, c.close));
    if (candles.length < 50) throw new Error("too few candles returned");
    return { ok: true, candles, source: "Binance public market data" };
  } catch (e) {
    return { ok: false, error: `Real market data unavailable (${(e as Error).message}).` };
  }
}

const MS: Record<string, number> = { "15m": 9e5, "1h": 36e5, "4h": 144e5 };
/** Random historical window from 2019, ending at least 30 days ago. */
export function randomStart(interval: string, limit: number, fromYear = 2019) {
  const from = Date.UTC(fromYear, 0, 1);
  const to = Date.now() - 30 * 864e5 - limit * (MS[interval] ?? 36e5);
  return Math.floor(from + Math.random() * Math.max(0, to - from));
}
