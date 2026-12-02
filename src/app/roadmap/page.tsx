"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Compass, Flag, Lock, Map as MapIcon, Route, ShieldAlert, Sparkles, Sprout } from "lucide-react";
import { useStore } from "@/store";
import type { StudyPlan } from "@/store/types";
import { CONCEPT_MAP } from "@/lib/content";
import { activeDays, conceptStatus, dayPlan, masteryOf, phaseProgress, ROADMAP_PHASES, roadmapStatus, todayKey, type ConceptStatus } from "@/lib/engine/learning";
import { Badge, Button, Card, cn, Notice, PageHeader, Progress, ProgressRing, Tabs } from "@/components/ui";

/* Phase colours: four app tokens plus two fixed hues so all six phases are distinguishable. */
const PHASE_RGB = ["var(--emerald)", "var(--electric)", "var(--violet)", "var(--amber)", "34 200 230", "236 96 170"];
const phaseColor = (i: number, a = 1) => `rgb(${PHASE_RGB[i]} / ${a})`;

const STATUS_TONE: Record<ConceptStatus, "muted" | "electric" | "amber" | "emerald" | "violet"> = { new: "muted", studying: "electric", weak: "amber", proficient: "emerald", mastered: "violet" };
const STATUS_LABEL: Record<ConceptStatus, string> = { new: "New", studying: "Studying", weak: "Needs work", proficient: "Proficient", mastered: "Mastered" };
const PLANS: StudyPlan[] = [15, 30, 60, 120];

