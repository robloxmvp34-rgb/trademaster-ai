"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FlaskConical, Plus, Trash2, ArrowLeft, ImagePlus, AlertTriangle, BookOpen, ListChecks } from "lucide-react";
import { useStore, uid } from "@/store";
import { STRATEGIES, STRATEGY_MAP } from "@/lib/content";
import { REAL_INTERVALS, REAL_MARKETS, instrumentForReal, syntheticSeries } from "@/lib/market/series";
import { randomSeed } from "@/lib/market/rng";
import type { Candle, Instrument } from "@/lib/market/types";
import type { BacktestSession } from "@/store/types";
import { ReplayTerminal } from "@/components/practice/ReplayTerminal";
import { computeStats, equityCurve, evidenceVerdict, winRateInterval } from "@/lib/engine/stats";
import { EquityCurve } from "@/components/charts/Charts";
import { compressImage } from "@/lib/image";
import { Badge, Button, Card, Empty, Field, Modal, Notice, PageHeader, Progress, Select, Skeleton, Stat, Tabs, Toggle, cn, fmtPct } from "@/components/ui";

const HISTORY = 100;
const LEN = 800;

function useSessionData(b: BacktestSession | null) {
  const [data, setData] = useState<{ candles: Candle[]; instrument: Instrument; synthetic: boolean; source: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setData(null);
    setErr(null);
    if (!b?.spec) return;
    if (b.spec.kind === "sim") {
      const r = syntheticSeries(b.spec.seed, LEN);
      setData({ candles: r.candles, instrument: r.instrument, synthetic: true, source: "Simulated" });
      return;
    }
    const { symbol, interval, start } = b.spec;
    fetch(`/api/market?symbol=${symbol}&interval=${interval}&limit=${LEN}&start=${start}`)
      .then((r) => r.json())
      .then((j) => (j.ok ? setData({ candles: j.candles, instrument: instrumentForReal(symbol), synthetic: false, source: j.source }) : setErr(j.error)))
      .catch((e) => setErr(String(e)));
  }, [b?.id, b?.spec]);
  return { data, err };
}

function BacktestInner() {
  const s = useStore();
  const params = useSearchParams();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [creating, setCreating] = useState(!!params.get("strategy"));
  const active = s.backtests.find((b) => b.id === activeId) ?? null;

  return (
    <div>
      <PageHeader
        eyebrow="Evidence, not opinions"
        title="Backtesting Centre"
        subtitle="Replay historical candles bar by bar and log every trade by your written rules. The centre tracks sample size, separates in-sample from out-of-sample tests, and tells you honestly whether the evidence justifies further testing."
        actions={
          active ? (
            <Button variant="ghost" onClick={() => setActiveId(null)}>
              <ArrowLeft className="h-4 w-4" /> All sessions
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New backtest
            </Button>
          )
        }
      />
      {active ? <SessionView b={active} /> : <Overview onOpen={setActiveId} onNew={() => setCreating(true)} />}
      <NewSession open={creating} onClose={() => setCreating(false)} defaultStrategy={params.get("strategy") ?? undefined} onCreated={(id) => (setCreating(false), setActiveId(id))} />
    </div>
  );
}

export default function BacktestingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <BacktestInner />
    </Suspense>
  );
}

