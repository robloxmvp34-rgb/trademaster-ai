"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Live crypto prices for paper trading, fetched straight from the browser via Binance's public
 * market-data mirror (CORS-enabled, no key). Works on static hosting. Only spot pairs listed in
 * LIVE_SYMBOLS are treated as "live"; everything else is manual-price mode.
 */

export const BINANCE_DATA = "https://data-api.binance.vision/api/v3";
export const LIVE_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "ADAUSDT", "DOGEUSDT"] as const;
export type LiveSymbol = (typeof LIVE_SYMBOLS)[number];

/** Map a TradingView symbol ("BINANCE:BTCUSDT") or a bare one ("BTCUSDT") to a live Binance symbol, if supported. */
export function toLiveSymbol(sym: string | null | undefined): LiveSymbol | null {
  if (!sym) return null;
  const parts = sym.toUpperCase().split(":");
  const exchange = parts.length > 1 ? parts[0] : null;
  const bare = parts[parts.length - 1].replace(/[^A-Z0-9]/g, "");
  if (exchange && exchange !== "BINANCE") return null;
  return (LIVE_SYMBOLS as readonly string[]).includes(bare) ? (bare as LiveSymbol) : null;
}

export type PriceStatus = "idle" | "loading" | "ok" | "error";
export interface LivePrices {
  prices: Record<string, number>;
  status: PriceStatus;
  updatedAt: number | null;
  error: string | null;
}

