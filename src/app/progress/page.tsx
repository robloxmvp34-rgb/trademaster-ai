"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Award, Lock, Flame, Target, Crosshair, Clock, Zap, Trophy, FlaskConical, Gem, Calendar, ShieldCheck, BookOpen, Library, Layers, Crown, ChartCandlestick, Hourglass, Shield, NotebookPen, NotebookTabs, ClipboardList, RefreshCcw, SquarePlay, GraduationCap } from "lucide-react";

const icons: Record<string, typeof Award> = { BookOpen, Library, Layers, Award, Gem, Target, Flame, Crown, ChartCandlestick, Hourglass, Shield, NotebookPen, NotebookTabs, ShieldCheck, ClipboardList, FlaskConical, RefreshCcw, SquarePlay, GraduationCap };
import { useStore } from "@/store";
import { CONCEPTS } from "@/lib/content";
import { LEVELS, SYLLABUS } from "@/lib/content/syllabus";
import { ACHIEVEMENTS, KNOWLEDGE_TITLES, conceptStatus, knowledgeLevel, masteryOf, streak, todayKey, xpLevel, type ConceptStatus } from "@/lib/engine/learning";
import type { AppState } from "@/store/types";
import { Badge, Card, PageHeader, Progress, ProgressRing, Tip, cn } from "@/components/ui";
import { BarList } from "@/components/charts/Charts";

const LEVEL_TONE = ["emerald", "electric", "violet", "amber", "bear"] as const;

const NODE: Record<ConceptStatus, { cls: string; label: string }> = {
  new: { cls: "border-line bg-panel-2 text-faint", label: "Not started" },
  studying: { cls: "border-electric/60 bg-electric/10 text-electric", label: "Studying" },
  weak: { cls: "border-amber/70 bg-amber/10 text-amber", label: "Needs work" },
  proficient: { cls: "border-violet/70 bg-violet/15 text-violet", label: "Proficient" },
  mastered: { cls: "border-emerald bg-emerald/20 text-emerald shadow-[0_0_14px_-2px_rgb(var(--emerald)/.7)]", label: "Mastered" },
};

const XP_SOURCE: Record<string, string> = {
  lesson_read: "Lessons",
  quiz_answer: "Questions",
  practice: "Chart practice",
  journal: "Honest journaling",
  video_watched: "Videos",
  video_mastered: "Videos",
  mistake_review: "Mistake reviews",
  no_trade: "Disciplined no-trade calls",
  checklist_complete: "Daily checklist",
  exam: "Exams",
  mentor: "Mentor",
  note: "Notes",
  backtest_trade: "Backtesting",
};

