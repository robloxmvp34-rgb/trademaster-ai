"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Circle, Clock, Flame, Gauge, GraduationCap, ShieldCheck, Target, Crosshair, TrendingUp, AlertTriangle, PlaySquare, Sparkles, Brain } from "lucide-react";
import { useStore } from "@/store";
import { Badge, Button, Card, cn, fmtPct, Progress, ProgressRing, Stat, Tabs, Empty } from "@/components/ui";
import { ActivityBars, SkillRadar } from "@/components/charts/Charts";
import { CONCEPTS } from "@/lib/content";
import {
  chartAccuracy,
  conceptStatus,
  dailyChecklist,
  disciplineScore,
  knowledgeLevel,
  lastNDays,
  paperStats,
  predictionAccuracy,
  quizAccuracy,
  recommendation,
  riskScore,
  skillScores,
  SKILL_LABELS,
  streak,
  todayKey,
  totalMinutes,
  xpLevel,
  dueQuestions,
} from "@/lib/engine/learning";
import { Onboarding } from "@/components/Onboarding";
import type { SkillKey } from "@/types/content";

const MESSAGES = [
  "The goal today is not to make money. It is to make one good decision, and to understand why it was good.",
  "Professionals measure process. Amateurs measure the last trade.",
  "Choosing not to trade is a position. Learn when to take it.",
  "Protect your capital first; opportunity is renewable, your account is not.",
  "One concept, understood deeply, beats ten concepts recognised vaguely.",
  "A losing trade that followed your plan is a good trade. A winning trade that broke it is a warning.",
  "Write it down. What you don't journal, you will repeat.",
  "Your edge is a number you can measure, not a feeling you have.",
  "Small sample sizes lie. Keep collecting evidence before you believe anything.",
  "Slow is smooth, smooth is fast. Master the foundations before the models.",
];

