"use client";

import { useStore } from "@/store";
import type { JournalTrade, PaperClosed, PaperOrder, PaperPosition, TradingPlan } from "@/store/types";
import { zonedParts } from "@/app/calendar/sessions";

/**
 * Paper-trading operations on top of the shared store. A few optional fields are stored alongside
 * the typed records (the store spreads whatever it is given, so they persist, export and sync):
 *  - feeRate: fee per side as a fraction (0.001 = 0.1%) captured when the trade was opened;
 *  - overLimit: the trade was opened while over the daily loss limit;
 *  - fees / stop / target on closed trades, for honest history and R multiples.
 */
export interface PaperMeta {
  feeRate?: number;
  overLimit?: boolean;
  initialStop?: number | null; // stop at entry, so R stays meaningful after the stop is trailed
}
export type PosX = PaperPosition & PaperMeta;
export type OrderX = PaperOrder & PaperMeta;
export type ClosedX = PaperClosed & { fees?: number; stop?: number | null; target?: number | null; tvSymbol?: string };

export const DEFAULT_FEE_PCT = 0.1;

export const dirSign = (d: "long" | "short") => (d === "long" ? 1 : -1);

export const grossPnl = (p: Pick<PaperPosition, "direction" | "entry" | "qty" | "pointValue">, price: number) => dirSign(p.direction) * (price - p.entry) * p.qty * p.pointValue;

export const sideFee = (feeRate: number | undefined, price: number, qty: number, pointValue: number) => (feeRate ? Math.abs(price * qty * pointValue) * feeRate : 0);

/** Unrealised P&L net of the entry fee and the fee the exit would cost. */
export function netOpenPnl(p: PosX, price: number) {
  return grossPnl(p, price) - sideFee(p.feeRate, p.entry, p.qty, p.pointValue) - sideFee(p.feeRate, price, p.qty, p.pointValue);
}

export const riskMoney = (entry: number, stop: number | null, qty: number, pointValue: number) => (stop === null ? null : Math.abs(entry - stop) * qty * pointValue);

/** Money at risk when the trade was opened (uses the original stop if it has since been moved). */
export const initialRisk = (p: PosX) => riskMoney(p.entry, p.initialStop !== undefined ? p.initialStop : p.stop, p.qty, p.pointValue);

export function rrOf(direction: "long" | "short", entry: number, stop: number | null, target: number | null) {
  if (stop === null || target === null) return null;
  const risk = dirSign(direction) * (entry - stop);
  const reward = dirSign(direction) * (target - entry);
  if (risk <= 0 || reward <= 0) return null;
  return reward / risk;
}

/** Trading session from UK clock time. */
export function ukSession(iso: string) {
  const h = zonedParts(new Date(iso), "Europe/London").hour;
  if (h < 7) return "Asian";
  if (h < 12) return "London";
  if (h < 21) return "New York";
  return "Other";
}

/** Sensible quantity rounding (floored so the risk is never larger than requested). */
export function roundQty(q: number) {
  if (!Number.isFinite(q) || q <= 0) return 0;
  const d = q >= 1000 ? 0 : q >= 10 ? 2 : q >= 1 ? 3 : q >= 0.01 ? 5 : 8;
  const f = 10 ** d;
  return Math.floor(q * f) / f;
}

export const fmtQty = (q: number) => q.toLocaleString("en-GB", { maximumFractionDigits: 8 });

/* ---------------- Mutations ---------------- */

export function openPosition(p: Omit<PosX, "id" | "openedAt">) {
  // extra meta fields ride along: the store spreads the object it is given
  const payload: Omit<PaperPosition, "id" | "openedAt"> = { ...p, initialStop: p.stop } as Omit<PosX, "id" | "openedAt">;
  return useStore.getState().paperOpen(payload);
}

export function placeOrder(o: Omit<OrderX, "id" | "createdAt">) {
  const payload: Omit<PaperOrder, "id" | "createdAt"> = o;
  useStore.getState().paperPlaceOrder(payload);
}

