import { NextRequest, NextResponse } from "next/server";
import { REAL_INTERVALS, REAL_MARKETS } from "@/lib/market/series";

/**
 * Real historical OHLC from public, key-free market-data endpoints (crypto spot).
 * Primary: Binance public market-data mirror. Fallback: Coinbase Exchange public candles.
 * Returns an explicit error (never fake data) when unavailable. The client then
 * falls back to a clearly labelled synthetic series.
 */
export const dynamic = "force-dynamic";

const MS: Record<string, number> = { "15m": 900_000, "1h": 3_600_000, "4h": 14_400_000 };

type Row = { time: number; open: number; high: number; low: number; close: number; volume: number };

async function binance(symbol: string, interval: string, start: number, limit: number): Promise<Row[]> {
  const url = `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${interval}&startTime=${start}&limit=${limit}`;
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`Binance ${r.status}`);
  const j = (await r.json()) as (string | number)[][];
  return j.map((k) => ({ time: Math.floor(Number(k[0]) / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
}

async function coinbase(symbol: string, interval: string, start: number, limit: number): Promise<Row[]> {
  const product = symbol.replace("USDT", "-USD");
  const gran = interval === "15m" ? 900 : 3600; // Coinbase has no 4h; aggregate 1h ×4
  const factor = interval === "4h" ? 4 : 1;
  const need = Math.min(300, limit * factor);
  const end = start + need * gran * 1000;
  const url = `https://api.exchange.coinbase.com/products/${product}/candles?granularity=${gran}&start=${new Date(start).toISOString()}&end=${new Date(end).toISOString()}`;
  const r = await fetch(url, { cache: "no-store", headers: { "User-Agent": "trademaster-ai-education" }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`Coinbase ${r.status}`);
  const j = ((await r.json()) as number[][]).map((k) => ({ time: k[0], low: k[1], high: k[2], open: k[3], close: k[4], volume: k[5] })).sort((a, b) => a.time - b.time);
  if (factor === 1) return j;
  const out: Row[] = [];
  for (let i = 0; i + factor <= j.length; i += factor) {
    const g = j.slice(i, i + factor);
    out.push({ time: g[0].time, open: g[0].open, close: g[g.length - 1].close, high: Math.max(...g.map((x) => x.high)), low: Math.min(...g.map((x) => x.low)), volume: g.reduce((a, x) => a + x.volume, 0) });
  }
  return out;
}

export async function GET(req: NextRequest) {
  if (process.env.ENABLE_PUBLIC_MARKET_DATA === "false") return NextResponse.json({ ok: false, error: "Public market data is disabled (ENABLE_PUBLIC_MARKET_DATA=false)." }, { status: 503 });
  const sp = req.nextUrl.searchParams;
  const symbol = sp.get("symbol") ?? "BTCUSDT";
  const interval = sp.get("interval") ?? "1h";
  const limit = Math.min(1000, Math.max(50, Number(sp.get("limit") ?? 500)));
  if (!REAL_MARKETS.some((m) => m.symbol === symbol) || !(REAL_INTERVALS as readonly string[]).includes(interval)) return NextResponse.json({ ok: false, error: "Unsupported symbol or interval." }, { status: 400 });
  let start = Number(sp.get("start"));
  if (!Number.isFinite(start) || start <= 0) {
    // random historical window, ending at least 30 days ago so the replay is genuinely historical
    const m = REAL_MARKETS.find((x) => x.symbol === symbol)!;
    const from = Date.UTC(m.from, 0, 1);
    const to = Date.now() - 30 * 86400000 - limit * MS[interval];
    start = Math.floor(from + Math.random() * Math.max(0, to - from));
  }
  const errors: string[] = [];
  for (const [name, fn] of [["Binance public market data", binance], ["Coinbase Exchange public candles", coinbase]] as const) {
    try {
      const candles = (await fn(symbol, interval, start, limit)).filter((c) => [c.open, c.high, c.low, c.close].every(Number.isFinite) && c.high >= Math.max(c.open, c.close) && c.low <= Math.min(c.open, c.close));
      if (candles.length >= 50) return NextResponse.json({ ok: true, source: name, symbol, interval, start, candles });
      errors.push(`${name}: too few candles`);
    } catch (e) {
      errors.push(`${name}: ${(e as Error).message}`);
    }
  }
  return NextResponse.json({ ok: false, error: `Real market data unavailable (${errors.join("; ")}).` }, { status: 502 });
}
