"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, FlaskConical } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, Notice, Tabs } from "@/components/ui";
import { mulberry32 } from "@/lib/market/rng";
import { col, Explain, Formula, money, num, NumInput, pct, Range, Result, tooltipStyle } from "./shared";

const axis = { tick: { fill: col("faint"), fontSize: 10 }, tickLine: false, axisLine: false } as const;

/* ---------------- Expectancy ---------------- */
function simulate(p: number, w: number, l: number, runs = 2000, n = 100, seed = 7) {
  const rnd = mulberry32(seed);
  const totals: number[] = [];
  let streakSum = 0;
  let ddSum = 0;
  for (let r = 0; r < runs; r++) {
    let t = 0,
      peak = 0,
      dd = 0,
      streak = 0,
      maxStreak = 0;
    for (let i = 0; i < n; i++) {
      if (rnd() < p) {
        t += w;
        streak = 0;
      } else {
        t -= l;
        streak++;
        if (streak > maxStreak) maxStreak = streak;
      }
      if (t > peak) peak = t;
      if (peak - t > dd) dd = peak - t;
    }
    totals.push(t);
    streakSum += maxStreak;
    ddSum += dd;
  }
  totals.sort((a, b) => a - b);
  const q = (x: number) => totals[Math.min(totals.length - 1, Math.floor(x * totals.length))];
  const min = totals[0],
    max = totals[totals.length - 1];
  const bins = 24;
  const width = Math.max((max - min) / bins, 1e-9);
  const hist = Array.from({ length: bins }, (_, i) => ({ x: min + (i + 0.5) * width, n: 0 }));
  for (const t of totals) hist[Math.min(bins - 1, Math.floor((t - min) / width))].n++;
  return { p5: q(0.05), p50: q(0.5), p95: q(0.95), loseProb: totals.filter((t) => t < 0).length / runs, avgStreak: streakSum / runs, avgDD: ddSum / runs, hist };
}

