"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDown, ArrowUp, ArrowUpDown, BookOpen, Brain, CalendarDays, Check, ClipboardCopy, Clock, FlaskConical, GraduationCap, ListChecks, Scale, Search, Sparkles, Target, TrendingDown, TrendingUp, Trophy, Zap } from "lucide-react";
import { useStore } from "@/store";
import type { AppState, JournalTrade } from "@/store/types";
import type { SkillKey } from "@/types/content";
import { Badge, Button, Card, cn, Empty, fmtMoney, fmtPct, Notice, PageHeader, Progress, Select, Stat, Tabs, type Tone } from "@/components/ui";
import { ActivityBars, EquityCurve, SkillRadar } from "@/components/charts/Charts";
import { CONCEPTS, STRATEGY_MAP } from "@/lib/content";
import { LEVELS } from "@/lib/content/syllabus";
import { conceptStatus, lastNDays, masteryOf, nextLesson, periodReport, skillScores, SKILL_LABELS, todayKey, totalMinutes, weakConcepts, type ConceptStatus } from "@/lib/engine/learning";
import { computeStats, equityCurve, evidenceVerdict, winRateInterval } from "@/lib/engine/stats";

type TabId = "overview" | "concepts" | "trading" | "reports";
const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "concepts", label: "Concepts" },
  { id: "trading", label: "Trading" },
  { id: "reports", label: "Reports" },
];

export default function AnalyticsPage() {
  return (
    <Suspense fallback={null}>
      <Analytics />
    </Suspense>
  );
}

function Analytics() {
  const params = useSearchParams();
  const initial = (TABS.find((t) => t.id === params.get("tab"))?.id ?? "overview") as TabId;
  const [tab, setTab] = useState<TabId>(initial);
  useEffect(() => setTab(initial), [initial]);
  const change = (t: TabId) => {
    setTab(t);
    const url = new URL(window.location.href);
    if (t === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", t);
    window.history.replaceState(null, "", url.toString());
  };
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Track" title="Performance Analytics" subtitle="Every figure here comes from what you have actually done in the app. Where there is not enough data, it says so rather than guessing." actions={<Tabs value={tab} onChange={change} tabs={TABS} />} />
      {tab === "overview" && <Overview />}
      {tab === "concepts" && <Concepts />}
      {tab === "trading" && <Trading />}
      {tab === "reports" && <Reports />}
    </div>
  );
}

/* ====================================================================== */
/* Overview                                                               */
/* ====================================================================== */