function Overview({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const s = useStore();
  const byStrategy = useMemo(() => {
    const m = new Map<string, { ins: number[]; oos: number[] }>();
    for (const b of s.backtests) {
      const v = m.get(b.strategyId) ?? { ins: [], oos: [] };
      (b.split === "in-sample" ? v.ins : v.oos).push(...b.trades.map((t) => t.r));
      m.set(b.strategyId, v);
    }
    return [...m.entries()];
  }, [s.backtests]);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <Notice tone="amber" icon={<AlertTriangle className="h-4 w-4" />} title="Small samples lie">
          Twenty trades at a 50% win rate has a 95% interval of roughly 30%–70%. You need dozens to hundreds of trades before results mean much, and even then only for the conditions you tested.
        </Notice>
        <Notice tone="violet" title="Overfitting">
          Tweaking rules until past results look good makes a strategy fit noise. Write the rules BEFORE testing, then validate on out-of-sample data you haven't seen.
        </Notice>
        <Notice tone="electric" title="Hindsight & look-ahead">
          Manual backtests are biased: you can see the chart has a pattern because you know what happened. The replay hides future candles, so decide on each candle as it closes.
        </Notice>
      </div>
      {s.backtests.length === 0 ? (
        <Empty icon={<FlaskConical className="h-8 w-8" />} title="No backtests yet" body="Pick one of your focus strategies, write its rules, and test it on unseen data. Aim for at least 30 trades per session." action={<Button variant="primary" onClick={onNew}>Start your first backtest</Button>} />
      ) : (
        <>
          <Card title="Strategy comparison" subtitle="In-sample vs out-of-sample, in R. Out-of-sample is the honest number.">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-faint">
                    <th className="py-2 font-medium">Strategy</th>
                    <th className="font-medium">In-sample trades</th>
                    <th className="font-medium">In-sample E[R]</th>
                    <th className="font-medium">Out-of-sample trades</th>
                    <th className="font-medium">OOS E[R]</th>
                    <th className="font-medium">Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {byStrategy.map(([id, v]) => {
                    const e = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
                    const all = [...v.ins, ...v.oos];
                    const verdict = evidenceVerdict(v.oos.length || all.length, e(v.oos.length ? v.oos : all), v.oos.length ? v.oos : all);
                    return (
                      <tr key={id} className="border-t border-line">
                        <td className="py-2.5 font-medium">{STRATEGY_MAP.get(id)?.name ?? id}</td>
                        <td className="tabular-nums">{v.ins.length}</td>
                        <td className="tabular-nums">{e(v.ins)?.toFixed(2) ?? "—"}</td>
                        <td className="tabular-nums">{v.oos.length}</td>
                        <td className="tabular-nums">{e(v.oos)?.toFixed(2) ?? "—"}</td>
                        <td>
                          <Badge tone={verdict.level === "promising" ? "emerald" : verdict.level === "negative" ? "bear" : "amber"}>{verdict.level}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {s.backtests.map((b) => {
              const st = computeStats(b.trades.map((t) => ({ date: new Date(t.time * 1000).toISOString(), pnl: t.r, r: t.r })));
              return (
                <button key={b.id} onClick={() => onOpen(b.id)} className="card card-hover p-4 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{b.name}</span>
                    <Badge tone={b.split === "out-of-sample" ? "violet" : "electric"}>{b.split}</Badge>
                  </div>
                  <div className="mt-1 truncate text-xs text-muted">
                    {STRATEGY_MAP.get(b.strategyId)?.name} · {b.dataLabel}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-faint">Trades</div>
                      <div className="font-semibold tabular-nums">{st.count}</div>
                    </div>
                    <div>
                      <div className="text-faint">Win rate</div>
                      <div className="font-semibold tabular-nums">{fmtPct(st.count ? st.winRate : null)}</div>
                    </div>
                    <div>
                      <div className="text-faint">E[R]</div>
                      <div className="font-semibold tabular-nums">{st.expectancyR?.toFixed(2) ?? "—"}</div>
                    </div>
                  </div>
                  <Progress value={Math.min(100, (st.count / 50) * 100)} className="mt-3" height={4} tone={st.count >= 50 ? "emerald" : "amber"} />
                  <div className="mt-1 text-[10px] text-faint">{st.count}/50 trades toward a first meaningful sample</div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function NewSession({ open, onClose, defaultStrategy, onCreated }: { open: boolean; onClose: () => void; defaultStrategy?: string; onCreated: (id: string) => void }) {
  const s = useStore();
  const [strategy, setStrategy] = useState(defaultStrategy ?? s.plan.focusStrategies[0] ?? STRATEGIES[0].id);
  const [src, setSrc] = useState<"sim" | "real">("sim");
  const [symbol, setSymbol] = useState<string>("BTCUSDT");
  const [interval, setIv] = useState<string>("1h");
  const [split, setSplit] = useState<"in-sample" | "out-of-sample">("in-sample");
  const [costs, setCosts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (defaultStrategy) setStrategy(defaultStrategy);
  }, [defaultStrategy]);
  const create = async () => {
    setErr(null);
    const name = `${STRATEGY_MAP.get(strategy)?.name} #${s.backtests.filter((b) => b.strategyId === strategy).length + 1}`;
    let spec: BacktestSession["spec"];
    let label: string;
    if (src === "sim") {
      const seed = randomSeed();
      spec = { kind: "sim", seed };
      label = `Simulated series #${seed}`;
    } else {
      setLoading(true);
      const m = REAL_MARKETS.find((x) => x.symbol === symbol)!;
      const MS: Record<string, number> = { "15m": 9e5, "1h": 36e5, "4h": 144e5 };
      const from = Date.UTC(m.from, 0, 1);
      const to = Date.now() - 30 * 864e5 - LEN * MS[interval];
      const start = Math.floor(from + Math.random() * (to - from));
      const r = await fetch(`/api/market?symbol=${symbol}&interval=${interval}&limit=${LEN}&start=${start}`).then((x) => x.json()).catch((e) => ({ ok: false, error: String(e) }));
      setLoading(false);
      if (!r.ok) return setErr(r.error);
      spec = { kind: "real", symbol, interval, start };
      label = `${symbol} ${interval} from ${new Date(start).toLocaleDateString("en-GB")} (real, ${r.source})`;
    }
    const id = uid();
    s.upsertBacktest({ id, name, strategyId: strategy, createdAt: new Date().toISOString(), dataLabel: label, synthetic: src === "sim", split, trades: [], notes: "", costsIncluded: costs, spec });
    onCreated(id);
  };
  return (
    <Modal open={open} onClose={onClose} title="New backtest session" footer={<Button variant="primary" onClick={create} loading={loading}>Create session</Button>}>
      <div className="space-y-4">
        <Field label="Strategy" hint={s.plan.focusStrategies.length ? "Your focus strategies are listed first. Stick with one or two." : undefined}>
          <Select value={strategy} onChange={setStrategy} options={[...STRATEGIES].sort((a, b) => Number(s.plan.focusStrategies.includes(b.id)) - Number(s.plan.focusStrategies.includes(a.id))).map((x) => ({ value: x.id, label: (s.plan.focusStrategies.includes(x.id) ? "★ " : "") + x.name }))} />
        </Field>
        <Field label="Data">
          <Tabs value={src} onChange={setSrc} tabs={[{ id: "sim", label: "Simulated series" }, { id: "real", label: "Real historical (crypto)" }]} />
        </Field>
        {src === "real" && (
          <div className="grid grid-cols-2 gap-3">
            <Select ariaLabel="Market" value={symbol} onChange={setSymbol} options={REAL_MARKETS.map((m) => ({ value: m.symbol, label: m.name }))} />
            <Select ariaLabel="Interval" value={interval} onChange={setIv} options={REAL_INTERVALS.map((i) => ({ value: i, label: i }))} />
          </div>
        )}
        <Field label="Data segment" hint="In-sample: the first 70% of the data, for developing and practising the rules. Out-of-sample: the last 30%, used only once the rules are frozen.">
          <Tabs value={split} onChange={setSplit} tabs={[{ id: "in-sample", label: "In-sample (70%)" }, { id: "out-of-sample", label: "Out-of-sample (30%)" }]} />
        </Field>
        <Toggle checked={costs} onChange={setCosts} label="Include spread costs" />
        {err && <Notice tone="amber" title="Real data unavailable">{err} Try simulated data instead.</Notice>}
      </div>
    </Modal>
  );
}

function SessionView({ b }: { b: BacktestSession }) {
  const s = useStore();
  const { data, err } = useSessionData(b);
  const strat = STRATEGY_MAP.get(b.strategyId);
  const [tab, setTab] = useState<"stats" | "rules" | "notes">("stats");
  const stats = useMemo(() => computeStats(b.trades.map((t) => ({ date: new Date(t.time * 1000).toISOString(), pnl: t.r, r: t.r }))), [b.trades]);
  const curve = useMemo(() => equityCurve(b.trades.map((t) => ({ date: new Date(t.time * 1000).toISOString(), pnl: t.r }))), [b.trades]);
  const ci = winRateInterval(stats.wins, stats.count);
  const verdict = evidenceVerdict(stats.count, stats.expectancyR, b.trades.map((t) => t.r));

  if (err) return <Notice tone="amber" title="Could not load this session's data">{err}</Notice>;
  if (!data) return <Skeleton className="h-[560px]" />;
  const total = data.candles.length;
  const splitAt = HISTORY + Math.floor((total - HISTORY) * 0.7);
  const start = b.split === "in-sample" ? HISTORY : splitAt;
  const end = b.split === "in-sample" ? splitAt : total;

  const update = (patch: Partial<BacktestSession>) => s.upsertBacktest({ ...useStore.getState().backtests.find((x) => x.id === b.id)!, ...patch });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-2 font-display text-lg font-semibold">{b.name}</h2>
        <Badge tone={b.split === "out-of-sample" ? "violet" : "electric"}>{b.split}</Badge>
        <Badge tone={b.synthetic ? "amber" : "emerald"}>{b.synthetic ? "Simulated data" : "Real data"}</Badge>
        <Badge>{b.costsIncluded ? "Costs included" : "No costs"}</Badge>
        <span className="text-xs text-muted">{b.dataLabel}</span>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto text-bear"
          onClick={() => {
            if (confirm("Delete this backtest session and all its trades?")) s.deleteBacktest(b.id);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </Button>
      </div>
      <ReplayTerminal
        candles={data.candles}
        startIndex={start}
        endIndex={end}
        initialPos={b.cursor}
        onPositionChange={(pos) => pos !== b.cursor && update({ cursor: pos })}
        instrument={data.instrument}
        synthetic={b.synthetic}
        watermark={b.synthetic ? "Simulated educational data" : `Real data · ${data.source}`}
        label={
          <span className="flex items-center gap-2">
            <span className="font-semibold">{data.instrument.symbol}</span>
            <span className="text-faint">{strat?.name}</span>
          </span>
        }
        includeCosts={b.costsIncluded}
        trades={b.trades}
        onTrade={(t) => {
          update({ trades: [...(useStore.getState().backtests.find((x) => x.id === b.id)?.trades ?? []), t] });
          s.log("backtest_trade", 3, { detail: b.name });
        }}
        riskPct={s.plan.riskPerTradePct}
        accountSize={s.plan.accountSize}
      />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "stats", label: "Statistics" }, { id: "rules", label: "Strategy rules" }, { id: "notes", label: "Notes & screenshots" }]} />
      {tab === "stats" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2" title="Performance (R-multiples)">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Trades" value={stats.count} sub={`${stats.wins}W / ${stats.losses}L`} />
              <Stat label="Win rate" value={fmtPct(stats.count ? stats.winRate : null)} sub={stats.count ? `95% CI ${fmtPct(ci.low)}–${fmtPct(ci.high)}` : undefined} tip="Wilson score interval: the plausible range of the true win rate given this sample." />
              <Stat label="Expectancy" value={stats.expectancyR !== null ? `${stats.expectancyR.toFixed(2)}R` : "—"} />
              <Stat label="Profit factor" value={stats.profitFactor !== null ? stats.profitFactor.toFixed(2) : "—"} />
              <Stat label="Total" value={`${stats.totalPnl >= 0 ? "+" : ""}${stats.totalPnl.toFixed(2)}R`} tone={stats.totalPnl >= 0 ? "emerald" : "bear"} />
              <Stat label="Max drawdown" value={`${stats.maxDrawdown.toFixed(2)}R`} />
              <Stat label="Losing streak" value={stats.longestLosingStreak} />
              <Stat label="Avg win / loss" value={stats.count ? `${stats.avgWin.toFixed(2)} / ${stats.avgLoss.toFixed(2)}` : "—"} />
            </div>
            {b.trades.length > 0 && (
              <div className="mt-5">
                <EquityCurve data={curve} height={200} baseline={0} />
              </div>
            )}
          </Card>
          <div className="space-y-4">
            <Card title="Sample size">
              <Progress value={Math.min(100, stats.count)} tone={stats.count >= 100 ? "emerald" : stats.count >= 30 ? "electric" : "amber"} />
              <div className="mt-1.5 flex justify-between text-[10px] text-faint">
                <span>0</span>
                <span>30</span>
                <span>50</span>
                <span>100+</span>
              </div>
              <p className={cn("mt-3 text-sm leading-relaxed", verdict.level === "promising" ? "text-emerald" : verdict.level === "negative" ? "text-bear" : "text-muted")}>{verdict.text}</p>
            </Card>
            <Card title="Before trusting any result">
              <ul className="space-y-1.5 text-xs text-muted">
                <li>• Were the rules written down before you started?</li>
                <li>• Did you take EVERY valid signal, including the ugly ones?</li>
                <li>• Are costs included?</li>
                <li>• Does the out-of-sample segment agree with in-sample?</li>
                <li>• Would a different market or period break it?</li>
              </ul>
            </Card>
          </div>
        </div>
      )}
      {tab === "rules" && strat && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title={<span className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-emerald" />Rules to apply on every candle</span>}>
            <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted">
              {strat.steps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
            <div className="label mb-2 mt-5">Checklist</div>
            <ul className="space-y-1 text-sm text-muted">
              {strat.checklist.map((x) => (
                <li key={x}>☐ {x}</li>
              ))}
            </ul>
          </Card>
          <Card title={<span className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-electric" />Backtesting exercise</span>}>
            <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted">
              {strat.backtestExercise.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
            <div className="mt-4">
              <Notice tone="amber">{strat.evidenceNote}</Notice>
            </div>
          </Card>
        </div>
      )}
      {tab === "notes" && (
        <Card title="Session notes">
          <textarea className="input min-h-[140px]" placeholder="Observations, rule ambiguities, conditions where the strategy struggled…" defaultValue={b.notes} onBlur={(e) => update({ notes: e.target.value })} />
          <div className="mt-4 flex flex-wrap gap-3">
            {(b.screenshots ?? []).map((src, i) => (
              <div key={i} className="group relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Screenshot ${i + 1}`} className="h-28 rounded-lg border border-line object-cover" />
                <button onClick={() => update({ screenshots: (b.screenshots ?? []).filter((_, k) => k !== i) })} className="absolute right-1 top-1 hidden rounded bg-black/70 p-1 text-white group-hover:block" aria-label="Remove screenshot">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <label className="flex h-28 w-40 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-xs text-muted hover:text-ink">
              <ImagePlus className="h-5 w-5" /> Add screenshot
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await compressImage(f);
                  update({ screenshots: [...(b.screenshots ?? []), url] });
                }}
              />
            </label>
          </div>
          <p className="mt-2 text-[11px] text-faint">Screenshots are compressed and stored in your browser (and in your cloud backup if sync is on).</p>
        </Card>
      )}
    </div>
  );
}