export default function Dashboard() {
  const s = useStore();
  const [range, setRange] = useState<"7" | "30">("7");
  const tz = s.profile.timezone;

  const data = useMemo(() => {
    const total = CONCEPTS.length;
    const statuses = CONCEPTS.map((c) => conceptStatus(s.concepts[c.id]));
    const mastered = statuses.filter((x) => x === "mastered").length;
    const weak = CONCEPTS.filter((c, i) => statuses[i] === "weak");
    const read = CONCEPTS.filter((c) => s.concepts[c.id]?.read).length;
    const completion = Math.round(((read * 0.4 + statuses.filter((x) => x === "proficient" || x === "mastered").length * 0.6) / total) * 100);
    const skills = skillScores(s);
    return {
      total,
      mastered,
      weak,
      read,
      completion,
      skills: (Object.keys(SKILL_LABELS) as SkillKey[]).map((k) => ({ skill: SKILL_LABELS[k], value: skills[k] })),
      kl: knowledgeLevel(s),
      st: streak(s),
      mins: totalMinutes(s),
      quiz: quizAccuracy(s),
      chart: chartAccuracy(s),
      pred: predictionAccuracy(s),
      paper: paperStats(s),
      risk: riskScore(s),
      disc: disciplineScore(s),
      rec: recommendation(s),
      checklist: dailyChecklist(s),
      lvl: xpLevel(s.xp),
      due: dueQuestions(s).length,
    };
  }, [s]);

  const activity = useMemo(() => {
    const days = lastNDays(Number(range), tz);
    return days.map((d) => ({
      label: new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      xp: s.activity.filter((a) => todayKey(new Date(a.t), tz) === d).reduce((x, a) => x + a.xp, 0),
      minutes: s.studyLog[d] ?? 0,
    }));
  }, [s.activity, s.studyLog, range, tz]);

  const doneItems = data.checklist.filter((c) => c.complete).length;
  const msg = MESSAGES[Math.floor(Date.now() / 86400000) % MESSAGES.length];
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const recentMistakes = s.mistakes.filter((m) => !m.resolved).slice(0, 4);

  return (
    <div className="space-y-5">
      {!s.profile.onboarded && <Onboarding />}

      {/* HERO */}
      <section className="card relative overflow-hidden p-6 sm:p-7">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-40 [mask-image:radial-gradient(70%_80%_at_80%_20%,black,transparent)]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-40 h-72 w-72 rounded-full bg-electric/15 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">
                <GraduationCap className="h-3 w-3" /> Knowledge level {data.kl.level}: {data.kl.title}
              </Badge>
              <Badge tone="violet">XP level {data.lvl.level}</Badge>
              {data.due > 0 && <Badge tone="amber">{data.due} reviews due</Badge>}
            </div>
            <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {greet}
              {s.profile.name ? `, ${s.profile.name}` : ""}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{msg}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" href={`/academy/${data.rec.concept.id}`}>
                {data.rec.kind === "revise" ? "Revise" : "Continue learning"}: {data.rec.concept.title} <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="lg" href="/challenges">
                <Target className="h-4 w-4" /> Daily challenge
              </Button>
            </div>
            <p className="mt-2 text-xs text-faint">{data.rec.reason}</p>
          </div>
          <div className="flex items-center gap-5">
            <ProgressRing value={data.completion} size={124} stroke={10} sub="Course" />
            <div className="space-y-3">
              <MiniStat icon={<Flame className="h-3.5 w-3.5 text-amber" />} label="Streak" value={`${data.st.current} days`} sub={`Best ${data.st.best}`} />
              <MiniStat icon={<Clock className="h-3.5 w-3.5 text-electric" />} label="Studied" value={`${(data.mins / 60).toFixed(1)} h`} sub="Active time" />
            </div>
          </div>
        </div>
      </section>

      {/* KPI GRID */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <KpiCard label="Mastered" value={`${data.mastered}/${data.total}`} sub="Concepts proven" tip="A concept is mastered only after ≥6 graded attempts, ≥80% recent accuracy and passing its lesson quiz. Reading alone does not count." tone="emerald" />
        <KpiCard label="Needs work" value={data.weak.length} sub="Concepts below 60%" tone={data.weak.length ? "amber" : undefined} />
        <KpiCard label="Quiz accuracy" value={fmtPct(data.quiz.acc)} sub={`${data.quiz.n} answers`} />
        <KpiCard label="Chart recognition" value={fmtPct(data.chart.acc)} sub={`${data.chart.n} exercises`} />
        <KpiCard label="Direction calls" value={fmtPct(data.pred.acc)} sub={`${data.pred.n} predictions`} tip="Prediction accuracy is tracked, but a correct call is not the same as a good trading decision. Reasoning and 'no trade' discipline matter more." />
        <KpiCard label="Paper trading" value={data.paper.count ? (data.paper.expectancyR !== null ? `${data.paper.expectancyR.toFixed(2)}R` : "—") : "—"} sub={data.paper.count ? `${data.paper.count} simulated trades` : "No simulated trades yet"} tip="Average R per simulated trade from your journal. Small samples are unreliable." />
        <KpiCard label="Risk score" value={data.risk === null ? "—" : data.risk} sub="Plan-compliant risk" tone="electric" />
        <KpiCard label="Discipline" value={data.disc === null ? "—" : data.disc} sub="Rules, journaling, limits" tone="violet" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Daily checklist */}
        <Card title="Today's checklist" subtitle={`${s.profile.dailyMinutes}-minute plan · updates automatically from what you actually do`} action={<Badge tone={doneItems === data.checklist.length ? "emerald" : "muted"}>{doneItems}/{data.checklist.length}</Badge>} glow="emerald">
          <Progress value={(doneItems / data.checklist.length) * 100} className="mb-4" />
          <ul className="space-y-1.5">
            {data.checklist.map((i) => (
              <li key={i.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-panel-2">
                <button onClick={() => s.toggleChecklist(i.id)} aria-label={`Toggle ${i.label}`} className="shrink-0">
                  {i.complete ? <CheckCircle2 className="h-[18px] w-[18px] text-emerald" /> : <Circle className="h-[18px] w-[18px] text-faint" />}
                </button>
                <Link prefetch={false} href={i.href} className={cn("flex-1 text-sm", i.complete ? "text-muted line-through decoration-faint" : "text-ink")}>
                  {i.label}
                </Link>
                {i.target > 1 && (
                  <span className="text-xs tabular-nums text-faint">
                    {i.done}/{i.target}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>

        {/* Radar */}
        <Card title="Trading skill radar" subtitle="Based on demonstrated mastery, not lessons read" action={<Button size="sm" variant="ghost" href="/analytics">Details</Button>}>
          {s.activity.some((a) => typeof a.correct === "boolean") ? <SkillRadar data={data.skills} height={270} /> : <Empty icon={<Brain className="h-7 w-7" />} title="Your radar fills as you prove skills" body="Answer questions and complete chart exercises. Each skill axis reflects the mastery of the concepts behind it." action={<Button size="sm" variant="primary" href="/challenges">Take your first quiz</Button>} />}
        </Card>

        {/* Recommendation + mistakes */}
        <div className="space-y-5">
          <Card title="Recommended next" glow="violet">
            <Link prefetch={false} href={`/academy/${data.rec.concept.id}`} className="group block rounded-xl border border-line bg-panel-2/60 p-4 transition hover:border-violet/50">
              <div className="flex items-center gap-2 text-xs text-muted">
                <BookOpen className="h-3.5 w-3.5 text-violet" /> Level {data.rec.concept.level} · {data.rec.concept.module} · {data.rec.concept.minutes} min
              </div>
              <div className="mt-1.5 font-medium group-hover:text-violet">{data.rec.concept.title}</div>
              <p className="mt-1 line-clamp-2 text-xs text-muted">{data.rec.concept.short}</p>
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" variant="secondary" href="/practice">
                <Crosshair className="h-3.5 w-3.5" /> Chart lab
              </Button>
              <Button size="sm" variant="secondary" href="/videos">
                <PlaySquare className="h-3.5 w-3.5" /> Video of the day
              </Button>
            </div>
          </Card>
          <Card title="Recent mistakes" action={<Button size="sm" variant="ghost" href="/mistakes">All</Button>}>
            {recentMistakes.length === 0 ? (
              <p className="text-sm text-muted">No open mistakes. Wrong answers and poorly planned trades are collected here automatically for revision.</p>
            ) : (
              <ul className="space-y-2">
                {recentMistakes.map((m) => (
                  <li key={m.id} className="flex items-start gap-2.5 text-sm">
                    <AlertTriangle className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", m.count >= 3 ? "text-bear" : "text-amber")} />
                    <div className="min-w-0">
                      <div className="truncate">{m.title}</div>
                      <div className="text-xs text-faint">
                        {m.category}
                        {m.count > 1 && ` · repeated ×${m.count}`}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Learning activity" subtitle="XP earned from studying, practice and discipline. Never from profits." action={<Tabs size="sm" value={range} onChange={setRange} tabs={[{ id: "7", label: "Week" }, { id: "30", label: "Month" }]} />}>
          <ActivityBars data={activity} />
        </Card>
        <Card title="Level progress">
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((L) => {
              const list = CONCEPTS.filter((c) => c.level === L);
              const ok = list.filter((c) => ["proficient", "mastered"].includes(conceptStatus(s.concepts[c.id]))).length;
              const rd = list.filter((c) => s.concepts[c.id]?.read).length;
              return (
                <div key={L}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium">Level {L}</span>
                    <span className="text-muted">
                      {rd}/{list.length} read · {ok} proficient
                    </span>
                  </div>
                  <Progress value={(ok / list.length) * 100} tone={(["emerald", "electric", "violet", "amber", "bear"] as const)[L - 1]} />
                </div>
              );
            })}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div>
              <ShieldCheck className="mx-auto h-4 w-4 text-emerald" />
              <div className="mt-1 text-xs text-muted">Capital first</div>
            </div>
            <div>
              <Gauge className="mx-auto h-4 w-4 text-electric" />
              <div className="mt-1 text-xs text-muted">Evidence</div>
            </div>
            <div>
              <TrendingUp className="mx-auto h-4 w-4 text-violet" />
              <div className="mt-1 text-xs text-muted">Process</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-xs text-muted">
        <span className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-emerald" /> Daily and weekly reports are generated from your real activity.
        </span>
        <Button size="sm" variant="outline" href="/analytics?tab=reports">
          Open reports
        </Button>
      </div>
      <p className="pb-2 text-center text-[11px] text-faint">TradeMaster AI is an educational tool. Nothing here is financial advice or a trading signal. Trading involves significant risk of loss.</p>
    </div>
  );
}

function KpiCard({ label, value, sub, tone, tip }: { label: string; value: React.ReactNode; sub?: string; tone?: "emerald" | "electric" | "violet" | "amber"; tip?: string }) {
  return (
    <div className="card card-hover p-4">
      <Stat label={label} value={value} sub={sub} tone={tone} tip={tip} />
    </div>
  );
}

function MiniStat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div>
      <div className="label flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <div className="font-display text-lg font-semibold tabular-nums">{value}</div>
      <div className="text-[11px] text-faint">{sub}</div>
    </div>
  );
}
