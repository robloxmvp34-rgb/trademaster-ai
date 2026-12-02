"use client";

import { useMemo, useState } from "react";
import { History as HistoryIcon, LineChart } from "lucide-react";
import { Badge, Button, Card, cn, Empty, fmtMoney, Tip } from "@/components/ui";
import { EquityCurve } from "@/components/charts/Charts";
import { computeStats, equityCurve } from "@/lib/engine/stats";
import type { Currency } from "@/store/types";
import { Seg, pnlTone, signed } from "./bits";
import { riskMoney, type ClosedX } from "./engine";
import { decimalsFor, fmtPrice } from "./symbols";

const CUR_SIGN: Record<Currency, string> = { GBP: "£", USD: "$", EUR: "€" };

export function HistoryPanel({ history, startBalance, currency }: { history: ClosedX[]; startBalance: number; currency: Currency }) {
  const [sym, setSym] = useState("");
  const [result, setResult] = useState<"all" | "win" | "loss">("all");
  const [period, setPeriod] = useState<"7" | "30" | "all">("all");
  const [mode, setMode] = useState<"" | "live" | "manual">("");
  const [limit, setLimit] = useState(15);
  const symbols = useMemo(() => [...new Set(history.map((h) => h.symbol))].sort(), [history]);

  const filtered = useMemo(() => {
    const since = period === "all" ? 0 : Date.now() - Number(period) * 864e5;
    return history.filter((h) => (!sym || h.symbol === sym) && (!mode || h.mode === mode) && (result === "all" || (result === "win" ? h.pnl > 0 : h.pnl < 0)) && new Date(h.closedAt).getTime() >= since);
  }, [history, sym, mode, result, period]);

  const likes = useMemo(
    () =>
      filtered.map((h) => {
        const risk = riskMoney(h.entry, h.stop ?? null, h.qty, h.pointValue);
        return { date: h.closedAt, pnl: h.pnl, r: risk ? h.pnl / risk : null };
      }),
    [filtered],
  );
  const st = useMemo(() => computeStats(likes, startBalance), [likes, startBalance]);
  const curve = useMemo(() => equityCurve(likes, startBalance), [likes, startBalance]);
  const m = (x: number) => fmtMoney(x, currency);
  const totalFees = filtered.reduce((a, h) => a + (h.fees ?? 0), 0);

  if (history.length === 0)
    return (
      <Card title={<span className="flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-emerald" /> History & statistics</span>}>
        <Empty icon={<LineChart className="h-7 w-7" />} title="No closed trades yet" body="Statistics, an equity curve and your trade history appear here once you close simulated trades. Nothing is pre-filled." />
      </Card>
    );

  const tiles = [
    { k: "Trades", v: String(st.count), sub: `${st.wins}W · ${st.losses}L${st.breakeven ? ` · ${st.breakeven}BE` : ""}` },
    { k: "Win rate", v: st.count ? `${Math.round(st.winRate * 100)}%` : "—", sub: "Wins ÷ trades" },
    { k: "Profit factor", v: st.profitFactor === null ? (st.wins ? "∞" : "—") : st.profitFactor.toFixed(2), sub: "Gross win ÷ gross loss", tip: "Above 1 means winners outweighed losers. Shown as ∞ when there are no losing trades yet." },
    { k: "Expectancy", v: st.count ? signed(m(st.expectancy), st.expectancy) : "—", sub: st.expectancyR !== null ? `${st.expectancyR >= 0 ? "+" : ""}${st.expectancyR.toFixed(2)}R per trade` : "Per trade", tone: pnlTone(st.expectancy) },
    { k: "Max drawdown", v: st.maxDrawdown > 0 ? `−${m(st.maxDrawdown)}` : m(0), sub: st.maxDrawdownPct !== null ? `${(st.maxDrawdownPct * 100).toFixed(2)}% from peak` : "", tone: st.maxDrawdown > 0 ? "text-bear" : "" },
    { k: "Net P&L", v: signed(m(st.totalPnl), st.totalPnl), sub: totalFees ? `after ${m(totalFees)} fees` : "No fees on these", tone: pnlTone(st.totalPnl) },
  ];

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <HistoryIcon className="h-4 w-4 text-emerald" /> History & statistics
        </span>
      }
      subtitle={st.count < 20 ? `${st.count} trade${st.count === 1 ? "" : "s"}: far too few to judge an edge. Focus on following your process.` : "Judge the process, not single outcomes."}
    >
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <select aria-label="Filter by instrument" className="input h-10" value={sym} onChange={(e) => setSym(e.target.value)}>
          <option value="">All instruments</option>
          {symbols.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select aria-label="Filter by price mode" className="input h-10" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
          <option value="">Live and manual prices</option>
          <option value="live">Live prices only</option>
          <option value="manual">Manual prices only</option>
        </select>
        <Seg size="sm" className="lg:w-52" label="Filter by result" value={result} onChange={setResult} options={[{ id: "all", label: "All" }, { id: "win", label: "Wins" }, { id: "loss", label: "Losses" }]} />
        <Seg size="sm" className="lg:w-52" label="Filter by period" value={period} onChange={setPeriod} options={[{ id: "7", label: "7 days" }, { id: "30", label: "30 days" }, { id: "all", label: "All" }]} />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-xs text-muted">No closed trades match these filters.</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
            {tiles.map((t) => (
              <div key={t.k} className="min-w-0 bg-panel px-3 py-2.5">
                <dt className="label flex items-center gap-1">
                  {t.k}
                  {t.tip && <Tip text={t.tip} />}
                </dt>
                <dd className={cn("mt-1 truncate font-display text-lg font-semibold tabular-nums", t.tone)}>{t.v}</dd>
                <dd className="truncate text-[11px] text-faint">{t.sub}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 rounded-xl border border-line bg-panel-2/30 p-2 pt-3">
            <div className="mb-1 flex items-center justify-between px-2 text-xs text-muted">
              <span>Equity curve (closed trades)</span>
              <span className="tabular-nums text-faint">Start {m(startBalance)}</span>
            </div>
            <EquityCurve data={curve} height={220} baseline={startBalance} currency={CUR_SIGN[currency]} />
          </div>

          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {filtered.slice(0, limit).map((h) => {
              const d = decimalsFor(h.symbol);
              const risk = riskMoney(h.entry, h.stop ?? null, h.qty, h.pointValue);
              const r = risk ? h.pnl / risk : null;
              return (
                <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 bg-panel-2/20 px-3 py-2.5 text-xs sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_auto]" data-testid="history-row">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold">{h.symbol}</span>
                    <Badge tone={h.direction === "long" ? "emerald" : "bear"}>{h.direction === "long" ? "Long" : "Short"}</Badge>
                    <Badge tone={h.reason === "stop" ? "bear" : h.reason === "target" ? "emerald" : "muted"}>{h.reason === "stop" ? "Stopped" : h.reason === "target" ? "Target" : "Closed"}</Badge>
                    {h.mode === "manual" && <Badge tone="amber">Manual</Badge>}
                  </div>
                  <div className="row-start-2 min-w-0 truncate tabular-nums text-muted sm:row-start-auto">
                    {fmtPrice(h.entry, d)} → {fmtPrice(h.exit, d)} · {new Date(h.closedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div className="row-span-2 text-right sm:row-span-1">
                    <div className={cn("font-display text-sm font-semibold tabular-nums", pnlTone(h.pnl))}>{signed(m(h.pnl), h.pnl)}</div>
                    <div className="tabular-nums text-faint">{r !== null ? `${r > 0 ? "+" : ""}${r.toFixed(2)}R` : "no stop"}</div>
                  </div>
                </li>
              );
            })}
          </ul>
          {filtered.length > limit && (
            <div className="mt-3 text-center">
              <Button variant="ghost" className="h-10" onClick={() => setLimit((l) => l + 25)}>
                Show more ({filtered.length - limit} remaining)
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
