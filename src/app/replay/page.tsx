"use client";

import { useMemo, useState } from "react";
import { EyeOff, History, Play, Flag, Database, FlaskConical, NotebookPen } from "lucide-react";
import { useStore, uid } from "@/store";
import { REAL_INTERVALS, REAL_MARKETS, instrumentForReal, syntheticSeries } from "@/lib/market/series";
import { randomSeed } from "@/lib/market/rng";
import type { Candle, Instrument } from "@/lib/market/types";
import type { BacktestTrade } from "@/store/types";
import { ReplayTerminal } from "@/components/practice/ReplayTerminal";
import { fetchCandles, randomStart } from "@/lib/market/client";
import { computeStats, equityCurve } from "@/lib/engine/stats";
import { EquityCurve } from "@/components/charts/Charts";
import { Badge, Button, Card, Notice, PageHeader, Select, Stat, Tabs, Toggle, cn, fmtPct } from "@/components/ui";

interface Session {
  candles: Candle[];
  instrument: Instrument;
  synthetic: boolean;
  source: string;
  interval: string;
  startDate: string;
}

const HISTORY = 120;

export default function ReplayPage() {
  const s = useStore();
  const [src, setSrc] = useState<"real" | "sim">("real");
  const [market, setMarket] = useState("random");
  const [interval, setInterval_] = useState("random");
  const [blind, setBlind] = useState(true);
  const [costs, setCosts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sess, setSess] = useState<Session | null>(null);
  const [trades, setTrades] = useState<BacktestTrade[]>([]);
  const [ended, setEnded] = useState(false);
  const [saved, setSaved] = useState(false);

  const start = async (forceSim = false) => {
    setErr(null);
    setTrades([]);
    setEnded(false);
    setSaved(false);
    if (src === "sim" || forceSim) {
      const r = syntheticSeries(randomSeed(), 650);
      setSess({ candles: r.candles, instrument: r.instrument, synthetic: true, source: "Simulated educational series", interval: r.timeframe, startDate: "" });
      return;
    }
    setLoading(true);
    const sym = market === "random" ? REAL_MARKETS[Math.floor(Math.random() * REAL_MARKETS.length)].symbol : market;
    const iv = interval === "random" ? REAL_INTERVALS[Math.floor(Math.random() * REAL_INTERVALS.length)] : interval;
    try {
      const m = REAL_MARKETS.find((x) => x.symbol === sym)!;
      const j = await fetchCandles(sym, iv, 600, randomStart(iv, 600, m.from));
      if (!j.ok) throw new Error(j.error);
      setSess({ candles: j.candles, instrument: instrumentForReal(sym), synthetic: false, source: j.source, interval: iv, startDate: new Date(j.candles[0].time * 1000).toISOString() });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => computeStats(trades.map((t) => ({ date: new Date(t.time * 1000).toISOString(), pnl: t.r, r: t.r }))), [trades]);
  const curve = useMemo(() => equityCurve(trades.map((t) => ({ date: new Date(t.time * 1000).toISOString(), pnl: t.r }))), [trades]);

  const end = () => {
    if (!sess) return;
    setEnded(true);
    const minRR = s.plan.minRR;
    const planned = trades.filter((t) => Math.abs(t.target - t.entry) / Math.abs(t.entry - t.stop) >= minRR - 1e-9).length;
    const score = trades.length ? Math.round((planned / trades.length) * 100) : 60;
    s.recordPractice({ mode: "replay", scenario: sess.synthetic ? "synthetic-series" : `${sess.instrument.symbol}-${sess.interval}`, conceptIds: ["l4-forward-testing"], correct: null, score, summary: `Replay: ${trades.length} trades, ${stats.totalPnl.toFixed(2)}R` }, trades.length === 0 ? { noTrade: false } : undefined);
    if (trades.length > s.plan.maxTradesPerDay * 3) s.addMistake({ category: "Psychology", title: "Overtraded during a replay session", detail: `${trades.length} trades in one session. Quality beats quantity.`, conceptId: "l5-overtrading" });
  };

  const saveToJournal = () => {
    if (!sess) return;
    for (const t of trades)
      s.upsertTrade({
        id: uid(),
        simulated: true,
        date: new Date(t.time * 1000).toISOString(),
        instrument: sess.instrument.symbol + (sess.synthetic ? " (sim)" : ""),
        session: "Other",
        strategy: "Replay",
        direction: t.direction,
        entry: t.entry,
        stop: t.stop,
        target: t.target,
        exit: t.exit,
        riskPct: s.plan.riskPerTradePct,
        rr: Math.round((Math.abs(t.target - t.entry) / Math.abs(t.entry - t.stop)) * 100) / 100,
        result: t.r > 0 ? "win" : t.r < 0 ? "loss" : "breakeven",
        pnl: t.pnl,
        rMultiple: t.r,
        reason: t.note || "Market replay trade",
        emotion: "calm",
        mistakes: [],
        lessons: "",
        followedPlan: true,
        source: "replay",
      });
    setSaved(true);
  };

  const hidden = blind && !ended && sess && !sess.synthetic;
  const label = sess ? (
    <span className="flex items-center gap-2">
      <span className="font-semibold">{hidden ? "Hidden market" : sess.instrument.symbol}</span>
      <span className="text-faint">{hidden ? "?" : sess.interval}</span>
      {hidden && (
        <Badge tone="violet">
          <EyeOff className="h-3 w-3" /> Blind
        </Badge>
      )}
      {sess.synthetic ? <Badge tone="amber">Simulated</Badge> : <Badge tone="emerald">Real historical data</Badge>}
    </span>
  ) : null;

  return (
    <div>
      <PageHeader eyebrow="Mode E · Blind chart replay" title="Market Replay" subtitle="Trade a random historical market as if it were live. Future candles are never rendered until you reach them, which prevents look-ahead bias. Every trade is tracked and broken down at the end." />
      {!sess ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <Card glow="electric" title="New replay session">
            <div className="space-y-4">
              <Tabs value={src} onChange={setSrc} tabs={[{ id: "real", label: "Real historical (crypto)" }, { id: "sim", label: "Simulated series" }]} />
              {src === "real" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select ariaLabel="Market" value={market} onChange={setMarket} options={[{ value: "random", label: "Random market" }, ...REAL_MARKETS.map((m) => ({ value: m.symbol, label: m.name }))]} />
                  <Select ariaLabel="Timeframe" value={interval} onChange={setInterval_} options={[{ value: "random", label: "Random timeframe" }, ...REAL_INTERVALS.map((i) => ({ value: i, label: i }))]} />
                </div>
              ) : (
                <p className="text-sm text-muted">A long simulated series stitched from realistic segments: trends, ranges, sweeps, failed breakouts and news spikes. It's labelled as simulated throughout.</p>
              )}
              <div className="flex flex-wrap gap-5">
                {src === "real" && <Toggle checked={blind} onChange={setBlind} label="Blind mode (hide market & date)" />}
                <Toggle checked={costs} onChange={setCosts} label="Include spread costs" />
              </div>
              <Button variant="primary" size="lg" onClick={() => start()} loading={loading}>
                <Play className="h-4 w-4" /> Start replay
              </Button>
              {err && (
                <Notice tone="amber" title="Real data unavailable">
                  {err} This deployment may not be able to reach the public market-data endpoints.{" "}
                  <button className="font-semibold text-electric underline" onClick={() => start(true)}>
                    Use a clearly labelled simulated series instead
                  </button>
                  .
                </Notice>
              )}
            </div>
          </Card>
          <Card title="How it works">
            <ul className="space-y-2.5 text-sm text-muted">
              <li className="flex gap-2">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-electric" /> {HISTORY} candles of history are shown. Everything after is revealed one candle at a time.
              </li>
              <li className="flex gap-2">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-emerald" /> Real data comes from public crypto market-data endpoints (no key needed). The source is shown on the chart.
              </li>
              <li className="flex gap-2">
                <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-violet" /> Stops are checked before targets inside a candle (conservative), and gaps fill at the open.
              </li>
              <li className="flex gap-2">
                <Flag className="mt-0.5 h-4 w-4 shrink-0 text-amber" /> Ending the session reveals the market and date and scores your planning discipline.
              </li>
            </ul>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          <ReplayTerminal
            candles={sess.candles}
            startIndex={HISTORY}
            instrument={sess.instrument}
            label={label}
            synthetic={sess.synthetic}
            watermark={sess.synthetic ? "Simulated educational data" : hidden ? "Real historical data · market hidden" : `Real data · ${sess.source}`}
            includeCosts={costs}
            trades={trades}
            onTrade={(t) => setTrades((x) => [...x, t])}
            riskPct={s.plan.riskPerTradePct}
            accountSize={s.plan.accountSize}
          />
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Session performance" subtitle="In R-multiples (risk units)" className="lg:col-span-2" action={!ended ? <Button size="sm" variant="secondary" onClick={end}><Flag className="h-3.5 w-3.5" /> End session</Button> : <Button size="sm" variant="primary" onClick={() => setSess(null)}>New session</Button>}>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <Stat label="Trades" value={stats.count} />
                <Stat label="Win rate" value={fmtPct(stats.count ? stats.winRate : null)} />
                <Stat label="Expectancy" value={stats.expectancyR !== null ? `${stats.expectancyR.toFixed(2)}R` : "—"} />
                <Stat label="Total" value={`${stats.totalPnl >= 0 ? "+" : ""}${stats.totalPnl.toFixed(2)}R`} tone={stats.totalPnl >= 0 ? "emerald" : "bear"} />
                <Stat label="Max DD" value={`${stats.maxDrawdown.toFixed(2)}R`} />
              </div>
              {trades.length > 0 && (
                <div className="mt-4">
                  <EquityCurve data={curve} height={180} baseline={0} currency="" />
                </div>
              )}
              {trades.length > 0 && trades.length < 20 && <p className="mt-3 text-xs text-faint">{trades.length} trades is far too few to judge anything. Treat this as execution practice, not evidence.</p>}
            </Card>
            <Card title="Trades">
              {trades.length === 0 ? (
                <p className="text-sm text-muted">No trades yet. Choosing not to trade a messy chart is a valid outcome.</p>
              ) : (
                <ul className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
                  {[...trades].reverse().map((t) => (
                    <li key={t.id} className="flex items-center justify-between rounded-lg bg-panel-2/60 px-2.5 py-1.5 text-xs">
                      <span className={cn("font-semibold", t.direction === "long" ? "text-bull" : "text-bear")}>{t.direction === "long" ? "Long" : "Short"}</span>
                      <span className="capitalize text-muted">{t.outcome}</span>
                      <span className={cn("font-mono tabular-nums", t.r >= 0 ? "text-emerald" : "text-bear")}>
                        {t.r >= 0 ? "+" : ""}
                        {t.r.toFixed(2)}R
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {ended && (
                <div className="mt-4 space-y-3 border-t border-line pt-4">
                  <div className="text-sm">
                    <div className="label mb-1">Revealed</div>
                    {sess.synthetic ? (
                      <span>Simulated series ({sess.instrument.name})</span>
                    ) : (
                      <span>
                        {sess.instrument.name} · {sess.interval} · from {new Date(sess.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · {sess.source}
                      </span>
                    )}
                  </div>
                  {trades.length > 0 && (
                    <Button size="sm" variant="secondary" onClick={saveToJournal} disabled={saved}>
                      <NotebookPen className="h-3.5 w-3.5" /> {saved ? "Saved to journal" : "Save trades to journal (simulated)"}
                    </Button>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