/** One-off fetch of the latest prices. Throws on any failure (never invents a price). */
export async function fetchTickerPrices(symbols: string[], signal?: AbortSignal): Promise<Record<string, number>> {
  const url = `${BINANCE_DATA}/ticker/price?symbols=${encodeURIComponent(JSON.stringify(symbols))}`;
  const r = await fetch(url, { signal, cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const rows = (await r.json()) as { symbol: string; price: string }[];
  if (!Array.isArray(rows)) throw new Error("unexpected response");
  const out: Record<string, number> = {};
  for (const row of rows) {
    const p = Number(row.price);
    if (Number.isFinite(p) && p > 0) out[row.symbol] = p;
  }
  if (!symbols.every((s) => s in out)) throw new Error("missing symbols in response");
  return out;
}

/**
 * Poll live prices every `intervalMs` while the tab is visible. Pauses on `document.hidden` and
 * resumes immediately when the tab becomes visible again. On failure `status` is "error" and the
 * last good prices are cleared, so nothing downstream can fill on stale data.
 */
export function useLivePrices(symbols: string[], intervalMs = 2000): LivePrices {
  const key = useMemo(() => [...new Set(symbols.map((s) => s.toUpperCase()))].filter((s) => toLiveSymbol(s)).sort().join(","), [symbols]);
  const [state, setState] = useState<LivePrices>({ prices: {}, status: "idle", updatedAt: null, error: null });
  const fails = useRef(0);

  useEffect(() => {
    const list = key ? key.split(",") : [];
    if (!list.length) {
      setState({ prices: {}, status: "idle", updatedAt: null, error: null });
      return;
    }
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let ctrl: AbortController | null = null;
    setState((s) => ({ ...s, status: s.status === "ok" ? "ok" : "loading" }));

    const tick = async () => {
      if (!alive) return;
      if (typeof document !== "undefined" && document.hidden) return; // resumed by visibilitychange
      ctrl?.abort();
      ctrl = new AbortController();
      const to = setTimeout(() => ctrl?.abort(), 8000);
      try {
        const prices = await fetchTickerPrices(list, ctrl.signal);
        if (!alive) return;
        fails.current = 0;
        setState({ prices, status: "ok", updatedAt: Date.now(), error: null });
      } catch (e) {
        if (!alive) return;
        fails.current += 1;
        // one blip is tolerated (keep last prices for a single cycle); repeated failures clear them
        if (fails.current >= 2) setState({ prices: {}, status: "error", updatedAt: null, error: (e as Error).name === "AbortError" ? "request timed out" : (e as Error).message });
      } finally {
        clearTimeout(to);
      }
      if (alive && !(typeof document !== "undefined" && document.hidden)) timer = setTimeout(tick, fails.current ? Math.min(15000, intervalMs * 2 ** fails.current) : intervalMs);
    };

    const onVis = () => {
      if (!document.hidden) {
        if (timer) clearTimeout(timer);
        tick();
      } else if (timer) clearTimeout(timer);
    };
    document.addEventListener("visibilitychange", onVis);
    tick();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      ctrl?.abort();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [key, intervalMs]);

  return state;
}

/* ---------------- Pure fill / trigger evaluation ---------------- */

export interface Bar {
  time: number; // ms, bar open time
  open: number;
  high: number;
  low: number;
  close: number;
}

/** A single live price as a zero-range bar, so ticks and candles share the same logic. */
export const tickBar = (price: number, time = Date.now()): Bar => ({ time, open: price, high: price, low: price, close: price });

export interface ExitCheck {
  direction: "long" | "short";
  stop: number | null;
  target: number | null;
}
export interface ExitHit {
  reason: "stop" | "target";
  price: number;
}

/**
 * Did this bar hit the stop or the target? Conservative rules:
 *  - if both are inside the bar, the stop is assumed to have been hit first;
 *  - a stop that is gapped through fills at the (worse) open price;
 *  - a target fills at the target price, never better.
 */
export function evaluateExit(p: ExitCheck, bar: Bar): ExitHit | null {
  const long = p.direction === "long";
  if (p.stop !== null && Number.isFinite(p.stop)) {
    const hit = long ? bar.low <= p.stop : bar.high >= p.stop;
    if (hit) return { reason: "stop", price: long ? Math.min(p.stop, bar.open) : Math.max(p.stop, bar.open) };
  }
  if (p.target !== null && Number.isFinite(p.target)) {
    const hit = long ? bar.high >= p.target : bar.low <= p.target;
    if (hit) return { reason: "target", price: p.target };
  }
  return null;
}

export interface OrderCheck {
  direction: "long" | "short";
  type: "limit" | "stop";
  price: number;
}

/**
 * Fill price for a pending order in this bar, or null if it did not trigger.
 *  - Buy limit fills when price trades at or below the limit (at the limit, or the open if it gapped lower).
 *  - Buy stop fills when price trades at or above the stop (at the stop, or the open if it gapped higher).
 *  - Sell orders are the mirror image.
 */
export function evaluateOrder(o: OrderCheck, bar: Bar): number | null {
  const buy = o.direction === "long";
  if (o.type === "limit") {
    if (buy ? bar.low <= o.price : bar.high >= o.price) return buy ? Math.min(o.price, bar.open) : Math.max(o.price, bar.open);
    return null;
  }
  if (buy ? bar.high >= o.price : bar.low <= o.price) return buy ? Math.max(o.price, bar.open) : Math.min(o.price, bar.open);
  return null;
}

/* ---------------- Catch-up while the app was closed ---------------- */

/** 1-minute klines from `startMs` (max 1000 bars). Throws on failure. */
export async function fetchMinuteBars(symbol: string, startMs: number, signal?: AbortSignal): Promise<Bar[]> {
  const start = Math.floor(startMs / 60000) * 60000;
  const r = await fetch(`${BINANCE_DATA}/klines?symbol=${encodeURIComponent(symbol)}&interval=1m&startTime=${start}&limit=1000`, { signal, cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const rows = (await r.json()) as (string | number)[][];
  if (!Array.isArray(rows)) throw new Error("unexpected response");
  return rows
    .map((k) => ({ time: Number(k[0]), open: +k[1], high: +k[2], low: +k[3], close: +k[4] }))
    .filter((b) => [b.open, b.high, b.low, b.close].every((x) => Number.isFinite(x) && x > 0));
}

export interface CatchUpPosition extends ExitCheck {
  id: string;
  since: number; // ms: check bars that open at or after this minute
}
export interface CatchUpOrder extends OrderCheck {
  id: string;
  since: number;
  stop: number | null;
  target: number | null;
}
export type CatchUpEvent =
  | { kind: "close"; positionId: string; price: number; reason: "stop" | "target"; time: number }
  | { kind: "fill"; orderId: string; price: number; time: number }
  | { kind: "fill-close"; orderId: string; price: number; time: number; exit: number; reason: "stop" | "target"; exitTime: number };

/**
 * Replay 1-minute bars over open positions and pending orders and return what would have happened.
 * Orders that fill can then be stopped out or reach target in later bars. Within the bar in which an
 * order fills, only the stop is checked (we cannot know the order of ticks, so assume the worst).
 */
export function simulateCatchUp(bars: Bar[], positions: CatchUpPosition[], orders: CatchUpOrder[]): CatchUpEvent[] {
  const events: CatchUpEvent[] = [];
  const minute = (t: number) => Math.floor(t / 60000) * 60000;
  const openPos = positions.map((p) => ({ ...p }));
  const filled: { o: CatchUpOrder; entry: number; time: number; fromBar: number }[] = [];
  const pending = orders.map((o) => ({ ...o }));
  const sorted = [...bars].sort((a, b) => a.time - b.time);

  sorted.forEach((bar, i) => {
    for (let k = openPos.length - 1; k >= 0; k--) {
      const p = openPos[k];
      // the bar in which a position was opened is partly before the entry; skip it to avoid false hits
      if (bar.time <= minute(p.since)) continue;
      const hit = evaluateExit(p, bar);
      if (hit) {
        events.push({ kind: "close", positionId: p.id, price: hit.price, reason: hit.reason, time: bar.time });
        openPos.splice(k, 1);
      }
    }
    for (let k = filled.length - 1; k >= 0; k--) {
      const f = filled[k];
      if (i <= f.fromBar) continue;
      const hit = evaluateExit({ direction: f.o.direction, stop: f.o.stop, target: f.o.target }, bar);
      if (hit) {
        const idx = events.findIndex((e) => e.kind === "fill" && e.orderId === f.o.id);
        if (idx >= 0) events[idx] = { kind: "fill-close", orderId: f.o.id, price: f.entry, time: f.time, exit: hit.price, reason: hit.reason, exitTime: bar.time };
        filled.splice(k, 1);
      }
    }
    for (let k = pending.length - 1; k >= 0; k--) {
      const o = pending[k];
      if (bar.time <= minute(o.since)) continue;
      const px = evaluateOrder(o, bar);
      if (px === null) continue;
      pending.splice(k, 1);
      // same-bar stop check after a fill (conservative)
      const sameBarStop = o.stop !== null && (o.direction === "long" ? bar.low <= o.stop : bar.high >= o.stop);
      if (sameBarStop) {
        events.push({ kind: "fill-close", orderId: o.id, price: px, time: bar.time, exit: o.stop as number, reason: "stop", exitTime: bar.time });
      } else {
        events.push({ kind: "fill", orderId: o.id, price: px, time: bar.time });
        filled.push({ o, entry: px, time: bar.time, fromBar: i });
      }
    }
  });
  return events;
}
