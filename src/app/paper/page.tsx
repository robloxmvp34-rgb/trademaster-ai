"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, CheckCircle2, CloudOff, History as HistoryIcon, LineChart, NotebookPen, OctagonAlert, Radio, X } from "lucide-react";
import { useStore } from "@/store";
import { Badge, cn, fmtMoney, Notice, PageHeader, Skeleton } from "@/components/ui";
import { todayKey } from "@/lib/engine/learning";
import { evaluateExit, evaluateOrder, fetchMinuteBars, simulateCatchUp, tickBar, toLiveSymbol, useLivePrices } from "@/lib/market/livePrices";
import { TradingViewChart } from "@/components/paper/TradingViewChart";
import { AccountBar } from "@/components/paper/AccountBar";
import { OrderTicket } from "@/components/paper/OrderTicket";
import { PositionsPanel } from "@/components/paper/Positions";
import { HistoryPanel } from "@/components/paper/History";
import { LiveDot, pnlTone, signed } from "@/components/paper/bits";
import { closePosition, dailyRisk, DEFAULT_FEE_PCT, fillOrder, netOpenPnl, type ClosedX, type OrderX, type PosX } from "@/components/paper/engine";
import { cleanTvSymbol, decimalsFor, fmtPrice, INTERVALS, readLS, symbolInfo, writeLS, type IntervalId } from "@/components/paper/symbols";

const LS = { symbol: "tm-paper-symbol", interval: "tm-paper-interval", fee: "tm-paper-fee", marks: "tm-paper-marks", lastCheck: "tm-paper-lastcheck" };

type Toast = { id: string; title: string; body?: string; pnl?: number; journal?: boolean };
type CatchUp = { status: "idle" | "running" | "done" | "error"; resolved: number; partial: boolean; note?: string };

export default function PaperPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[70vh]" />}>
      <PaperTrading />
    </Suspense>
  );
}

function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const p = useStore.persist;
    if (!p) return setH(true);
    if (p.hasHydrated()) setH(true);
    return p.onFinishHydration(() => setH(true));
  }, []);
  return h;
}