/** Fill a pending order: remove it and open the position at `price`. Returns the new position id. */
export function fillOrder(orderId: string, price: number): string | null {
  const s = useStore.getState();
  const o = s.paper.orders.find((x) => x.id === orderId) as OrderX | undefined;
  if (!o) return null;
  s.paperCancelOrder(o.id);
  const risk = riskMoney(price, o.stop, o.qty, o.pointValue);
  const bal = Math.max(1, useStore.getState().paper.balance);
  return openPosition({
    symbol: o.symbol,
    tvSymbol: o.tvSymbol,
    mode: o.mode,
    direction: o.direction,
    qty: o.qty,
    pointValue: o.pointValue,
    entry: price,
    stop: o.stop,
    target: o.target,
    note: o.note,
    riskPct: risk === null ? null : Math.round((risk / bal) * 10000) / 100,
    feeRate: o.feeRate,
    overLimit: o.overLimit,
  });
}

export interface CloseResult {
  closed: ClosedX;
  fees: number;
}

/**
 * Close a position at `exit`, deduct fees, and log it in the Trading Journal as a simulated trade.
 * Safe to call twice: a position that has already gone returns null.
 */
export function closePosition(id: string, exit: number, reason: PaperClosed["reason"], plan: TradingPlan): CloseResult | null {
  const s = useStore.getState();
  const pos = s.paper.positions.find((x) => x.id === id) as PosX | undefined;
  if (!pos) return null;
  const base = s.paperClose(id, exit, reason);
  if (!base) return null;
  const fees = Math.round((sideFee(pos.feeRate, pos.entry, pos.qty, pos.pointValue) + sideFee(pos.feeRate, exit, pos.qty, pos.pointValue)) * 100) / 100;
  const pnl = Math.round((base.pnl - fees) * 100) / 100;
  const closed: ClosedX = { ...base, pnl, fees, stop: pos.stop, target: pos.target, tvSymbol: pos.tvSymbol };
  useStore.setState((st) => ({
    paper: {
      ...st.paper,
      balance: Math.round((st.paper.balance - fees) * 100) / 100,
      history: st.paper.history.map((h) => (h.id === id ? closed : h)),
    },
  }));

  const risk = initialRisk(pos);
  const plannedStop = pos.initialStop !== undefined ? pos.initialStop : pos.stop;
  const withinRisk = pos.riskPct !== null && pos.riskPct <= plan.riskPerTradePct + 1e-9;
  const trade: JournalTrade = {
    id: `paper-${id}`,
    simulated: true,
    date: pos.openedAt,
    instrument: pos.symbol,
    session: ukSession(pos.openedAt),
    strategy: "Paper trading",
    direction: pos.direction,
    entry: pos.entry,
    stop: plannedStop ?? 0,
    target: pos.target ?? 0,
    exit,
    riskPct: pos.riskPct ?? 0,
    rr: (() => {
      const r = rrOf(pos.direction, pos.entry, plannedStop, pos.target);
      return r === null ? null : Math.round(r * 100) / 100;
    })(),
    result: pnl > 0 ? "win" : pnl < 0 ? "loss" : "breakeven",
    pnl,
    rMultiple: risk ? Math.round((pnl / risk) * 100) / 100 : null,
    reason: pos.note,
    emotion: "",
    mistakes: [],
    lessons: "",
    followedPlan: withinRisk && !pos.overLimit,
    source: "paper",
  };
  useStore.getState().upsertTrade(trade);
  return { closed, fees };
}

/* ---------------- Day / limit maths ---------------- */

export interface DailyRisk {
  realisedToday: number;
  openPnl: number;
  todayPnl: number;
  dayStartBalance: number;
  limitMoney: number;
  usedPct: number; // 0..100+ of the daily limit used
  over: boolean;
}

export function dailyRisk(history: PaperClosed[], balance: number, openPnl: number, maxDailyLossPct: number, todayKeyOf: (iso: string) => string, today: string): DailyRisk {
  const realisedToday = history.filter((h) => todayKeyOf(h.closedAt) === today).reduce((a, h) => a + h.pnl, 0);
  const dayStartBalance = balance - realisedToday;
  const limitMoney = (Math.max(0, dayStartBalance) * maxDailyLossPct) / 100;
  const todayPnl = realisedToday + openPnl;
  const loss = Math.max(0, -todayPnl);
  const usedPct = limitMoney > 0 ? (loss / limitMoney) * 100 : 0;
  return { realisedToday, openPnl, todayPnl, dayStartBalance, limitMoney, usedPct, over: limitMoney > 0 && loss >= limitMoney - 1e-9 };
}