const col = (v: string, a = 1) => `rgb(var(--${v}) / ${a})`;
const dayLabel = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Overview() {
  const s = useStore();
  const tz = s.profile.timezone;

  const d = useMemo(() => {
    const days = lastNDays(30, tz);
    const byDay = new Map<string, AppState["activity"]>();
    for (const a of s.activity) {
      const k = todayKey(new Date(a.t), tz);
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k)!.push(a);
    }
    // 7-day rolling accuracy, so single-question days don't swing the line wildly
    const roll = (i: number, f: (a: AppState["activity"][number]) => boolean) => {
      let n = 0;
      let c = 0;
      for (let k = Math.max(0, i - 6); k <= i; k++)
        for (const a of byDay.get(days[k]) ?? [])
          if (f(a) && typeof a.correct === "boolean") {
            n++;
            if (a.correct) c++;
          }
      return n ? Math.round((100 * c) / n) : null;
    };
    const trend = days.map((day, i) => ({
      label: dayLabel(day),
      Quiz: roll(i, (a) => a.type === "quiz_answer"),
      Chart: roll(i, (a) => a.type === "practice" && a.mode === "identify"),
      Prediction: roll(i, (a) => a.type === "practice" && a.mode === "predict"),
    }));
    const minutes = days.map((day) => ({ label: dayLabel(day), minutes: s.studyLog[day] ?? 0 }));
    // XP per ISO-ish week (Monday start), last 12 weeks
    const weeks: { label: string; xp: number }[] = [];
    const now = new Date();
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    for (let w = 11; w >= 0; w--) {
      const start = new Date(monday.getTime() - w * 7 * 86400000);
      const end = start.getTime() + 7 * 86400000;
      weeks.push({ label: start.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), xp: s.activity.filter((a) => +new Date(a.t) >= start.getTime() && +new Date(a.t) < end).reduce((x, a) => x + a.xp, 0) });
    }
    const skills = skillScores(s);
    const graded = s.activity.filter((a) => typeof a.correct === "boolean");
    return {
      trend,
      hasTrend: trend.some((t) => t.Quiz !== null || t.Chart !== null || t.Prediction !== null),
      minutes,
      weeks,
      skills: (Object.keys(SKILL_LABELS) as SkillKey[]).map((k) => ({ skill: SKILL_LABELS[k], value: skills[k] })),
      skillList: (Object.keys(SKILL_LABELS) as SkillKey[]).map((k) => ({ k, label: SKILL_LABELS[k], v: skills[k] })).sort((a, b) => b.v - a.v),
      totals: {
        xp: s.xp,
        minutes: totalMinutes(s),
        read: CONCEPTS.filter((c) => s.concepts[c.id]?.read).length,
        answers: s.activity.filter((a) => a.type === "quiz_answer").length,
        graded: graded.length,
        correct: graded.filter((a) => a.correct).length,
        practice: s.practice.length,
        exams: s.exams.length,
        examsPassed: s.exams.filter((e) => e.passed).length,
        trades: s.journal.length,
        notes: s.notes.length,
        activeDays: new Set(s.activity.map((a) => todayKey(new Date(a.t), tz))).size,
        mastered: CONCEPTS.filter((c) => conceptStatus(s.concepts[c.id]) === "mastered").length,
        mistakesOpen: s.mistakes.filter((m) => !m.resolved).length,
        mistakesResolved: s.mistakes.filter((m) => m.resolved).length,
      },
    };
  }, [s, tz]);

  const t = d.totals;
  const hasSkills = d.skills.some((x) => x.value > 0);
  const minutes30 = d.minutes.reduce((a, b) => a + b.minutes, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Tile icon={<Zap className="h-3.5 w-3.5 text-violet" />} label="Total XP" value={t.xp.toLocaleString("en-GB")} sub={`${t.activeDays} active day${t.activeDays === 1 ? "" : "s"}`} />
        <Tile icon={<Clock className="h-3.5 w-3.5 text-electric" />} label="Study time" value={`${(t.minutes / 60).toFixed(1)} h`} sub={`${minutes30} min in 30 days`} />
        <Tile icon={<BookOpen className="h-3.5 w-3.5 text-emerald" />} label="Lessons read" value={`${t.read}/${CONCEPTS.length}`} sub={`${t.mastered} mastered`} />
        <Tile icon={<Target className="h-3.5 w-3.5 text-amber" />} label="Graded answers" value={t.graded.toLocaleString("en-GB")} sub={t.graded ? `${fmtPct(t.correct / t.graded)} correct overall` : "None yet"} />
        <Tile icon={<GraduationCap className="h-3.5 w-3.5 text-emerald" />} label="Practice" value={t.practice.toLocaleString("en-GB")} sub={`${t.exams} exam${t.exams === 1 ? "" : "s"} · ${t.examsPassed} passed`} />
        <Tile icon={<ListChecks className="h-3.5 w-3.5 text-bear" />} label="Mistakes" value={`${t.mistakesOpen} open`} sub={`${t.mistakesResolved} resolved`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-2" title="Skill radar" subtitle="Demonstrated mastery per skill, 0–100">
          {hasSkills ? (
            <>
              <SkillRadar data={d.skills} height={260} />
              <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
                {d.skillList.map((x) => (
                  <li key={x.k} className="min-w-0">
                    <div className="mb-1 flex justify-between gap-2 text-[11px]">
                      <span className="truncate text-muted">{x.label}</span>
                      <span className="tabular-nums text-ink">{x.v}</span>
                    </div>
                    <Progress value={x.v} height={4} tone={x.v >= 70 ? "emerald" : x.v >= 40 ? "electric" : "amber"} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Empty icon={<Brain className="h-7 w-7" />} title="No skills demonstrated yet" body="The radar is built from graded quiz answers and chart exercises. Reading a lesson alone does not move it." action={<Button size="sm" variant="primary" href="/challenges">Take a quiz</Button>} />
          )}
        </Card>
        <Card className="xl:col-span-3" title="Accuracy trend" subtitle="Last 30 days · 7-day rolling accuracy, so one answer does not swing the line">
          {d.hasTrend ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={d.trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={col("line", 0.5)} />
                <XAxis dataKey="label" tick={{ fill: col("faint"), fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
                <YAxis domain={[0, 100]} tick={{ fill: col("faint"), fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ background: "rgb(var(--panel))", border: "1px solid rgb(var(--line))", borderRadius: 10, fontSize: 12 }} labelStyle={{ color: "rgb(var(--muted))" }} formatter={(v: number, n: string) => [`${v}%`, n]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: "rgb(var(--muted))" }} />
                <Line type="monotone" dataKey="Quiz" stroke={col("emerald")} strokeWidth={2} dot={false} connectNulls />
                <Line type="monotone" dataKey="Chart" stroke={col("electric")} strokeWidth={2} dot={false} connectNulls />
                <Line type="monotone" dataKey="Prediction" stroke={col("violet")} strokeWidth={2} dot={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Empty icon={<TrendingUp className="h-7 w-7" />} title="No graded answers in the last 30 days" body="Quiz answers, chart identification and direction calls will be plotted here." />
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Study minutes per day" subtitle={`Last 30 days · ${minutes30} minutes of active study`}>
          {minutes30 ? <ActivityBars data={d.minutes} dataKey="minutes" color="electric" label="Minutes" height={200} /> : <Empty title="No study time recorded in the last 30 days" body="Time is counted automatically while you work through lessons and practice." />}
        </Card>
        <Card title="XP per week" subtitle="Last 12 weeks, weeks starting Monday">
          {d.weeks.some((w) => w.xp > 0) ? <ActivityBars data={d.weeks} dataKey="xp" color="violet" label="XP" height={200} /> : <Empty title="No XP earned yet" body="XP comes from studying, practising and disciplined journaling. Never from profits." />}
        </Card>
      </div>
    </div>
  );
}

function Tile({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub: string }) {
  return (
    <div className="card p-4">
      <Stat icon={icon} label={label} value={<span className="text-xl sm:text-2xl">{value}</span>} sub={sub} />
    </div>
  );
}

/* ====================================================================== */
/* Concepts                                                               */
/* ====================================================================== */

const STATUS_TONE: Record<ConceptStatus, Tone> = { new: "muted", studying: "electric", weak: "bear", proficient: "violet", mastered: "emerald" };
const STATUS_ORDER: ConceptStatus[] = ["weak", "new", "studying", "proficient", "mastered"];
type SortKey = "order" | "title" | "level" | "status" | "mastery" | "attempts" | "accuracy" | "lastSeen";

function relTime(iso: string | null) {
  if (!iso) return "Never";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function Concepts() {
  const conceptsState = useStore((s) => s.concepts);
  const [level, setLevel] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "order", dir: 1 });

  const rows = useMemo(
    () =>
      CONCEPTS.map((c, i) => {
        const st = conceptsState[c.id];
        return { c, i, st, status: conceptStatus(st), mastery: masteryOf(st), attempts: st?.attempts ?? 0, accuracy: st && st.attempts ? st.correct / st.attempts : null, lastSeen: st?.lastSeen ?? st?.readAt ?? null };
      }),
    [conceptsState],
  );
  const counts = useMemo(() => Object.fromEntries(STATUS_ORDER.map((k) => [k, rows.filter((r) => r.status === k).length])) as Record<ConceptStatus, number>, [rows]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = rows.filter((r) => (!level || String(r.c.level) === level) && (!status || r.status === status) && (!term || r.c.title.toLowerCase().includes(term) || r.c.module.toLowerCase().includes(term)));
    const val = (r: (typeof rows)[number]): number | string => {
      switch (sort.key) {
        case "title":
          return r.c.title;
        case "level":
          return r.c.level * 1000 + r.i;
        case "status":
          return STATUS_ORDER.indexOf(r.status);
        case "mastery":
          return r.mastery;
        case "attempts":
          return r.attempts;
        case "accuracy":
          return r.accuracy ?? -1;
        case "lastSeen":
          return r.lastSeen ?? "";
        default:
          return r.i;
      }
    };
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const cmp = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
      return (cmp || a.i - b.i) * sort.dir;
    });
  }, [rows, level, status, q, sort]);

  const th = (key: SortKey, label: string, className?: string) => {
    const active = sort.key === key;
    return (
      <th className={cn("pb-2 font-semibold", className)} aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button type="button" onClick={() => setSort((p) => ({ key, dir: p.key === key ? ((-p.dir) as 1 | -1) : key === "mastery" || key === "attempts" || key === "accuracy" || key === "lastSeen" ? -1 : 1 }))} className={cn("inline-flex items-center gap-1 uppercase tracking-wider hover:text-ink", active && "text-ink")}>
          {label}
          {active ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STATUS_ORDER.map((k) => (
          <button key={k} type="button" onClick={() => setStatus(status === k ? "" : k)} aria-pressed={status === k} className={cn("card card-hover p-4 text-left last:col-span-2 sm:last:col-span-1", status === k && "ring-1 ring-electric/50")}>
            <div className="label">{k}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="kpi">{counts[k]}</span>
              <span className="text-xs text-faint">/ {CONCEPTS.length}</span>
            </div>
            <Progress className="mt-2" value={(counts[k] / CONCEPTS.length) * 100} height={4} tone={k === "weak" ? "bear" : k === "mastered" ? "emerald" : k === "proficient" ? "violet" : k === "studying" ? "electric" : "amber"} />
          </button>
        ))}
      </div>

      <Card padded={false} title={`All concepts · ${shown.length}`} subtitle="Mastery needs at least 6 graded attempts with high recent accuracy and a passed lesson quiz. Click a column to sort.">
        <div className="grid grid-cols-2 gap-2 px-5 pb-4 sm:grid-cols-[1fr_180px_180px]">
          <label className="relative col-span-2 sm:col-span-1">
            <span className="sr-only">Search concepts</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input className="input pl-9" placeholder="Search concepts or modules" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <Select ariaLabel="Filter by level" value={level} onChange={setLevel} options={[{ value: "", label: "All levels" }, ...LEVELS.map((l) => ({ value: String(l.id), label: `Level ${l.id}: ${l.name}` }))]} />
          <Select ariaLabel="Filter by status" value={status} onChange={setStatus} options={[{ value: "", label: "All statuses" }, ...STATUS_ORDER.map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) }))]} />
        </div>
        <div className="overflow-x-auto border-t border-line scrollbar-thin">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-panel-2/50">
              <tr className="text-left text-[11px] text-faint [&>th]:px-3 [&>th]:pt-2.5 first:[&>th]:pl-5 last:[&>th]:pr-5">
                {th("order", "#", "w-10")}
                {th("title", "Concept")}
                {th("level", "Level")}
                {th("status", "Status")}
                {th("mastery", "Mastery", "w-40")}
                {th("attempts", "Attempts", "text-right")}
                {th("accuracy", "Accuracy", "text-right")}
                {th("lastSeen", "Last seen", "text-right")}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {shown.map((r) => (
                <tr key={r.c.id} className="transition hover:bg-panel-2/40 [&>td]:px-3 [&>td]:py-2.5 first:[&>td]:pl-5 last:[&>td]:pr-5">
                  <td className="tabular-nums text-faint">{r.i + 1}</td>
                  <td className="max-w-[300px]">
                    <Link prefetch={false} href={`/academy/${r.c.id}`} className="block truncate font-medium hover:text-emerald">
                      {r.c.title}
                    </Link>
                    <div className="truncate text-[11px] text-faint">{r.c.module}</div>
                  </td>
                  <td>
                    <Badge tone={(["emerald", "electric", "violet", "amber", "bear"] as const)[r.c.level - 1]}>L{r.c.level}</Badge>
                  </td>
                  <td>
                    <Badge tone={STATUS_TONE[r.status]} className="capitalize">
                      {r.status}
                    </Badge>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Progress value={r.mastery} height={5} className="flex-1" tone={r.mastery >= 80 ? "emerald" : r.mastery >= 60 ? "violet" : r.status === "weak" ? "bear" : "electric"} />
                      <span className="w-8 text-right text-xs tabular-nums text-muted">{r.mastery}</span>
                    </div>
                  </td>
                  <td className="text-right tabular-nums text-muted">{r.attempts}</td>
                  <td className="text-right tabular-nums text-muted">{fmtPct(r.accuracy)}</td>
                  <td className="whitespace-nowrap text-right text-xs text-muted">{relTime(r.lastSeen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && (
            <div className="p-5">
              <Empty title="No concepts match these filters" />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

/* ====================================================================== */
/* Trading                                                                */
/* ====================================================================== */

function Trading() {
  const journal = useStore((s) => s.journal);
  const backtests = useStore((s) => s.backtests);
  const plan = useStore((s) => s.plan);
  const currency = useStore((s) => s.profile.currency);

  const bt = useMemo(() => {
    const rows = backtests.map((b) => {
      const closed = b.trades.filter((t) => t.outcome !== "open");
      const rs = closed.map((t) => t.r);
      const totalR = rs.reduce((a, r) => a + r, 0);
      return { b, n: closed.length, totalR, expR: closed.length ? totalR / closed.length : null, win: closed.length ? closed.filter((t) => t.r > 0).length / closed.length : null };
    });
    const split = (k: "in-sample" | "out-of-sample") => {
      const list = rows.filter((r) => r.b.split === k);
      const n = list.reduce((a, r) => a + r.n, 0);
      const total = list.reduce((a, r) => a + r.totalR, 0);
      return { sessions: list.length, n, total, exp: n ? total / n : null };
    };
    return { rows, ins: split("in-sample"), oos: split("out-of-sample") };
  }, [backtests]);

  return (
    <div className="space-y-5">
      <Notice tone="electric" title="Two books, never mixed" icon={<Scale className="h-4 w-4" />}>
        Paper and real trades are measured separately. A strong paper record does not prove a live edge: execution, slippage and emotions change once real money is at risk.
      </Notice>
      <div className="grid gap-5 lg:grid-cols-2">
        <BookCard title="Simulated / paper" tone="electric" trades={journal.filter((t) => t.simulated)} start={plan.accountSize} currency={currency} />
        <BookCard title="Real (manually logged)" tone="violet" trades={journal.filter((t) => !t.simulated)} start={plan.accountSize} currency={currency} />
      </div>

      <Card title="Backtesting sessions" subtitle="Closed backtest trades only. Out-of-sample results are the more honest test." action={<Button size="sm" variant="ghost" href="/backtesting">Open backtesting</Button>} padded={false}>
        {bt.rows.length === 0 ? (
          <div className="px-5 pb-5">
            <Empty icon={<FlaskConical className="h-7 w-7" />} title="No backtest sessions yet" body="Backtest a strategy bar by bar, then split the data into in-sample and out-of-sample sessions to check the rules hold up." action={<Button size="sm" variant="primary" href="/backtesting">Start a backtest</Button>} />
          </div>
        ) : (
          <>
            <div className="grid gap-3 px-5 pb-4 sm:grid-cols-2">
              {(
                [
                  ["In-sample", bt.ins, "muted"],
                  ["Out-of-sample", bt.oos, "emerald"],
                ] as const
              ).map(([label, v, tone]) => (
                <div key={label} className="flex items-center justify-between rounded-xl border border-line bg-panel-2/60 px-4 py-3">
                  <div>
                    <Badge tone={tone}>{label}</Badge>
                    <div className="mt-1 text-xs text-muted">
                      {v.sessions} session{v.sessions === 1 ? "" : "s"} · {v.n} trades
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={cn("font-display text-xl font-semibold tabular-nums", v.total > 0 ? "text-bull" : v.total < 0 ? "text-bear" : "")}>{v.n ? `${v.total >= 0 ? "+" : ""}${v.total.toFixed(1)}R` : "—"}</div>
                    <div className="text-[11px] text-faint">{v.exp === null ? "no trades" : `${v.exp.toFixed(2)}R per trade`}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto border-t border-line scrollbar-thin">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-panel-2/50">
                  <tr className="text-left text-[11px] uppercase tracking-wider text-faint [&>th]:px-3 [&>th]:py-2.5 [&>th]:font-semibold first:[&>th]:pl-5 last:[&>th]:pr-5">
                    <th>Session</th>
                    <th>Strategy</th>
                    <th>Split</th>
                    <th className="text-right">Trades</th>
                    <th className="text-right">Win rate</th>
                    <th className="text-right">Total R</th>
                    <th className="text-right">Exp. R</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {bt.rows.map(({ b, n, totalR, expR, win }) => (
                    <tr key={b.id} className="[&>td]:px-3 [&>td]:py-2.5 first:[&>td]:pl-5 last:[&>td]:pr-5">
                      <td className="max-w-[220px]">
                        <div className="truncate font-medium">{b.name}</div>
                        <div className="truncate text-[11px] text-faint">
                          {b.dataLabel}
                          {b.synthetic && " · synthetic"}
                        </div>
                      </td>
                      <td className="max-w-[160px] truncate text-muted">{STRATEGY_MAP.get(b.strategyId)?.name ?? b.strategyId}</td>
                      <td>
                        <Badge tone={b.split === "out-of-sample" ? "emerald" : "muted"}>{b.split}</Badge>
                      </td>
                      <td className="text-right tabular-nums text-muted">{n}</td>
                      <td className="text-right tabular-nums text-muted">{fmtPct(win)}</td>
                      <td className={cn("text-right font-medium tabular-nums", totalR > 0 ? "text-bull" : totalR < 0 ? "text-bear" : "text-muted")}>{n ? `${totalR >= 0 ? "+" : ""}${totalR.toFixed(1)}R` : "—"}</td>
                      <td className="text-right tabular-nums text-muted">{expR === null ? "—" : `${expR.toFixed(2)}R`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function BookCard({ title, tone, trades, start, currency }: { title: string; tone: "electric" | "violet"; trades: JournalTrade[]; start: number; currency: "GBP" | "USD" | "EUR" }) {
  const closed = trades.filter((t) => t.result !== "open");
  const like = closed.map((t) => ({ date: t.date, pnl: t.pnl, r: t.rMultiple, followedPlan: t.followedPlan }));
  const st = computeStats(like, start);
  const rs = closed.map((t) => t.rMultiple).filter((r): r is number => typeof r === "number");
  const verdict = evidenceVerdict(st.count, st.expectancyR, rs);
  const ci = winRateInterval(st.wins, st.count);
  const money = (x: number) => fmtMoney(x, currency);
  return (
    <Card title={title} subtitle={`${closed.length} closed · ${trades.length - closed.length} open`} glow={tone} action={<Button size="sm" variant="ghost" href="/journal">Journal</Button>}>
      {closed.length === 0 ? (
        <Empty title="No closed trades in this book" body="Statistics appear once trades with a result are logged in the journal." />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
            <Stat label="Net P&L" value={<span className="text-xl">{money(st.totalPnl)}</span>} tone={st.totalPnl >= 0 ? "emerald" : "bear"} />
            <Stat label="Win rate" value={<span className="text-xl">{fmtPct(st.winRate)}</span>} sub={`${fmtPct(ci.low)}–${fmtPct(ci.high)}`} />
            <Stat label="Expectancy" value={<span className="text-xl">{st.expectancyR === null ? "—" : `${st.expectancyR.toFixed(2)}R`}</span>} sub={money(st.expectancy)} />
            <Stat label="Profit factor" value={<span className="text-xl">{st.profitFactor === null ? "∞" : st.profitFactor.toFixed(2)}</span>} />
            <Stat label="Avg win" value={<span className="text-base">{st.wins ? money(st.avgWin) : "—"}</span>} />
            <Stat label="Avg loss" value={<span className="text-base">{st.losses ? money(-st.avgLoss) : "—"}</span>} />
            <Stat label="Max DD" value={<span className="text-base">{money(-st.maxDrawdown)}</span>} />
            <Stat label="On plan" value={<span className="text-base">{fmtPct(st.ruleAdherence)}</span>} />
          </div>
          <EquityCurve data={equityCurve(like, start)} baseline={start} height={160} currency={currency === "GBP" ? "£" : currency === "EUR" ? "€" : "$"} />
          <p className={cn("rounded-lg border px-3 py-2 text-xs leading-relaxed", verdict.level === "insufficient" ? "border-amber/30 bg-amber/[.06] text-amber" : "border-line bg-panel-2/60 text-muted")}>{verdict.text}</p>
        </div>
      )}
    </Card>
  );
}

/* ====================================================================== */
/* Reports                                                                */
/* ====================================================================== */

type Report = ReturnType<typeof periodReport>;

function studyPlan(s: AppState, r: Report) {
  const plan: string[] = [];
  const weak = weakConcepts(s).slice(0, 2);
  for (const w of weak) plan.push(`Revise “${w.concept.title}” and retake its lesson quiz until you score at least 80%.`);
  for (const w of r.weakest.filter((x) => !weak.some((y) => y.concept.id === x.id)).slice(0, 2)) plan.push(`Practise “${w.title}”: ${Math.round(w.acc * 100)}% accuracy this week.`);
  const unread = CONCEPTS.filter((c) => !s.concepts[c.id]?.read).slice(0, 3);
  if (unread.length) plan.push(`New material: ${unread.map((c) => `“${c.title}”`).join(", ")}.`);
  else plan.push(`Deepen “${nextLesson(s).title}” with practice until it reaches mastered status.`);
  if (r.chart.n < 10) plan.push("Complete at least 10 chart-identification exercises in Chart Practice.");
  if (r.sim.count < 3) plan.push("Plan and journal at least 3 simulated trades, recording reason, emotion and mistakes for each.");
  const open = s.mistakes.filter((m) => !m.resolved).length;
  if (open) plan.push(`Work through ${Math.min(open, 10)} open item${open === 1 ? "" : "s"} in My Mistakes.`);
  plan.push(`Target ${s.profile.dailyMinutes * 5} minutes of focused study across at least 5 days.`);
  return plan;
}

function reportText(r: Report, kind: "Daily" | "Weekly", plan: string[] | null, currency: "GBP" | "USD" | "EUR") {
  const L: string[] = [];
  const pct = (a: { n: number; acc: number | null }) => (a.n ? `${fmtPct(a.acc)} (${a.n})` : "no data");
  L.push(`TradeMaster AI · ${kind} report · ${new Date().toLocaleDateString("en-GB", { dateStyle: "full" })}`);
  L.push("");
  L.push(`XP: ${r.xp}${kind === "Weekly" ? ` (previous week ${r.prevXp})` : ""} · Study: ${r.minutes} min · Lessons: ${r.conceptsLearned.length} · Practice sessions: ${r.practiceCount}`);
  L.push(`Quiz: ${pct(r.quiz)}${kind === "Weekly" ? ` vs ${pct(r.prevQuiz)} previous week` : ""} · Charts: ${pct(r.chart)} · Predictions: ${pct(r.prediction)}`);
  L.push("");
  L.push("What I learned:");
  L.push(...(r.conceptsLearned.length ? r.conceptsLearned.map((c) => `- ${c}`) : ["- No new lessons"]));
  L.push("Strongest:");
  L.push(...(r.strongest.length ? r.strongest.map((x) => `- ${x.title}: ${Math.round(x.acc * 100)}% (${x.n})`) : ["- Not enough graded answers"]));
  L.push("Needs work:");
  L.push(...(r.weakest.length ? r.weakest.map((x) => `- ${x.title}: ${Math.round(x.acc * 100)}% (${x.n})`) : ["- Nothing below 75% with enough answers"]));
  L.push("Mistakes:");
  L.push(...(r.mistakes.length ? r.mistakes.slice(0, 8).map((m) => `- [${m.category}] ${m.title}${m.count > 1 ? ` (×${m.count})` : ""}`) : ["- None recorded"]));
  if (kind === "Weekly") {
    L.push("");
    L.push(`Simulated trading: ${r.sim.count ? `${r.sim.count} closed, win rate ${fmtPct(r.sim.winRate)}, ${r.sim.expectancyR === null ? "" : `${r.sim.expectancyR.toFixed(2)}R per trade, `}net ${fmtMoney(r.sim.totalPnl, currency)}` : "no closed simulated trades"}`);
    L.push(`Discipline: plan adherence ${fmtPct(r.planAdherence)} over ${r.trades} trade(s); ${r.noTrades} deliberate no-trade decision(s)`);
  }
  L.push("");
  L.push(kind === "Daily" ? "Tomorrow:" : "Next week:");
  L.push(...(plan ?? r.tomorrow).map((t) => `- ${t}`));
  return L.join("\n");
}

function Reports() {
  const s = useStore();
  const [kind, setKind] = useState<"daily" | "weekly">("daily");
  const [copied, setCopied] = useState(false);
  const r = useMemo(() => periodReport(s, kind === "daily" ? 1 : 7), [s, kind]);
  const plan = useMemo(() => (kind === "weekly" ? studyPlan(s, r) : null), [s, r, kind]);
  const empty = r.xp === 0 && r.minutes === 0 && r.conceptsLearned.length === 0 && r.trades === 0 && r.mistakes.length === 0;
  const isWeekly = kind === "weekly";
  const label = isWeekly ? "Weekly" : "Daily";
  const range = isWeekly ? `${new Date(Date.now() - 6 * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  async function copy() {
    const text = reportText(r, label, plan, s.profile.currency);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const xpDelta = r.xp - r.prevXp;
  const quizDelta = r.quiz.acc !== null && r.prevQuiz.acc !== null ? r.quiz.acc - r.prevQuiz.acc : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={kind} onChange={setKind} tabs={[{ id: "daily", label: "Daily report" }, { id: "weekly", label: "Weekly report" }]} />
        <Button variant="outline" onClick={copy} disabled={empty} aria-live="polite">
          {copied ? <Check className="h-4 w-4 text-emerald" /> : <ClipboardCopy className="h-4 w-4" />} {copied ? "Copied" : "Copy as text"}
        </Button>
      </div>

      {/* Report hero */}
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(60%_80%_at_90%_0%,black,transparent)]" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet/15 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet">
              <CalendarDays className="h-3 w-3" /> {label} report
            </Badge>
            <span className="text-xs text-muted">{range}</span>
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight sm:text-2xl">{empty ? (isWeekly ? "Nothing recorded this week yet" : "Nothing recorded today yet") : isWeekly ? "Your week in review" : "Your day in review"}</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="XP earned" value={r.xp} sub={isWeekly ? deltaText(xpDelta, "vs last week", 0) : undefined} tone="violet" />
            <Stat label="Study time" value={`${r.minutes}m`} sub={isWeekly ? `${(r.minutes / 7).toFixed(0)}m per day` : undefined} />
            <Stat label="Lessons read" value={r.conceptsLearned.length} />
            <Stat label="Quiz" value={fmtPct(r.quiz.acc)} sub={r.quiz.n ? `${r.quiz.n} answers${isWeekly && quizDelta !== null ? ` · ${deltaText(quizDelta * 100, "pts", 0)}` : ""}` : "no answers"} tone={r.quiz.acc === null ? undefined : r.quiz.acc >= 0.75 ? "emerald" : "amber"} />
            <Stat label="Chart reading" value={fmtPct(r.chart.acc)} sub={r.chart.n ? `${r.chart.n} exercises` : "no exercises"} />
            <Stat label="Predictions" value={fmtPct(r.prediction.acc)} sub={r.prediction.n ? `${r.prediction.n} calls` : "no calls"} />
          </div>
        </div>
      </section>

      {empty ? (
        <Card>
          <Empty icon={<Sparkles className="h-7 w-7" />} title={`No activity in this ${isWeekly ? "week" : "day"} yet`} body="Reports only describe what you have actually done. Read a lesson, answer a quiz or journal a trade and this page fills in." action={<Button size="sm" variant="primary" href="/">Go to today's checklist</Button>} />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="What I learned" subtitle={`${r.conceptsLearned.length} lesson${r.conceptsLearned.length === 1 ? "" : "s"} read`} action={<BookOpen className="h-4 w-4 text-emerald" />}>
            {r.conceptsLearned.length ? (
              <ul className="space-y-1.5">
                {r.conceptsLearned.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No new lessons read in this period.</p>
            )}
          </Card>

          <Card title="What I completed" action={<ListChecks className="h-4 w-4 text-electric" />}>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["Lessons", r.conceptsLearned.length],
                ["Quiz answers", r.quiz.n],
                ["Practice sessions", r.practiceCount],
                ["Journal trades", r.trades],
                ["No-trade decisions", r.noTrades],
                ["Study minutes", r.minutes],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-lg border border-line bg-panel-2/60 px-3 py-2">
                  <dt className="text-[11px] text-faint">{k}</dt>
                  <dd className="font-display text-lg font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Strongest and weakest" subtitle="Concepts with at least 2 graded answers in this period" action={<Trophy className="h-4 w-4 text-amber" />}>
            {r.strongest.length === 0 && r.weakest.length === 0 ? (
              <p className="text-sm text-muted">Not enough graded answers per concept to rank them yet.</p>
            ) : (
              <div className="space-y-4">
                <RankList title="Strongest" icon={<TrendingUp className="h-3.5 w-3.5 text-emerald" />} items={r.strongest} tone="emerald" empty="None yet" />
                <RankList title="Needs work" icon={<TrendingDown className="h-3.5 w-3.5 text-bear" />} items={r.weakest} tone="bear" empty="Nothing below 75%" />
              </div>
            )}
          </Card>

          <Card title="Mistakes made" subtitle={`${r.mistakes.length} recorded or repeated in this period`} action={<Button size="sm" variant="ghost" href="/mistakes">Review</Button>}>
            {r.mistakes.length ? (
              <ul className="space-y-2">
                {r.mistakes.slice(0, 6).map((m) => (
                  <li key={m.id} className="flex items-start justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <div className="truncate">{m.title}</div>
                      <div className="text-[11px] text-faint">{m.category}</div>
                    </div>
                    {m.count > 1 && <Badge tone={m.count >= 3 ? "bear" : "amber"}>×{m.count}</Badge>}
                  </li>
                ))}
                {r.mistakes.length > 6 && <li className="text-xs text-faint">+{r.mistakes.length - 6} more</li>}
              </ul>
            ) : (
              <p className="text-sm text-muted">No mistakes recorded in this period.</p>
            )}
          </Card>

          {isWeekly && (
            <Card title="Trading and discipline" subtitle="Simulated trades closed this week" action={<Scale className="h-4 w-4 text-violet" />}>
              <div className="grid grid-cols-2 gap-4">
                <Stat label="Sim trades" value={r.sim.count} sub={r.sim.count ? `${fmtPct(r.sim.winRate)} win rate` : "none closed"} />
                <Stat label="Expectancy" value={r.sim.expectancyR === null ? "—" : `${r.sim.expectancyR.toFixed(2)}R`} sub={r.sim.count ? fmtMoney(r.sim.totalPnl, s.profile.currency) + " net" : undefined} />
                <Stat label="Plan adherence" value={fmtPct(r.planAdherence)} sub={`${r.trades} trade${r.trades === 1 ? "" : "s"} (both books)`} tone={r.planAdherence !== null && r.planAdherence < 0.8 ? "amber" : "emerald"} />
                <Stat label="No-trade calls" value={r.noTrades} sub="Patience is a skill" />
              </div>
              {r.sim.count > 0 && r.sim.count < 20 && <p className="mt-4 text-[11px] leading-relaxed text-faint">{r.sim.count} trades is far too few to judge a strategy. Focus on process quality, not this week&apos;s P&amp;L.</p>}
            </Card>
          )}

          <Card className={cn(isWeekly ? "" : "lg:col-span-2")} title={isWeekly ? "Improvement vs previous week" : "Recommended for tomorrow"} glow={isWeekly ? undefined : "emerald"} action={isWeekly ? <TrendingUp className="h-4 w-4 text-emerald" /> : <Target className="h-4 w-4 text-emerald" />}>
            {isWeekly ? (
              <div className="space-y-3">
                <Compare label="XP earned" now={r.xp} prev={r.prevXp} fmt={(v) => String(v)} />
                <Compare label="Quiz accuracy" now={r.quiz.acc} prev={r.prevQuiz.acc} fmt={(v) => fmtPct(v)} note={`${r.quiz.n} vs ${r.prevQuiz.n} answers`} />
                {r.prevXp === 0 && r.prevQuiz.n === 0 && <p className="text-xs text-faint">No activity in the previous week, so there is nothing to compare against yet.</p>}
              </div>
            ) : (
              <ol className="space-y-2">
                {r.tomorrow.map((t, i) => (
                  <li key={t} className="flex items-start gap-3 text-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald/15 text-[11px] font-semibold text-emerald">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      )}

      {isWeekly && plan && (
        <Card title="Recommended study plan for next week" subtitle="Built from your weak concepts, open mistakes and the next lessons in your roadmap" glow="emerald" action={<GraduationCap className="h-4 w-4 text-emerald" />}>
          <ol className="grid gap-2 md:grid-cols-2">
            {plan.map((t, i) => (
              <li key={t} className="flex items-start gap-3 rounded-xl border border-line bg-panel-2/60 p-3 text-sm">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald/15 text-[11px] font-semibold text-emerald">{i + 1}</span>
                <span className="leading-relaxed">{t}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}
      {empty && !isWeekly && (
        <Card title="Recommended for tomorrow" action={<Target className="h-4 w-4 text-emerald" />}>
          <ol className="space-y-2">
            {r.tomorrow.map((t, i) => (
              <li key={t} className="flex items-start gap-3 text-sm">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald/15 text-[11px] font-semibold text-emerald">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}

function deltaText(d: number, suffix: string, digits = 0) {
  if (d === 0) return `no change ${suffix}`;
  return `${d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(digits)} ${suffix}`;
}

function RankList({ title, icon, items, tone, empty }: { title: string; icon: React.ReactNode; items: { id: string; title: string; acc: number; n: number }[]; tone: "emerald" | "bear"; empty: string }) {
  return (
    <div>
      <div className="label mb-2 flex items-center gap-1.5">
        {icon}
        {title}
      </div>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((x) => (
            <li key={x.id}>
              <div className="mb-1 flex justify-between gap-2 text-xs">
                <Link prefetch={false} href={`/academy/${x.id}`} className="truncate hover:text-emerald">
                  {x.title}
                </Link>
                <span className="tabular-nums text-muted">
                  {Math.round(x.acc * 100)}% · {x.n}
                </span>
              </div>
              <Progress value={x.acc * 100} height={4} tone={tone} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-faint">{empty}</p>
      )}
    </div>
  );
}

function Compare({ label, now, prev, fmt, note }: { label: string; now: number | null; prev: number | null; fmt: (v: number | null) => string; note?: string }) {
  const diff = now !== null && prev !== null ? now - prev : null;
  const up = diff !== null && diff > 0;
  const down = diff !== null && diff < 0;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel-2/60 px-4 py-3">
      <div className="min-w-0">
        <div className="text-xs text-muted">{label}</div>
        <div className="mt-0.5 flex items-baseline gap-2">
          <span className="font-display text-lg font-semibold tabular-nums">{fmt(now)}</span>
          <span className="text-xs text-faint">from {fmt(prev)}</span>
        </div>
        {note && <div className="text-[11px] text-faint">{note}</div>}
      </div>
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", up ? "bg-emerald/15 text-emerald" : down ? "bg-bear/15 text-bear" : "bg-panel text-faint")} aria-label={up ? "Improved" : down ? "Declined" : "No change"}>
        {up ? <ArrowUp className="h-4 w-4" /> : down ? <ArrowDown className="h-4 w-4" /> : <ArrowUpDown className="h-3.5 w-3.5" />}
      </span>
    </div>
  );
}
