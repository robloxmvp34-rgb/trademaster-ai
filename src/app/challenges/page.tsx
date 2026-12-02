"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, CalendarDays, GraduationCap, Repeat, Calculator, Tags, Trophy, CheckCircle2, Circle, Flame } from "lucide-react";
import { useStore } from "@/store";
import { buildAdaptiveQuiz, dueQuestions, lastNDays, todayKey, studiedConceptIds } from "@/lib/engine/learning";
import { generateRiskQuestion } from "@/lib/engine/generated";
import { QUESTIONS, CONCEPTS } from "@/lib/content";
import { LEVELS } from "@/lib/content/syllabus";
import { QuizRunner, type QuizResult } from "@/components/QuizRunner";
import { LabelChallenge } from "@/components/practice/LabelChallenge";
import { Badge, Button, Card, cn, Notice, PageHeader, Progress, Select, Skeleton, fmtPct } from "@/components/ui";
import type { QuizQuestion } from "@/types/content";

type Kind = "daily" | "weekly" | "monthly" | "review" | "risk" | "labels" | "custom";

const KINDS: { id: Kind; title: string; desc: string; icon: typeof CalendarCheck; size: number }[] = [
  { id: "daily", title: "Daily quiz", desc: "10 adaptive questions: due reviews, weak concepts, then new material", icon: CalendarCheck, size: 10 },
  { id: "review", title: "Spaced repetition", desc: "Questions you've seen before that are due again", icon: Repeat, size: 20 },
  { id: "labels", title: "Label the chart", desc: "Drag structure labels onto swing points", icon: Tags, size: 0 },
  { id: "risk", title: "Risk maths drill", desc: "Freshly generated calculations: sizing, R:R, expectancy, recovery", icon: Calculator, size: 6 },
  { id: "weekly", title: "Weekly assessment", desc: "25 questions across everything studied", icon: CalendarDays, size: 25 },
  { id: "monthly", title: "Monthly mastery exam", desc: "40 questions; 80% to pass. Proves retention.", icon: GraduationCap, size: 40 },
  { id: "custom", title: "Custom quiz", desc: "Pick a level or a concept", icon: Trophy, size: 10 },
];