const addDays = (iso: string, n: number) => new Date(new Date(iso + "T12:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default function RoadmapPage() {
  const s = useStore();
  const setProfile = useStore((x) => x.setProfile);
  const status = useMemo(() => roadmapStatus(s), [s]);
  const progress = useMemo(() => ROADMAP_PHASES.map((_, i) => phaseProgress(s, i)), [s]);

  /*
   * The day whose plan counts as "today". On schedule it is the calendar day; when the learner is
   * behind, it is the day in their active phase that covers their first unread concept, so the plan
   * never pushes them into material they are not ready for.
   */
  const activeDay = useMemo(() => {
    if (status.activePhase === status.calendarPhase) return status.calendarDay;
    const p = ROADMAP_PHASES[status.activePhase];
    const span = p.days[1] - p.days[0] + 1;
    const perDay = Math.max(1, Math.ceil(p.concepts.length / (span - 3)));
    const idx = p.concepts.findIndex((id) => !s.concepts[id]?.read);
    const offset = idx === -1 ? span - 3 : Math.min(span - 4, Math.floor(idx / perDay));
    return p.days[0] + offset;
  }, [status, s.concepts]);

  const [day, setDay] = useState(activeDay);
  const [phaseView, setPhaseView] = useState(status.activePhase);
  useEffect(() => setDay(activeDay), [activeDay]);

  const plan = useMemo(() => dayPlan(s, day), [s, day]);
  const planPhaseIdx = ROADMAP_PHASES.indexOf(plan.phase);
  const totalMins = plan.tasks.reduce((a, t) => a + t.minutes, 0);

  const start = s.profile.startDate.slice(0, 10);
  const today = todayKey(new Date(), s.profile.timezone);
  const active = useMemo(() => activeDays(s, s.profile.timezone), [s]);
  const dateOf = (n: number) => addDays(start, n - 1);

  const overall = Math.round(progress.reduce((a, p) => a + p.avgMastery, 0) / progress.length);
  const activeInProgramme = Array.from({ length: status.calendarDay }, (_, i) => dateOf(i + 1)).filter((d) => active.has(d)).length;
  const calendarPhase = status.calendarPhase === -1 ? ROADMAP_PHASES.length - 1 : status.calendarPhase;
  const readyPhaseTitle = ROADMAP_PHASES[status.readinessPhase].title;

  const pickPhase = (i: number) => {
    setPhaseView(i);
    const p = ROADMAP_PHASES[i];
    setDay(activeDay >= p.days[0] && activeDay <= p.days[1] ? activeDay : p.days[0]);
  };
  const goDay = (n: number) => {
    const d = Math.max(1, Math.min(90, n));
    setDay(d);
    setPhaseView(ROADMAP_PHASES.findIndex((p) => d >= p.days[0] && d <= p.days[1]));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My learning roadmap"
        title="Your 90-day programme"
        subtitle="Six phases from foundations to review. The calendar sets the pace, but your demonstrated mastery decides when you move on."
        actions={
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <span className="label" id="plan-label">
              Daily study plan
            </span>
            <Tabs size="sm" value={String(s.profile.dailyMinutes)} onChange={(v) => setProfile({ dailyMinutes: Number(v) as StudyPlan })} tabs={PLANS.map((m) => ({ id: String(m), label: `${m} min` }))} />
          </div>
        }
      />

      <Notice tone="amber" icon={<ShieldAlert className="h-4 w-4" />} title="This programme measures learning, not profit">
        Ninety days is enough to build a solid educational foundation, a tested process and honest records. It is not a promise that you will be profitable in 90 days, or at all. Many traders take years, and most never get there. Progress here means understanding you have demonstrated, not money made.
      </Notice>

      {/* STATUS HERO */}
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl" style={{ background: phaseColor(status.activePhase, 0.16) }} />
        <div className="relative grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center">
          <div className="flex items-center gap-5">
            <ProgressRing value={(status.calendarDay / 90) * 100} size={116} stroke={9} label={`Day ${status.calendarDay}`} sub="of 90" tone="emerald" />
            <div className="space-y-2.5 lg:hidden">
              <Mini label="Active days" value={`${activeInProgramme}/${status.calendarDay}`} />
              <Mini label="Avg mastery" value={`${overall}%`} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="muted">
                <CalendarDays className="h-3 w-3" /> Calendar: phase {calendarPhase + 1}
              </Badge>
              <Badge tone={status.behind ? "amber" : "emerald"}>
                <Compass className="h-3 w-3" /> Readiness: phase {status.readinessPhase + 1}
              </Badge>
            </div>
            <h2 className="mt-2.5 font-display text-xl font-semibold tracking-tight">
              Working on phase {status.activePhase + 1}: {ROADMAP_PHASES[status.activePhase].title}
            </h2>
            {status.behind ? (
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                <span className="font-medium text-amber">The calendar is ahead of you, and that&rsquo;s fine.</span> The roadmap adapts: you stay on <span className="text-ink">{readyPhaseTitle}</span> until its concepts are read and averaging 60% mastery. Moving on before the foundations hold would only make the later phases harder. Steady, honest progress beats keeping up with a date.
              </p>
            ) : (
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{ROADMAP_PHASES[status.activePhase].focus} A phase counts as ready when every concept is read and average mastery reaches 60%.</p>
            )}
          </div>
          <div className="hidden gap-6 lg:flex">
            <Mini label="Active days" value={`${activeInProgramme}/${status.calendarDay}`} />
            <Mini label="Avg mastery" value={`${overall}%`} />
            <Mini label="Phases ready" value={`${progress.filter((p) => p.ready).length}/6`} />
          </div>
        </div>
      </section>

      {/* PHASE TRACK */}
      <section aria-labelledby="track-h">
        <h2 id="track-h" className="sr-only">
          Phase track
        </h2>
        <ol className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-6">
          {ROADMAP_PHASES.map((p, i) => {
            const pr = progress[i];
            const isActive = i === status.activePhase;
            const isCal = i === calendarPhase;
            const locked = i > status.readinessPhase;
            const selected = i === phaseView;
            return (
              <li key={p.n} className="relative">
                <button
                  onClick={() => pickPhase(i)}
                  aria-pressed={selected}
                  className={cn("card card-hover relative flex h-full w-full flex-col overflow-hidden p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", selected && "border-transparent")}
                  style={selected ? { boxShadow: `0 0 0 1px ${phaseColor(i, 0.6)}, 0 10px 30px -12px ${phaseColor(i, 0.5)}` } : undefined}
                >
                  <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: phaseColor(i, pr.ready ? 1 : isActive ? 0.85 : 0.35) }} />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-faint">
                      Days {p.days[0]}–{p.days[1]}
                    </span>
                    {pr.ready ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald" aria-label="Ready" />
                    ) : locked ? (
                      <Lock className="h-3.5 w-3.5 text-faint" aria-label="Not yet unlocked" />
                    ) : isActive ? (
                      <span className="h-2 w-2 animate-pulse-dot rounded-full" style={{ background: phaseColor(i) }} aria-label="Current phase" />
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-semibold tabular-nums" style={{ color: phaseColor(i) }}>
                      {p.n}
                    </span>
                    <span className="text-[13px] font-medium leading-snug">{p.title}</span>
                  </div>
                  <div className="mt-auto pt-4">
                    <div className="mb-1 flex justify-between text-[11px] text-muted">
                      <span>Mastery</span>
                      <span className="tabular-nums">{pr.avgMastery}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-panel-2">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pr.avgMastery}%`, background: phaseColor(i) }} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                      <span className="tabular-nums">
                        {pr.read}/{pr.total} read
                      </span>
                      {pr.ready && <Badge tone="emerald">Ready</Badge>}
                      {isActive && !pr.ready && <Badge tone="electric">Current</Badge>}
                      {isCal && !isActive && <Badge tone="amber">Calendar</Badge>}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        {/* DAY PLAN */}
        <Card
          glow="emerald"
          title={
            <span className="flex items-center gap-2">
              <Route className="h-4 w-4 text-emerald" />
              {day === activeDay ? "Today's plan" : `Plan for day ${day}`}
            </span>
          }
          subtitle={day === activeDay && activeDay !== status.calendarDay ? `Programme day ${day} (adapted from calendar day ${status.calendarDay}) · ${s.profile.dailyMinutes}-minute plan` : `Day ${day} · ${fmtDate(dateOf(day))} · ${s.profile.dailyMinutes}-minute plan`}
          action={
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" onClick={() => goDay(day - 1)} disabled={day <= 1} aria-label="Previous day" className="h-8 w-8">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {day !== activeDay && (
                <Button size="sm" variant="outline" onClick={() => goDay(activeDay)}>
                  Today
                </Button>
              )}
              <Button size="icon" variant="ghost" onClick={() => goDay(day + 1)} disabled={day >= 90} aria-label="Next day" className="h-8 w-8">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel-2/50 px-3 py-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: phaseColor(planPhaseIdx) }} />
            <span className="min-w-0 flex-1 text-xs text-muted">
              <span className="font-medium text-ink">
                Phase {plan.phase.n}: {plan.phase.title}
              </span>
              {plan.isReview ? " · review day" : ` · ${plan.phase.focus}`}
            </span>
            {planPhaseIdx > status.readinessPhase && (
              <Badge tone="amber">
                <Lock className="h-3 w-3" /> Preview
              </Badge>
            )}
          </div>
          {planPhaseIdx > status.readinessPhase && <p className="mb-3 text-xs leading-relaxed text-amber/90">This day belongs to a phase you haven&rsquo;t unlocked yet. You can look ahead, but your active work stays in phase {status.readinessPhase + 1} until it&rsquo;s ready.</p>}
          <ol className="space-y-2">
            {plan.tasks.map((t, i) => (
              <li key={i}>
                <Link prefetch={false} href={t.href} className="group flex items-center gap-3 rounded-xl border border-line bg-panel/70 px-3.5 py-3 transition hover:border-emerald/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-panel-2 font-mono text-[11px] text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-sm group-hover:text-emerald">{t.label}</span>
                  <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted">
                    <Clock className="h-3 w-3" />
                    {t.minutes} min
                  </span>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-emerald sm:block" />
                </Link>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
            <span>
              {plan.tasks.length} tasks · <span className="tabular-nums text-ink">{totalMins} min</span>
            </span>
            <span className="hidden text-faint sm:inline">Change the plan length at the top of the page</span>
          </div>
        </Card>

        {/* 90-DAY GRID */}
        <Card
          title={
            <span className="flex items-center gap-2">
              <MapIcon className="h-4 w-4 text-electric" /> 90-day map
            </span>
          }
          subtitle="Select any day to see its plan. Past days show whether you studied."
        >
          <div role="group" aria-label="Programme days" className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {Array.from({ length: 90 }, (_, k) => {
              const n = k + 1;
              const pi = ROADMAP_PHASES.findIndex((p) => n >= p.days[0] && n <= p.days[1]);
              const date = dateOf(n);
              const isToday = date === today;
              const past = date < today;
              const did = active.has(date);
              const sel = n === day;
              return (
                <button
                  key={n}
                  aria-pressed={sel}
                  onClick={() => goDay(n)}
                  aria-label={`Day ${n}, ${fmtDate(date)}, phase ${pi + 1}${isToday ? ", today" : ""}${past || isToday ? (did ? ", studied" : ", no activity") : ""}`}
                  className={cn("relative flex aspect-square items-center justify-center rounded-md text-[10px] tabular-nums transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/60", sel && "ring-2 ring-ink/80 ring-offset-1 ring-offset-panel")}
                  style={{
                    background: did ? phaseColor(pi, 0.85) : past ? phaseColor(pi, 0.08) : phaseColor(pi, isToday ? 0.35 : 0.2),
                    color: did ? "rgb(0 0 0 / .8)" : past ? "rgb(var(--faint))" : "rgb(var(--ink) / .85)",
                    boxShadow: isToday ? `0 0 0 2px ${phaseColor(pi)}` : undefined,
                  }}
                >
                  {past && !did ? <span className="absolute inset-0 rounded-md bg-[repeating-linear-gradient(135deg,transparent_0_3px,rgb(var(--line)/.6)_3px_4px)]" aria-hidden /> : null}
                  <span className="relative">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted">
            <Legend swatch={<span className="h-3 w-3 rounded-sm" style={{ background: phaseColor(0, 0.85) }} />} label="Studied" />
            <Legend swatch={<span className="h-3 w-3 rounded-sm bg-[repeating-linear-gradient(135deg,transparent_0_2px,rgb(var(--line))_2px_3px)]" />} label="Past, no activity" />
            <Legend swatch={<span className="h-3 w-3 rounded-sm" style={{ background: phaseColor(0, 0.2) }} />} label="Upcoming" />
            <Legend swatch={<span className="h-3 w-3 rounded-sm" style={{ boxShadow: `0 0 0 2px ${phaseColor(0)}` }} />} label="Today" />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-line pt-3">
            {ROADMAP_PHASES.map((p, i) => (
              <span key={p.n} className="flex items-center gap-1.5 text-[11px] text-faint">
                <span className="h-2 w-2 rounded-full" style={{ background: phaseColor(i) }} />
                {p.n}. {p.title.split(/[,&]/)[0].trim()}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* PHASE CONCEPTS */}
      <Card
        title={
          <span className="flex items-center gap-2">
            <Sprout className="h-4 w-4" style={{ color: phaseColor(phaseView) }} />
            Phase {ROADMAP_PHASES[phaseView].n} concepts: {ROADMAP_PHASES[phaseView].title}
          </span>
        }
        subtitle={ROADMAP_PHASES[phaseView].focus}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Tabs size="sm" value={String(phaseView)} onChange={(v) => setPhaseView(Number(v))} tabs={ROADMAP_PHASES.map((p, i) => ({ id: String(i), label: <><span className="hidden sm:inline">Phase </span>{p.n}</> }))} />
        </div>
        <PhaseSummary i={phaseView} pr={progress[phaseView]} />
        {ROADMAP_PHASES[phaseView].concepts.length === 0 ? (
          <p className="text-sm text-muted">No academy concepts are assigned to this phase yet; it focuses on applied practice.</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {ROADMAP_PHASES[phaseView].concepts.map((id) => {
              const c = CONCEPT_MAP.get(id);
              if (!c) return null;
              const st = s.concepts[id];
              const status = conceptStatus(st);
              const m = masteryOf(st);
              return (
                <li key={id}>
                  <Link prefetch={false} href={`/academy/${id}`} className="group flex h-full flex-col rounded-xl border border-line bg-panel-2/40 p-3.5 transition hover:border-faint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50">
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0 text-sm font-medium leading-snug group-hover:text-emerald">{c.title}</span>
                      <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
                    </div>
                    <span className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{c.short}</span>
                    <span className="mt-auto flex items-center gap-2 pt-3">
                      <Progress value={m} height={4} tone={status === "weak" ? "amber" : "emerald"} className="flex-1" />
                      <span className="w-9 text-right text-[11px] tabular-nums text-muted">{m}%</span>
                      <span className="flex items-center gap-1 text-[11px] text-faint">
                        <Clock className="h-3 w-3" />
                        {c.minutes}m
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <Principle icon={<Flag className="h-4 w-4 text-emerald" />} title="Readiness over dates" body="Each phase opens only when the previous one is read and averages 60% mastery from graded work." />
        <Principle icon={<Sparkles className="h-4 w-4 text-electric" />} title="Plans scale with time" body="Pick 15, 30, 60 or 120 minutes. Tasks and timings change; the order of learning does not." />
        <Principle icon={<ShieldAlert className="h-4 w-4 text-amber" />} title="Education, not a promise" body="Finishing the programme means you understand and can test ideas. It does not mean you will make money." />
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="font-display text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      {swatch}
      {label}
    </span>
  );
}

function PhaseSummary({ i, pr }: { i: number; pr: { avgMastery: number; read: number; total: number; ready: boolean } }) {
  const p = ROADMAP_PHASES[i];
  return (
    <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-line bg-panel-2/40 p-3 text-center sm:max-w-md">
      <div>
        <div className="label text-[10px]">Days</div>
        <div className="mt-0.5 font-mono text-sm">
          {p.days[0]}–{p.days[1]}
        </div>
      </div>
      <div>
        <div className="label text-[10px]">Read</div>
        <div className="mt-0.5 text-sm tabular-nums">
          {pr.read}/{pr.total}
        </div>
      </div>
      <div>
        <div className="label text-[10px]">Mastery</div>
        <div className={cn("mt-0.5 text-sm tabular-nums", pr.ready && "text-emerald")}>
          {pr.avgMastery}% {pr.ready && "· ready"}
        </div>
      </div>
    </div>
  );
}

function Principle({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
    </div>
  );
}