/** Personal bests computed from the real activity log. */
function records(s: AppState) {
  const tz = s.profile.timezone;
  const byDay = (f: (a: AppState["activity"][number]) => boolean, val: (a: AppState["activity"][number]) => number = () => 1) => {
    const m = new Map<string, number>();
    for (const a of s.activity) if (f(a)) m.set(todayKey(new Date(a.t), tz), (m.get(todayKey(new Date(a.t), tz)) ?? 0) + val(a));
    let best = { v: 0, d: "" };
    m.forEach((v, d) => v > best.v && (best = { v, d }));
    return best;
  };
  let run = 0;
  let bestRun = 0;
  for (const a of s.activity)
    if (a.type === "quiz_answer") {
      run = a.correct ? run + 1 : 0;
      bestRun = Math.max(bestRun, run);
    }
  const bigExams = s.exams.filter((e) => e.total >= 10);
  const bestExam = bigExams.reduce<(typeof bigExams)[number] | null>((b, e) => (!b || e.score > b.score ? e : b), null);
  const bestTrade = s.practice.filter((p) => p.mode === "trade").reduce((m, p) => Math.max(m, p.score), 0);
  const studyBest = Object.entries(s.studyLog).reduce((b, [d, v]) => (v > b.v ? { v, d } : b), { v: 0, d: "" });
  const fmtD = (d: string) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
  return [
    { icon: Flame, label: "Longest streak", value: `${streak(s).best} day${streak(s).best === 1 ? "" : "s"}`, sub: `Current ${streak(s).current}`, tone: "text-amber" },
    { icon: Zap, label: "Correct answers in a row", value: bestRun, sub: "Across all quizzes", tone: "text-electric" },
    { icon: Trophy, label: "Best exam (10+ questions)", value: bestExam ? `${Math.round(bestExam.score * 100)}%` : "—", sub: bestExam ? `${bestExam.kind}, ${new Date(bestExam.t).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Not attempted", tone: "text-violet" },
    { icon: Crosshair, label: "Correct chart IDs in a day", value: byDay((a) => a.type === "practice" && a.mode === "identify" && !!a.correct).v, sub: fmtD(byDay((a) => a.type === "practice" && a.mode === "identify" && !!a.correct).d) || "No data yet", tone: "text-emerald" },
    { icon: Target, label: "Best trade-planning score", value: bestTrade ? `${bestTrade}/100` : "—", sub: "Process, not profit", tone: "text-emerald" },
    { icon: Clock, label: "Most study in a day", value: studyBest.v ? `${studyBest.v} min` : "—", sub: fmtD(studyBest.d) || "Timer runs while you're active", tone: "text-electric" },
    { icon: Gem, label: "Most XP in a day", value: byDay(() => true, (a) => a.xp).v, sub: fmtD(byDay(() => true, (a) => a.xp).d) || "No data yet", tone: "text-violet" },
    { icon: FlaskConical, label: "Largest backtest sample", value: s.backtests.reduce((m, b) => Math.max(m, b.trades.length), 0), sub: "Trades in one session", tone: "text-amber" },
  ];
}

/** Rough progress towards locked achievements, where it can be measured. */
function achievementProgress(id: string, s: AppState): [number, number] | null {
  const c = (t: string) => s.activity.filter((a) => a.type === t).length;
  const mastered = CONCEPTS.filter((x) => conceptStatus(s.concepts[x.id]) === "mastered").length;
  const map: Record<string, [number, number]> = {
    "first-lesson": [c("lesson_read"), 1],
    "ten-lessons": [c("lesson_read"), 10],
    "first-mastery": [mastered, 1],
    "ten-mastery": [mastered, 10],
    q100: [c("quiz_answer"), 100],
    streak3: [streak(s).best, 3],
    streak7: [streak(s).best, 7],
    streak30: [streak(s).best, 30],
    chart10: [c("practice"), 10],
    patience: [c("no_trade"), 1],
    patience5: [c("no_trade"), 5],
    journal1: [s.journal.length, 1],
    journal20: [s.journal.filter((t) => t.reason && t.emotion).length, 20],
    "risk-respect": [s.journal.filter((t) => t.simulated && t.riskPct <= s.plan.riskPerTradePct).length, 10],
    backtest30: [s.backtests.reduce((m, b) => Math.max(m, b.trades.length), 0), 30],
    "mistakes-fixed": [s.mistakes.filter((m) => m.resolved).length, 5],
    video5: [s.videos.filter((v) => v.mastered).length, 5],
  };
  return map[id] ?? null;
}

export default function ProgressPage() {
  const s = useStore();
  const lvl = xpLevel(s.xp);
  const kl = knowledgeLevel(s);
  const recs = useMemo(() => records(s), [s]);
  const unlocked = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length;
  const xpBySource = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of s.activity) if (a.xp > 0) m.set(XP_SOURCE[a.type] ?? "Other", (m.get(XP_SOURCE[a.type] ?? "Other") ?? 0) + a.xp);
    return [...m.entries()].map(([key, xp]) => ({ key, xp })).sort((a, b) => b.xp - a.xp);
  }, [s.activity]);

  // skill tree: a module is "recommended next" once the previous module is at least half read
  const modules = useMemo(() => {
    const order: { level: number; module: string; ids: string[] }[] = [];
    for (const e of SYLLABUS) {
      const last = order[order.length - 1];
      if (last && last.module === e.module && last.level === e.level) last.ids.push(e.id);
      else order.push({ level: e.level, module: e.module, ids: [e.id] });
    }
    return order.map((m, i) => {
      const prev = order[i - 1];
      const prevRead = prev ? prev.ids.filter((id) => s.concepts[id]?.read).length / prev.ids.length : 1;
      const done = m.ids.filter((id) => ["proficient", "mastered"].includes(conceptStatus(s.concepts[id]))).length;
      return { ...m, open: prevRead >= 0.5, done };
    });
  }, [s.concepts]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Gamification" title="Achievements & Skills" subtitle="Everything here is earned through study, demonstrated understanding, honest journaling and risk discipline. Nothing is earned through trading volume or profit." />

      {/* Level hero */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card glow="violet">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ProgressRing value={lvl.progress * 100} size={132} stroke={11} tone="violet" label={<span className="text-3xl">{lvl.level}</span>} sub="XP level" />
            <div className="flex-1 text-center sm:text-left">
              <div className="kpi">{s.xp.toLocaleString()} XP</div>
              <div className="mt-1 text-sm text-muted">{lvl.toNext.toLocaleString()} XP to level {lvl.level + 1}</div>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Badge tone="emerald">
                  <ShieldCheck className="h-3 w-3" /> Knowledge level {kl.level}: {kl.title}
                </Badge>
                <Badge tone="amber">
                  <Award className="h-3 w-3" /> {unlocked}/{ACHIEVEMENTS.length} achievements
                </Badge>
              </div>
              {kl.level < 5 && (
                <p className="mt-3 text-xs text-muted">
                  Next title, <strong className="text-ink">{KNOWLEDGE_TITLES[kl.level + 1]}</strong>: make 70% of Level {kl.level + 1} concepts proficient or mastered.
                </p>
              )}
            </div>
          </div>
        </Card>
        <Card title="Where your XP came from">
          {xpBySource.length ? <BarList data={xpBySource} valueKey="xp" height={Math.max(140, xpBySource.length * 30)} format={(v) => `${v} XP`} /> : <p className="text-sm text-muted">Start a lesson or a quiz to earn your first XP.</p>}
        </Card>
      </div>

      {/* Personal records */}
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">Personal records</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {recs.map((r) => (
            <div key={r.label} className="card card-hover p-4">
              <r.icon className={cn("h-4 w-4", r.tone)} />
              <div className="kpi mt-2 text-xl">{r.value}</div>
              <div className="mt-0.5 text-xs font-medium">{r.label}</div>
              <div className="truncate text-[11px] text-faint">{r.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Badges */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Badges</h2>
          <span className="text-xs text-muted">
            {unlocked} of {ACHIEVEMENTS.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {ACHIEVEMENTS.map((a) => {
            const got = s.achievements[a.id];
            const Icon = icons[a.icon] ?? Award;
            const pr = achievementProgress(a.id, s);
            return (
              <div key={a.id} className={cn("card relative flex flex-col items-center p-4 text-center transition", got ? "border-amber/40" : "opacity-80")}>
                {got && <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-amber/15 to-transparent" />}
                <div className={cn("relative grid h-12 w-12 place-items-center rounded-xl border", got ? "border-amber/50 bg-amber/15 text-amber" : "border-line bg-panel-2 text-faint")}>
                  {got ? <Icon className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                </div>
                <div className="relative mt-2.5 text-sm font-semibold">{a.title}</div>
                <div className="relative mt-0.5 text-[11px] leading-snug text-muted">{a.desc}</div>
                {got ? (
                  <div className="mt-2 text-[10px] text-amber">{new Date(got).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
                ) : (
                  pr && (
                    <div className="mt-2.5 w-full">
                      <Progress value={(Math.min(pr[0], pr[1]) / pr[1]) * 100} tone="amber" height={4} />
                      <div className="mt-1 text-[10px] tabular-nums text-faint">
                        {Math.min(pr[0], pr[1])}/{pr[1]}
                      </div>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Skill tree */}
      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Skill tree</h2>
          <div className="flex flex-wrap gap-3 text-[11px] text-muted">
            {(Object.keys(NODE) as ConceptStatus[]).map((k) => (
              <span key={k} className="flex items-center gap-1.5">
                <span className={cn("h-3 w-3 rounded-full border", NODE[k].cls)} />
                {NODE[k].label}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          {LEVELS.map((L, li) => {
            const mods = modules.filter((m) => m.level === L.id);
            const total = mods.reduce((a, m) => a + m.ids.length, 0);
            const done = mods.reduce((a, m) => a + m.done, 0);
            const badge = done / total >= 0.7;
            return (
              <Card key={L.id} padded={false} className="p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <div className={cn("grid h-10 w-10 place-items-center rounded-xl border font-display text-sm font-semibold", badge ? `border-${LEVEL_TONE[li]} bg-${LEVEL_TONE[li]}/15 text-${LEVEL_TONE[li]}` : "border-line bg-panel-2 text-faint")}>{badge ? <Award className="h-5 w-5" /> : L.id}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">
                      Level {L.id}: {L.name}
                    </div>
                    <div className="text-xs text-muted">
                      {done}/{total} proficient or mastered {badge ? "· level badge earned" : "· badge at 70%"}
                    </div>
                  </div>
                  <Progress value={(done / total) * 100} tone={LEVEL_TONE[li]} className="w-full sm:w-48" />
                </div>
                <div className="relative space-y-3 pl-5">
                  <div className="absolute bottom-3 left-[7px] top-3 w-px bg-line" />
                  {mods.map((m) => (
                    <div key={m.module} className="relative">
                      <div className={cn("absolute -left-5 top-3 h-[15px] w-[15px] rounded-full border-2 bg-panel", m.done === m.ids.length ? `border-${LEVEL_TONE[li]}` : m.open ? "border-faint" : "border-line")} />
                      <div className="mb-2 flex items-center gap-2 text-xs">
                        <span className={cn("font-semibold", m.open ? "text-ink" : "text-faint")}>{m.module}</span>
                        {!m.open && (
                          <Tip text="Recommended order: read at least half of the previous module first. You can still open these lessons any time.">
                            <span className="inline-flex items-center gap-1 text-faint">
                              <Lock className="h-3 w-3" /> recommended later
                            </span>
                          </Tip>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-y-2">
                        {m.ids.map((id, k) => {
                          const st = conceptStatus(s.concepts[id]);
                          const c = CONCEPTS.find((x) => x.id === id)!;
                          return (
                            <div key={id} className="flex items-center">
                              {k > 0 && <span className={cn("h-px w-3 sm:w-5", st === "new" ? "bg-line" : "bg-faint/60")} />}
                              <Link prefetch={false} href={`/academy/${id}`} title={`${c.title}: ${NODE[st].label}, mastery ${masteryOf(s.concepts[id])}%`} className={cn("group flex max-w-[180px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:-translate-y-px", NODE[st].cls, !m.open && st === "new" && "opacity-50")}>
                                {st === "mastered" && <Gem className="h-3 w-3 shrink-0" />}
                                <span className="truncate">{c.title}</span>
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </section>
      <p className="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-faint">
        <Calendar className="h-3 w-3" /> Records are calculated from your saved activity in this browser (and your cloud backup, if enabled).
      </p>
    </div>
  );
}