export function Expectancy() {
  const [wr, setWr] = useState(45);
  const [w, setW] = useState(2);
  const [l, setL] = useState(1);
  const p = wr / 100;
  const ok = p >= 0 && p <= 1 && w > 0 && l > 0;
  const e = ok ? p * w - (1 - p) * l : NaN;
  const sim = useMemo(() => (ok ? simulate(p, w, l) : null), [ok, p, w, l]);
  return (
    <Card title="Expectancy" subtitle="Average result per trade, in R (multiples of the amount risked)" glow="violet">
      <div className="grid grid-cols-3 gap-2">
        <NumInput label="Win rate" value={wr} onChange={setWr} suffix="%" min={0} max={100} />
        <NumInput label="Avg win" value={w} onChange={setW} suffix="R" min={0} step={0.1} />
        <NumInput label="Avg loss" value={l} onChange={setL} suffix="R" min={0} step={0.1} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Result big label="E[R] per trade" value={ok ? `${e >= 0 ? "+" : ""}${num(e, 2)}R` : "—"} tone={!ok ? "muted" : e > 0 ? "emerald" : "bear"} sub={ok ? `≈ ${e >= 0 ? "+" : ""}${num(e * 100, 0)}R expected over 100 trades` : undefined} />
        <Result label="Losing 100-trade runs" value={sim ? pct(sim.loseProb, 1) : "—"} tone={sim && sim.loseProb > 0.2 ? "amber" : "electric"} sub="Share of simulations ending below 0R" />
      </div>
      {sim && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="label flex items-center gap-1.5">
              <FlaskConical className="h-3 w-3" /> 2,000 simulated runs of 100 trades
            </span>
            <Badge tone="violet">Simulation</Badge>
          </div>
          <div className="mt-2 h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sim.hist} margin={{ top: 4, right: 4, left: -26, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={col("line", 0.5)} />
                <XAxis dataKey="x" {...axis} tickFormatter={(v: number) => `${v.toFixed(0)}R`} interval="preserveStartEnd" minTickGap={24} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip {...tooltipStyle} cursor={{ fill: col("line", 0.3) }} formatter={(v: number) => [v, "Runs"]} labelFormatter={(v: number) => `≈ ${v.toFixed(1)}R total`} />
                <Bar dataKey="n" radius={[3, 3, 0, 0]}>
                  {sim.hist.map((b, i) => (
                    <Cell key={i} fill={b.x >= 0 ? col("emerald", 0.8) : col("bear", 0.8)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-panel-2 px-2 py-1.5">
              <div className="text-faint">Worst 5%</div>
              <div className="font-mono text-sm tabular-nums text-ink">{num(sim.p5, 1)}R</div>
            </div>
            <div className="rounded-lg bg-panel-2 px-2 py-1.5">
              <div className="text-faint">Median</div>
              <div className="font-mono text-sm tabular-nums text-ink">{num(sim.p50, 1)}R</div>
            </div>
            <div className="rounded-lg bg-panel-2 px-2 py-1.5">
              <div className="text-faint">Best 5%</div>
              <div className="font-mono text-sm tabular-nums text-ink">{num(sim.p95, 1)}R</div>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Typical longest losing streak in 100 trades: <span className="text-ink">{num(sim.avgStreak, 1)}</span>. Typical deepest drawdown: <span className="text-ink">{num(sim.avgDD, 1)}R</span>. Plan for these before they happen.
          </p>
        </>
      )}
      <Explain>
        <Formula>E[R] = win% × avg win − loss% × avg loss</Formula>. The simulation assumes your inputs are exactly right and trades are independent. Real win rates estimated from a few dozen trades carry large error, and costs reduce E[R]. Even a genuinely positive edge produces losing stretches.
      </Explain>
    </Card>
  );
}

/* ---------------- Break-even win rate ---------------- */
export function BreakEven() {
  const [r, setR] = useState(2);
  const be = 1 / (1 + r);
  const data = useMemo(() => Array.from({ length: 39 }, (_, i) => {
    const x = 0.25 + i * 0.125;
    return { r: x, be: 100 / (1 + x) };
  }), []);
  return (
    <Card title="Break-even win rate" subtitle="The minimum win rate at which a given R:R stops losing money, before costs">
      <Range label="Reward : risk" value={r} onChange={setR} min={0.25} max={5} step={0.05} format={(v) => `${v.toFixed(2)} : 1`} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Result big label="Break-even win rate" value={pct(be, 1)} tone="electric" />
        <Result label="You can lose" value={`${num((1 - be) / be, 2)} trades`} sub="for every winner and still break even" tone="muted" />
      </div>
      <div className="mt-3 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="be-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={col("electric")} stopOpacity={0.3} />
                <stop offset="100%" stopColor={col("electric")} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={col("line", 0.5)} />
            <XAxis dataKey="r" type="number" domain={[0.25, 5]} ticks={[0.5, 1, 2, 3, 4, 5]} {...axis} tickFormatter={(v: number) => `${v}R`} />
            <YAxis {...axis} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v.toFixed(1)}%`, "Break-even"]} labelFormatter={(v: number) => `R:R 1:${Number(v).toFixed(2)}`} />
            <Area type="monotone" dataKey="be" stroke={col("electric")} strokeWidth={2} fill="url(#be-fill)" />
            <ReferenceDot x={r} y={be * 100} r={5} fill={col("emerald")} stroke={col("bg")} strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <Explain>
        <Formula>break-even = 1 ÷ (1 + R)</Formula>. At 1:1 you must win 50%; at 1:3, 25%. Spreads and commission push the real break-even higher, especially on short-term trades with tight stops.
      </Explain>
    </Card>
  );
}

/* ---------------- Drawdown recovery ---------------- */
export function DrawdownRecovery() {
  const [d, setD] = useState(25);
  const need = d / (100 - d);
  const data = useMemo(() => Array.from({ length: 81 }, (_, i) => ({ d: i, g: (i / (100 - i)) * 100 })), []);
  const marks = [10, 20, 50];
  return (
    <Card title="Drawdown recovery" subtitle="Losses are asymmetric: the deeper the hole, the harder the climb">
      <Range label="Drawdown" value={d} onChange={setD} min={1} max={90} step={1} format={(v) => `−${v}%`} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Result big label="Gain needed to recover" value={`+${num(need * 100, 1)}%`} tone={d >= 50 ? "bear" : d >= 20 ? "amber" : "emerald"} />
        <Result label="At +2% a month" value={`${Math.ceil(Math.log(1 / (1 - d / 100)) / Math.log(1.02))} months`} sub="Illustration only" tone="muted" />
      </div>
      <div className="mt-3 h-44">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
            <defs>
              <linearGradient id="dd-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={col("bear")} stopOpacity={0.35} />
                <stop offset="100%" stopColor={col("bear")} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={col("line", 0.5)} />
            <XAxis dataKey="d" type="number" domain={[0, 80]} ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80]} {...axis} tickFormatter={(v: number) => `−${v}%`} />
            <YAxis {...axis} domain={[0, 400]} ticks={[0, 100, 200, 300, 400]} tickFormatter={(v: number) => `${v}%`} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => [`+${v.toFixed(1)}%`, "Gain needed"]} labelFormatter={(v: number) => `Drawdown −${v}%`} />
            <Area type="monotone" dataKey="g" stroke={col("bear")} strokeWidth={2} fill="url(#dd-fill)" />
            {marks.map((m) => (
              <ReferenceDot key={m} x={m} y={(m / (100 - m)) * 100} r={4} fill={col("amber")} stroke={col("bg")} strokeWidth={2} />
            ))}
            {d <= 80 && <ReferenceLine x={d} stroke={col("emerald")} strokeDasharray="3 3" />}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {marks.map((m) => (
          <span key={m} className="inline-flex items-center gap-1.5 rounded-md border border-amber/25 bg-amber/10 px-2 py-0.5 font-mono text-[11px] tabular-nums text-amber">
            −{m}% → +{num((m / (100 - m)) * 100, 1)}%
          </span>
        ))}
      </div>
      <Explain>
        <Formula>gain needed = d ÷ (1 − d)</Formula>. A 10% loss needs +11.1%, 20% needs +25%, 50% needs +100%. This is why capital preservation comes before returns.
      </Explain>
    </Card>
  );
}

/* ---------------- Compounding scenarios ---------------- */
export function Compounding({ cur, defaults }: { cur: string; defaults: { account: number; riskPct: number } }) {
  const [start, setStart] = useState(defaults.account);
  const [risk, setRisk] = useState(Math.max(0.25, defaults.riskPct));
  const [wr, setWr] = useState(45);
  const [rw, setRw] = useState(2);
  const [n, setN] = useState(200);
  const [view, setView] = useState<"growth" | "drawdown">("growth");
  const r = risk / 100;
  const p = wr / 100;
  const valid = start > 0 && r > 0 && r < 1 && p >= 0 && p <= 1 && rw > 0 && n >= 1 && n <= 2000;

  const growth = useMemo(() => {
    if (!valid) return [];
    const runs = 600;
    const rnd = mulberry32(11);
    const steps = Math.min(n, 2000);
    const every = Math.max(1, Math.floor(steps / 100));
    const cols: number[][] = [];
    for (let k = 0; k < runs; k++) {
      let eq = start;
      const row: number[] = [start];
      for (let i = 1; i <= steps; i++) {
        eq *= rnd() < p ? 1 + r * rw : 1 - r;
        if (i % every === 0 || i === steps) row.push(eq);
      }
      cols.push(row);
    }
    const len = cols[0].length;
    const out = [];
    for (let j = 0; j < len; j++) {
      const v = cols.map((c) => c[j]).sort((a, b) => a - b);
      out.push({ i: j === len - 1 ? steps : j * every, p5: v[Math.floor(0.05 * runs)], p50: v[Math.floor(0.5 * runs)], p95: v[Math.floor(0.95 * runs)] });
    }
    return out;
  }, [valid, start, r, p, rw, n]);

  const ddPaths = useMemo(
    () =>
      Array.from({ length: 21 }, (_, k) => ({
        k,
        "0.5%": 100 * Math.pow(0.995, k),
        "1%": 100 * Math.pow(0.99, k),
        "2%": 100 * Math.pow(0.98, k),
        "5%": 100 * Math.pow(0.95, k),
        ...(valid && ![0.5, 1, 2, 5].includes(risk) ? { [`${risk}% (yours)`]: 100 * Math.pow(1 - r, k) } : {}),
      })),
    [valid, risk, r],
  );
  const g = valid ? p * Math.log(1 + r * rw) + (1 - p) * Math.log(1 - r) : NaN;
  const last = growth[growth.length - 1];

  return (
    <Card title="Compounding scenarios" subtitle="Fixed-fractional sizing: risk a fixed % of the current balance on every trade" glow="electric">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <NumInput label="Start" value={start} onChange={setStart} prefix={cur} min={0} className="col-span-2 sm:col-span-1" />
        <NumInput label="Risk/trade" value={risk} onChange={setRisk} suffix="%" min={0} max={100} step={0.25} />
        <NumInput label="Win rate" value={wr} onChange={setWr} suffix="%" min={0} max={100} />
        <NumInput label="Avg win" value={rw} onChange={setRw} suffix="R" min={0} step={0.1} />
        <NumInput label="Trades" value={n} onChange={setN} min={1} max={2000} step={1} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          size="sm"
          value={view}
          onChange={setView}
          tabs={[
            { id: "growth", label: "Growth range" },
            { id: "drawdown", label: "Losing-streak paths" },
          ]}
        />
        {valid && view === "growth" && <Badge tone={g > 0 ? "emerald" : "bear"}>Median growth per trade {g > 0 ? "+" : ""}{num((Math.exp(g) - 1) * 100, 3)}%</Badge>}
      </div>

      {view === "growth" ? (
        valid ? (
          <>
            <div className="mt-3 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growth} margin={{ top: 6, right: 8, left: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={col("line", 0.5)} />
                  <XAxis dataKey="i" {...axis} />
                  <YAxis {...axis} width={58} scale="log" domain={["auto", "auto"]} allowDataOverflow tickFormatter={(v: number) => (v >= 10000 ? `${(v / 1000).toFixed(0)}k` : v.toFixed(0))} />
                  <Tooltip {...tooltipStyle} formatter={(v: number, name: string) => [money(v, cur, 0), name]} labelFormatter={(v) => `After trade ${v}`} />
                  <Legend wrapperStyle={{ fontSize: 11, color: col("muted") }} iconType="plainline" />
                  <ReferenceLine y={start} stroke={col("faint")} strokeDasharray="4 4" />
                  <Line dataKey="p95" name="Best 5%" stroke={col("emerald")} strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                  <Line dataKey="p50" name="Median" stroke={col("electric")} strokeWidth={2.2} dot={false} />
                  <Line dataKey="p5" name="Worst 5%" stroke={col("bear")} strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {last && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Result label="Worst 5%" value={money(last.p5, cur, 0)} tone="bear" />
                <Result label="Median" value={money(last.p50, cur, 0)} tone="electric" />
                <Result label="Best 5%" value={money(last.p95, cur, 0)} tone="emerald" />
              </div>
            )}
          </>
        ) : (
          <p className="mt-4 text-xs text-amber">Check the inputs (risk must be between 0 and 100%, trades up to 2,000).</p>
        )
      ) : (
        <>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ddPaths} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={col("line", 0.5)} />
                <XAxis dataKey="k" {...axis} tickFormatter={(v: number) => `${v}L`} />
                <YAxis {...axis} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip {...tooltipStyle} formatter={(v: number, name: string) => [`${v.toFixed(1)}% of start`, `Risk ${name}`]} labelFormatter={(v) => `${v} consecutive losses`} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconType="plainline" />
                <Line dataKey="0.5%" stroke={col("emerald")} strokeWidth={2} dot={false} />
                <Line dataKey="1%" stroke={col("electric")} strokeWidth={2} dot={false} />
                <Line dataKey="2%" stroke={col("amber")} strokeWidth={2} dot={false} />
                <Line dataKey="5%" stroke={col("bear")} strokeWidth={2} dot={false} />
                {valid && ![0.5, 1, 2, 5].includes(risk) && <Line dataKey={`${risk}% (yours)`} stroke={col("violet")} strokeWidth={2} strokeDasharray="5 3" dot={false} />}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-muted">
            After 10 straight losses: 0.5% risk leaves {num(100 * Math.pow(0.995, 10), 1)}%, 1% leaves {num(100 * Math.pow(0.99, 10), 1)}%, 2% leaves {num(100 * Math.pow(0.98, 10), 1)}%, 5% leaves {num(100 * Math.pow(0.95, 10), 1)}% of the account.
          </p>
        </>
      )}
      <div className="mt-4">
        <Notice tone="violet" icon={<AlertTriangle className="h-4 w-4" />} title="Maths illustrations, not projections">
          These curves assume a fixed, known win rate and reward, independent trades, no costs and no behavioural mistakes. None of those hold in real trading. Use them to understand how risk size shapes outcomes, never as a forecast of what you will earn.
        </Notice>
      </div>
      <Explain>
        <Formula>median growth per trade = (1 + r·R)^p × (1 − r)^(1−p)</Formula>. Fixed-fractional sizing shrinks positions after losses and grows them after wins. Beyond a point, higher risk <em>lowers</em> median growth because drawdowns compound faster than gains.
      </Explain>
    </Card>
  );
}