function ChallengesInner() {
  const s = useStore();
  const params = useSearchParams();
  const [kind, setKind] = useState<Kind | null>(params.get("mode") === "revision" ? "review" : null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [runKey, setRunKey] = useState(0);
  const [scope, setScope] = useState("all");
  const due = dueQuestions(s).length;
  const tz = s.profile.timezone;

  const launch = (k: Kind) => {
    setKind(k);
    setRunKey((x) => x + 1);
    const studied = studiedConceptIds(s);
    if (k === "daily") setQuestions(buildAdaptiveQuiz(s, 10));
    else if (k === "review") setQuestions(dueQuestions(s, 20).length ? dueQuestions(s, 20) : buildAdaptiveQuiz(s, 10));
    else if (k === "risk") setQuestions(Array.from({ length: 6 }, generateRiskQuestion));
    else if (k === "weekly") setQuestions(buildAdaptiveQuiz(s, 25, studied.length >= 3 ? studied : undefined));
    else if (k === "monthly") setQuestions(buildAdaptiveQuiz(s, 40, studied.length >= 5 ? studied : undefined));
    else if (k === "custom") {
      const ids = scope === "all" ? undefined : scope.startsWith("level-") ? CONCEPTS.filter((c) => `level-${c.level}` === scope).map((c) => c.id) : [scope];
      const pool = QUESTIONS.filter((q) => !ids || ids.includes(q.conceptId));
      setQuestions([...pool].sort(() => Math.random() - 0.5).slice(0, 10));
    }
  };

  const onFinish = (r: QuizResult) => {
    if (kind === "weekly" || kind === "monthly" || kind === "daily" || kind === "custom" || kind === "review")
      s.recordExam({ kind: kind === "review" ? "revision" : kind, score: r.correct / r.total, total: r.total, passed: r.correct / r.total >= 0.8 });
  };

  // daily & weekly challenges computed from real activity
  const today = todayKey(new Date(), tz);
  const week = new Set(lastNDays(7, tz));
  const actToday = s.activity.filter((a) => todayKey(new Date(a.t), tz) === today);
  const actWeek = s.activity.filter((a) => week.has(todayKey(new Date(a.t), tz)));
  const daily = [
    { label: "Finish a quiz with at least 8/10", done: s.exams.some((e) => todayKey(new Date(e.t), tz) === today && e.score >= 0.8), xp: 40 },
    { label: "3 correct chart identifications", progress: actToday.filter((a) => a.type === "practice" && a.mode === "identify" && a.correct).length, target: 3, xp: 30 },
    { label: "Review 3 items in My Mistakes", progress: actToday.filter((a) => a.type === "mistake_review").length, target: 3, xp: 25 },
    { label: "Make a disciplined 'no trade' call", progress: actToday.filter((a) => a.type === "no_trade").length, target: 1, xp: 20 },
  ];
  const weekly = [
    { label: "Study on 5 different days", progress: new Set(actWeek.map((a) => todayKey(new Date(a.t), tz))).size, target: 5 },
    { label: "Complete 20 chart exercises", progress: actWeek.filter((a) => a.type === "practice").length, target: 20 },
    { label: "Journal 3 trades with honest reasons", progress: actWeek.filter((a) => a.type === "journal").length, target: 3 },
    { label: "Log 30 backtest trades", progress: actWeek.filter((a) => a.type === "backtest_trade").length, target: 30 },
    { label: "Pass the weekly assessment (80%)", progress: s.exams.some((e) => e.kind === "weekly" && e.passed && week.has(todayKey(new Date(e.t), tz))) ? 1 : 0, target: 1 },
  ];
  const lastExam = (k: string) => [...s.exams].reverse().find((e) => e.kind === k);

  return (
    <div>
      <PageHeader eyebrow="Daily practice" title="Daily Challenges & Exams" subtitle="Adaptive questions that change with your performance. Concepts you get wrong come back through spaced repetition until you answer them correctly on separate days." />
      {kind && kind !== "labels" ? (
        <div className="mx-auto max-w-3xl">
          <Card glow="electric" title={KINDS.find((k) => k.id === kind)?.title} action={<Button size="sm" variant="ghost" onClick={() => setKind(null)}>Back</Button>}>
            {questions.length === 0 ? (
              <p className="text-sm text-muted">No questions available for this selection yet.</p>
            ) : (
              <div key={runKey}>
                <QuizRunner questions={questions} source={kind === "monthly" || kind === "weekly" ? "exam" : kind === "review" ? "review" : "quiz"} onFinish={onFinish} title={kind === "monthly" ? "Pass mark 80%" : undefined} />
                <div className="mt-4 flex justify-center">
                  <Button variant="ghost" onClick={() => launch(kind)}>
                    New set
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : kind === "labels" ? (
        <div>
          <Button size="sm" variant="ghost" className="mb-3" onClick={() => setKind(null)}>
            ← Back to challenges
          </Button>
          <LabelChallenge />
        </div>
      ) : (
        <div className="space-y-6">
          {due > 0 && (
            <Notice tone="amber" icon={<Repeat className="h-4 w-4" />} title={`${due} spaced-repetition question${due === 1 ? "" : "s"} due`}>
              These are concepts you previously struggled with, or haven't seen for a while. Reviewing them now is the highest-value study you can do.
            </Notice>
          )}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {KINDS.map((k) => {
              const le = lastExam(k.id === "review" ? "revision" : k.id);
              return (
                <div key={k.id} className="card card-hover flex flex-col p-4">
                  <div className="flex items-center justify-between">
                    <div className="rounded-lg bg-panel-2 p-2 text-electric">
                      <k.icon className="h-4 w-4" />
                    </div>
                    {k.id === "review" && due > 0 && <Badge tone="amber">{due} due</Badge>}
                    {le && <Badge tone={le.passed ? "emerald" : "muted"}>last {Math.round(le.score * 100)}%</Badge>}
                  </div>
                  <div className="mt-3 text-sm font-semibold">{k.title}</div>
                  <p className="mt-1 flex-1 text-xs text-muted">{k.desc}</p>
                  {k.id === "custom" && (
                    <Select
                      ariaLabel="Quiz scope"
                      className="mt-3 text-xs"
                      value={scope}
                      onChange={setScope}
                      options={[{ value: "all", label: "All topics" }, ...LEVELS.map((l) => ({ value: `level-${l.id}`, label: `Level ${l.id}: ${l.name}` })), ...CONCEPTS.map((c) => ({ value: c.id, label: c.title }))]}
                    />
                  )}
                  <Button size="sm" variant={k.id === "daily" ? "primary" : "secondary"} className="mt-3" onClick={() => launch(k.id)}>
                    Start
                  </Button>
                </div>
              );
            })}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title={<span className="flex items-center gap-2"><Flame className="h-4 w-4 text-amber" /> Today&apos;s challenges</span>} subtitle="They reward study and discipline, never trading activity or profit.">
              <ul className="space-y-3">
                {daily.map((d) => {
                  const done = d.done ?? (d.progress ?? 0) >= (d.target ?? 1);
                  return (
                    <li key={d.label} className="flex items-center gap-3">
                      {done ? <CheckCircle2 className="h-4 w-4 text-emerald" /> : <Circle className="h-4 w-4 text-faint" />}
                      <span className={cn("flex-1 text-sm", done && "text-muted line-through")}>{d.label}</span>
                      {d.target && <span className="text-xs tabular-nums text-faint">{Math.min(d.progress ?? 0, d.target)}/{d.target}</span>}
                    </li>
                  );
                })}
              </ul>
            </Card>
            <Card title={<span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-violet" /> This week</span>}>
              <ul className="space-y-3.5">
                {weekly.map((w) => (
                  <li key={w.label}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span>{w.label}</span>
                      <span className="text-xs tabular-nums text-faint">
                        {Math.min(w.progress, w.target)}/{w.target}
                      </span>
                    </div>
                    <Progress value={(w.progress / w.target) * 100} tone={w.progress >= w.target ? "emerald" : "violet"} height={4} />
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          <Card title="Exam history">
            {s.exams.length === 0 ? (
              <p className="text-sm text-muted">No quizzes completed yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {[...s.exams].reverse().slice(0, 24).map((e) => (
                  <div key={e.id} className="rounded-lg border border-line px-3 py-2 text-xs">
                    <div className="font-medium capitalize">{e.kind}</div>
                    <div className={cn("tabular-nums", e.passed ? "text-emerald" : "text-muted")}>
                      {fmtPct(e.score)} of {e.total}
                    </div>
                    <div className="text-faint">{new Date(e.t).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function ChallengesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <ChallengesInner />
    </Suspense>
  );
}