function PaperTrading() {
  const params = useSearchParams();
  const hydrated = useHydrated();
  const theme = useStore((s) => s.profile.theme);
  const tz = useStore((s) => s.profile.timezone) || "Europe/London";
  const currency = useStore((s) => s.profile.currency);
  const plan = useStore((s) => s.plan);
  const paper = useStore((s) => s.paper);
  const positions = paper.positions as PosX[];
  const orders = paper.orders as OrderX[];

  const [tv, setTv] = useState(() => cleanTvSymbol(params.get("symbol")) ?? "BINANCE:BTCUSDT");
  const [interval, setTf] = useState<IntervalId>("15");
  const [feePct, setFeePct] = useState(DEFAULT_FEE_PCT);
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [catchUp, setCatchUp] = useState<CatchUp>({ status: "idle", resolved: 0, partial: false });
  const failedCatchUp = useRef(new Set<string>());

  // restore per-device preferences (symbol only when no ?symbol= was given)
  useEffect(() => {
    if (!cleanTvSymbol(params.get("symbol"))) {
      const s = cleanTvSymbol(readLS<string | null>(LS.symbol, null));
      if (s) setTv(s);
    }
    const iv = readLS<string>(LS.interval, "15");
    if (INTERVALS.some((i) => i.id === iv)) setTf(iv as IntervalId);
    const f = readLS<number>(LS.fee, DEFAULT_FEE_PCT);
    if (typeof f === "number" && f >= 0 && f <= 2) setFeePct(f);
    setMarks(readLS<Record<string, number>>(LS.marks, {}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const s = cleanTvSymbol(params.get("symbol"));
    if (s) setTv(s);
  }, [params]);

  const chooseSymbol = (s: string) => {
    setTv(s);
    writeLS(LS.symbol, s);
  };
  const chooseInterval = (i: IntervalId) => {
    setTf(i);
    writeLS(LS.interval, i);
  };
  const chooseFee = (f: number) => {
    setFeePct(f);
    writeLS(LS.fee, f);
  };

  const pushToast = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((x) => [...x.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), t.journal ? 10000 : 5000);
  }, []);

  const notifyClosed = useCallback(
    (c: ClosedX, fees: number, how: string) => {
      pushToast({ title: `${c.symbol} ${how}`, body: `Exit ${fmtPrice(c.exit, decimalsFor(c.symbol))}${fees ? ` · fees ${fmtMoney(fees, currency)}` : ""} · logged in your Journal as simulated.`, pnl: c.pnl, journal: true });
    },
    [pushToast, currency],
  );

  /* ---------- live prices ---------- */
  const liveNeeded = useMemo(() => {
    const set = new Set<string>();
    const cur = toLiveSymbol(tv);
    if (cur) set.add(cur);
    for (const x of [...positions, ...orders]) if (x.mode === "live") set.add(x.symbol);
    return [...set].sort();
  }, [tv, positions, orders]);
  const live = useLivePrices(liveNeeded);
  const liveOk = live.status === "ok";

  /* ---------- catch-up: replay 1m candles for time the app was closed ---------- */
  const runningCatchUp = useRef(false);
  const runCatchUp = useCallback(async () => {
    if (runningCatchUp.current) return;
    runningCatchUp.current = true;
    const st = useStore.getState();
    const pos = (st.paper.positions as PosX[]).filter((p) => p.mode === "live");
    const ords = (st.paper.orders as OrderX[]).filter((o) => o.mode === "live");
    const last = readLS<Record<string, number>>(LS.lastCheck, {});
    const syms = [...new Set([...pos, ...ords].map((x) => x.symbol))];
    const now = Date.now();
    let resolved = 0;
    let partial = false;
    let failed = false;
    if (syms.length) setCatchUp((c) => ({ ...c, status: "running" }));
    for (const sym of syms) {
      const sinceOf = (iso: string) => Math.max(new Date(iso).getTime(), last[sym] ?? 0);
      const P = pos.filter((p) => p.symbol === sym).map((p) => ({ id: p.id, direction: p.direction, stop: p.stop, target: p.target, since: sinceOf(p.openedAt) }));
      const O = ords.filter((o) => o.symbol === sym).map((o) => ({ id: o.id, direction: o.direction, type: o.type, price: o.price, stop: o.stop, target: o.target, since: sinceOf(o.createdAt) }));
      const start = Math.min(...P.map((p) => p.since), ...O.map((o) => o.since));
      if (!Number.isFinite(start) || now - start < 90_000) continue; // checked moments ago
      try {
        const bars = await fetchMinuteBars(sym, start, AbortSignal.timeout(12000));
        if (bars.length >= 1000 && bars[bars.length - 1].time < now - 5 * 60_000) partial = true;
        const events = simulateCatchUp(bars, P, O);
        const p0 = useStore.getState().plan;
        for (const ev of events) {
          if (ev.kind === "close") {
            const r = closePosition(ev.positionId, ev.price, ev.reason, p0);
            if (r) {
              resolved++;
              notifyClosed(r.closed, r.fees, ev.reason === "stop" ? "stopped out while you were away" : "hit target while you were away");
            }
          } else {
            const newId = fillOrder(ev.orderId, ev.price);
            if (!newId) continue;
            resolved++;
            if (ev.kind === "fill-close") {
              const r = closePosition(newId, ev.exit, ev.reason, p0);
              if (r) notifyClosed(r.closed, r.fees, `order filled and ${ev.reason === "stop" ? "stopped out" : "hit target"} while you were away`);
            } else pushToast({ title: `${sym} order filled while you were away`, body: `Filled at ${fmtPrice(ev.price, decimalsFor(sym))} on ${new Date(ev.time).toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}.` });
          }
        }
        failedCatchUp.current.delete(sym);
      } catch {
        failed = true;
        failedCatchUp.current.add(sym);
      }
    }
    setCatchUp({ status: failed ? "error" : "done", resolved, partial, note: failed ? "Couldn't download the price history for the time you were away. Stops and orders will be re-checked next time prices are available." : undefined });
    runningCatchUp.current = false;
  }, [notifyClosed, pushToast]);

  useEffect(() => {
    if (hydrated) runCatchUp();
  }, [hydrated, runCatchUp]);

  // after a price outage, replay what was missed before resuming live checks
  const prevStatus = useRef(live.status);
  useEffect(() => {
    if (prevStatus.current === "error" && live.status === "ok") runCatchUp();
    prevStatus.current = live.status;
  }, [live.status, runCatchUp]);

  /* ---------- live checks on every price update ---------- */
  useEffect(() => {
    if (!hydrated || !liveOk || catchUp.status === "idle" || catchUp.status === "running") return;
    const st = useStore.getState();
    const p0 = st.plan;
    for (const p of st.paper.positions as PosX[]) {
      if (p.mode !== "live") continue;
      const px = live.prices[p.symbol];
      if (!px) continue;
      const hit = evaluateExit(p, tickBar(px));
      if (!hit) continue;
      const r = closePosition(p.id, hit.price, hit.reason, p0);
      if (r) notifyClosed(r.closed, r.fees, hit.reason === "stop" ? "stopped out" : "hit target");
    }
    for (const o of st.paper.orders as OrderX[]) {
      if (o.mode !== "live") continue;
      const px = live.prices[o.symbol];
      if (!px) continue;
      const fill = evaluateOrder(o, tickBar(px));
      if (fill === null) continue;
      if (fillOrder(o.id, fill)) pushToast({ title: `${o.type === "limit" ? "Limit" : "Stop"} order filled`, body: `${o.direction === "long" ? "Bought" : "Sold"} ${o.qty} ${o.symbol} at ${fmtPrice(fill, decimalsFor(o.symbol))}.` });
    }
    // remember how far we've checked, so a later visit only replays the gap
    if (live.updatedAt) {
      const last = readLS<Record<string, number>>(LS.lastCheck, {});
      for (const s of Object.keys(live.prices)) if (!failedCatchUp.current.has(s)) last[s] = live.updatedAt;
      writeLS(LS.lastCheck, last);
    }
  }, [hydrated, liveOk, live.prices, live.updatedAt, catchUp.status, positions, orders, notifyClosed, pushToast]);

  /* ---------- manual-price checks ---------- */
  const checkManual = useCallback(
    (symbol: string, price: number) => {
      setMarks((m) => {
        const next = { ...m, [symbol]: price };
        writeLS(LS.marks, next);
        return next;
      });
      const st = useStore.getState();
      const msgs: string[] = [];
      const d = decimalsFor(symbol);
      for (const p of st.paper.positions as PosX[]) {
        if (p.mode !== "manual" || p.symbol !== symbol) continue;
        const hit = evaluateExit(p, tickBar(price));
        if (!hit) continue;
        const r = closePosition(p.id, hit.price, hit.reason, st.plan);
        if (r) {
          msgs.push(`${symbol} ${p.direction} ${hit.reason === "stop" ? "stopped out" : "hit target"} at ${fmtPrice(hit.price, d)}.`);
          notifyClosed(r.closed, r.fees, hit.reason === "stop" ? "stopped out" : "hit target");
        }
      }
      for (const o of st.paper.orders as OrderX[]) {
        if (o.mode !== "manual" || o.symbol !== symbol) continue;
        const fill = evaluateOrder(o, tickBar(price));
        if (fill !== null && fillOrder(o.id, fill)) msgs.push(`${o.type === "limit" ? "Limit" : "Stop"} ${o.direction === "long" ? "buy" : "sell"} filled at ${fmtPrice(fill, d)}.`);
      }
      return msgs.length ? msgs.join(" ") : `${symbol} marked at ${fmtPrice(price, d)}. No stops, targets or orders triggered.`;
    },
    [notifyClosed],
  );

  const onClose = useCallback(
    (id: string, price: number) => {
      const r = closePosition(id, price, "manual", useStore.getState().plan);
      if (r) notifyClosed(r.closed, r.fees, "closed");
    },
    [notifyClosed],
  );

  /* ---------- account maths ---------- */
  const priceOf = useCallback((x: { mode: string; symbol: string }) => (x.mode === "live" ? (liveOk ? live.prices[x.symbol] ?? null : null) : marks[x.symbol] ?? null), [liveOk, live.prices, marks]);
  const openPnl = positions.reduce((a, p) => {
    const px = priceOf(p);
    return px === null ? a : a + netOpenPnl(p, px);
  }, 0);
  const unknownMarks = positions.filter((p) => p.mode === "manual" && priceOf(p) === null).length;
  const today = todayKey(new Date(), tz);
  const daily = dailyRisk(paper.history, paper.balance, openPnl, plan.maxDailyLossPct, (iso) => todayKey(new Date(iso), tz), today);

  const info = symbolInfo(tv);
  const liveSym = toLiveSymbol(tv);
  const curLive = liveSym && liveOk ? live.prices[liveSym] ?? null : null;
  const liveDown = liveNeeded.length > 0 && live.status === "error";

  if (!hydrated) return <Skeleton className="h-[70vh]" />;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practise"
        title="Paper Trading"
        subtitle="Trade a simulated-money account against real charts. Rehearse the whole process: plan, size by risk, manage, then review in your journal."
        actions={
          <>
            <Link prefetch={false} href="/charts" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium transition hover:bg-panel-2">
              <LineChart className="h-4 w-4 text-electric" /> Live Charts
            </Link>
            <Link prefetch={false} href="/journal" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium transition hover:bg-panel-2">
              <NotebookPen className="h-4 w-4 text-violet" /> Journal
            </Link>
          </>
        }
      />

      <AccountBar balance={paper.balance} startBalance={paper.startBalance} openPnl={openPnl} daily={daily} currency={currency} plan={plan} openCount={positions.length} resets={paper.resets} unknownMarks={unknownMarks} />

      {daily.over && (
        <div role="alert" className="relative overflow-hidden rounded-2xl border border-bear/50 bg-bear/[.10] p-4 sm:p-5" data-testid="daily-limit-banner">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-bear/20 blur-3xl" />
          <div className="relative flex gap-3">
            <OctagonAlert className="mt-0.5 h-6 w-6 shrink-0 text-bear" />
            <div>
              <h2 className="font-display text-base font-semibold text-bear">Daily loss limit reached: stop for today</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                You're down {fmtMoney(Math.max(0, -daily.todayPnl), currency)} today, at or beyond your plan's {plan.maxDailyLossPct}% limit ({fmtMoney(daily.limitMoney, currency)}). The professional move is to stop, review and come back tomorrow. You can still close or manage positions; new orders need an explicit acknowledgement.
              </p>
            </div>
          </div>
        </div>
      )}

      {liveDown && (
        <Notice tone="bear" icon={<CloudOff className="h-4 w-4" />} title="Live prices unavailable">
          Binance's public price feed can't be reached ({live.error ?? "network error"}). Nothing will be filled or triggered until prices return; when they do, any stops, targets or orders crossed in the meantime are resolved from 1-minute candles.
        </Notice>
      )}
      {catchUp.status === "error" && catchUp.note && (
        <Notice tone="amber" title="Couldn't check the time you were away">
          {catchUp.note}
        </Notice>
      )}
      {catchUp.status === "done" && catchUp.partial && (
        <Notice tone="amber" title="Only part of the time away was checked">
          You were away longer than the ~16 hours of 1-minute candles that can be checked at once. Anything after that window is checked from live prices now.
        </Notice>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <TradingViewChart
            symbol={tv}
            interval={interval}
            theme={theme}
            timezone={tz}
            heightClass="h-[60vh] min-h-[380px] lg:h-[62vh]"
            toolbar={
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex min-w-0 shrink items-center gap-2">
                  <span className="min-w-[3.5rem] truncate text-sm font-semibold">{info.label}</span>
                  {liveSym ? (
                    <span className="hidden items-center gap-1.5 text-xs tabular-nums text-muted sm:inline-flex" data-testid="toolbar-live-price">
                      <LiveDot ok={liveOk} /> {curLive !== null ? fmtPrice(curLive, info.decimals) : liveDown ? "unavailable" : "…"}
                    </span>
                  ) : (
                    <Badge tone="amber" className="hidden sm:inline-flex">
                      Manual prices
                    </Badge>
                  )}
                </div>
                <div className="ml-auto flex min-w-0 overflow-x-auto rounded-lg border border-line bg-panel-2 p-0.5 scrollbar-thin" role="group" aria-label="Chart interval">
                  {INTERVALS.map((i) => (
                    <button key={i.id} type="button" onClick={() => chooseInterval(i.id)} aria-pressed={interval === i.id} className={cn("h-8 min-w-[32px] rounded-md px-1 text-xs sm:min-w-[36px] sm:px-1.5 font-medium tabular-nums transition", interval === i.id ? "bg-panel text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink")}>
                      {i.label}
                    </button>
                  ))}
                </div>
              </div>
            }
          />
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="lg:sticky lg:top-20">
            <OrderTicket tvSymbol={tv} onSymbol={chooseSymbol} livePrice={curLive} liveStatus={liveSym ? live.status : "idle"} feePct={feePct} onFeePct={chooseFee} balance={paper.balance} plan={plan} daily={daily} currency={currency} markPrice={liveSym ? null : marks[info.label] ?? null} onPlaced={(msg) => pushToast({ title: "Order placed", body: msg })} />
          </div>
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <PositionsPanel positions={positions} orders={orders} prices={live.prices} liveOk={liveOk} marks={marks} currency={currency} onClose={onClose} onCheckManual={checkManual} />
        </div>
      </div>

      <HistoryPanel history={paper.history as ClosedX[]} startBalance={paper.startBalance} currency={currency} />

      <div className="grid gap-4 md:grid-cols-2">
        <Notice tone="emerald" icon={<Radio className="h-4 w-4" />} title="Live prices: crypto">
          BTC, ETH, SOL, BNB, XRP, ADA and DOGE (USDT pairs) use Binance's public price feed, refreshed about every 2 seconds while this page is visible. Market orders fill at the last price; limits, stops, stop-losses and take-profits trigger automatically while the page is open. When you come back, 1-minute candles are replayed so nothing is missed (stop assumed before target if both were hit in the same minute). A {feePct}% fee per side is applied.
        </Notice>
        <Notice tone="amber" icon={<HistoryIcon className="h-4 w-4" />} title="Manual prices: forex, indices, gold, stocks">
          There's no free live feed for these, so you type the price you see on the TradingView chart for entries and exits, and use "Check stops at price…" to trigger stops, targets and orders. These trades are labelled "manual prices". Fees and spreads aren't modelled. Education only.
        </Notice>
      </div>

      <ToastStack toasts={toasts} currency={currency} onDismiss={(id) => setToasts((x) => x.filter((t) => t.id !== id))} />
    </div>
  );
}

function ToastStack({ toasts, currency, onDismiss }: { toasts: Toast[]; currency: "GBP" | "USD" | "EUR"; onDismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-4 sm:left-4 lg:left-[264px]" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} className="card pointer-events-auto flex w-full max-w-sm items-start gap-3 px-4 py-3 shadow-xl" data-testid="paper-toast">
            <div className={cn("mt-0.5 rounded-lg p-1.5", t.pnl === undefined ? "bg-electric/15 text-electric" : t.pnl >= 0 ? "bg-bull/15 text-bull" : "bg-bear/15 text-bear")}>
              {t.journal ? <BookOpenCheck className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">{t.title}</span>
                {t.pnl !== undefined && <span className={cn("shrink-0 font-display text-sm font-semibold tabular-nums", pnlTone(t.pnl))}>{signed(fmtMoney(t.pnl, currency), t.pnl)}</span>}
              </div>
              {t.body && <p className="mt-0.5 text-xs text-muted">{t.body}</p>}
              {t.journal && (
                <Link prefetch={false} href="/journal" className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg bg-violet/15 px-3 text-xs font-medium text-violet transition hover:bg-violet/25">
                  <NotebookPen className="h-3.5 w-3.5" /> Add reflection in Journal
                </Link>
              )}
            </div>
            <button type="button" onClick={() => onDismiss(t.id)} className="-mr-1 rounded-md p-1.5 text-faint hover:bg-panel-2 hover:text-ink" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
