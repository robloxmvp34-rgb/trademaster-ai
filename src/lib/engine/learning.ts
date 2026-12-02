import { CONCEPTS, CONCEPT_MAP, QUESTIONS, STRATEGY_MAP } from "@/lib/content";
import { LEVELS } from "@/lib/content/syllabus";
import type { QuizQuestion, SkillKey } from "@/types/content";
import type { AppState, ConceptStat, SkillScores, SrsCard } from "@/store/types";
import { computeStats } from "./stats";

/* ---------------- dates ---------------- */

export const todayKey = (d = new Date(), tz = "Europe/London") =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export const daysBetween = (a: string, b: string) => Math.round((new Date(b + "T12:00:00Z").getTime() - new Date(a + "T12:00:00Z").getTime()) / 86400000);

export function lastNDays(n: number, tz?: string) {
  const out: string[] = [];
  const now = Date.now();
  for (let k = n - 1; k >= 0; k--) out.push(todayKey(new Date(now - k * 86400000), tz));
  return out;
}

/* ---------------- mastery ---------------- */

export const MASTERY_RULES = {
  minAttempts: 6,
  masteredScore: 80,
  weakEwma: 0.6,
  weakMinAttempts: 3,
  lessonQuizPass: 0.8,
};

export const emptyStat = (): ConceptStat => ({ attempts: 0, correct: 0, ewma: 0, lastSeen: null, read: false, readAt: null, lessonQuizBest: null, minutes: 0 });

/** Mastery 0–100. Reading alone gives nothing: understanding must be demonstrated. */
export function masteryOf(s?: ConceptStat): number {
  if (!s || s.attempts === 0) return 0;
  const confidence = Math.min(1, s.attempts / MASTERY_RULES.minAttempts);
  return Math.round(100 * s.ewma * confidence);
}

export type ConceptStatus = "new" | "studying" | "weak" | "proficient" | "mastered";

export function conceptStatus(s?: ConceptStat): ConceptStatus {
  if (!s || (!s.read && s.attempts === 0)) return "new";
  const m = masteryOf(s);
  if (m >= MASTERY_RULES.masteredScore && s.attempts >= MASTERY_RULES.minAttempts && (s.lessonQuizBest ?? 0) >= MASTERY_RULES.lessonQuizPass) return "mastered";
  if (s.attempts >= MASTERY_RULES.weakMinAttempts && s.ewma < MASTERY_RULES.weakEwma) return "weak";
  if (m >= 60) return "proficient";
  return "studying";
}

export function updateConceptStat(s: ConceptStat | undefined, correct: boolean): ConceptStat {
  const base = s ?? emptyStat();
  // first answers move the average quickly; later ones are recency-weighted
  const alpha = base.attempts < 3 ? 0.5 : 0.3;
  return { ...base, attempts: base.attempts + 1, correct: base.correct + (correct ? 1 : 0), ewma: base.ewma * (1 - alpha) + (correct ? 1 : 0) * alpha, lastSeen: new Date().toISOString() };
}

/* ---------------- spaced repetition (SM-2 inspired) ---------------- */

export function scheduleCard(card: SrsCard | undefined, correct: boolean): SrsCard {
  const now = Date.now();
  const c = card ?? { due: new Date(now).toISOString(), interval: 0, ease: 2.4, reps: 0, lapses: 0 };
  if (!correct) {
    return { ...c, reps: 0, lapses: c.lapses + 1, interval: 0, ease: Math.max(1.3, c.ease - 0.2), due: new Date(now + 10 * 60000).toISOString() };
  }
  const reps = c.reps + 1;
  const interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(Math.max(1, c.interval) * c.ease);
  return { ...c, reps, interval, ease: Math.min(3, c.ease + 0.05), due: new Date(now + interval * 86400000).toISOString() };
}

export function dueQuestions(state: AppState, limit = 50): QuizQuestion[] {
  const now = new Date().toISOString();
  return Object.entries(state.srs)
    .filter(([, c]) => c.due <= now)
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([id]) => QUESTIONS.find((q) => q.id === id))
    .filter((q): q is QuizQuestion => !!q)
    .slice(0, limit);
}

/* ---------------- quiz assembly ---------------- */

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}

export function studiedConceptIds(state: AppState) {
  return CONCEPTS.filter((c) => state.concepts[c.id]?.read || (state.concepts[c.id]?.attempts ?? 0) > 0).map((c) => c.id);
}

export function weakConcepts(state: AppState) {
  return CONCEPTS.filter((c) => conceptStatus(state.concepts[c.id]) === "weak")
    .map((c) => ({ concept: c, stat: state.concepts[c.id] }))
    .sort((a, b) => a.stat.ewma - b.stat.ewma);
}

/**
 * Adaptive quiz: due spaced-repetition cards → questions from weak concepts → questions linked to open mistakes →
 * fresh questions from studied concepts → (if nothing studied) the first lessons.
 */
export function buildAdaptiveQuiz(state: AppState, size: number, scope?: string[]): QuizQuestion[] {
  const picked = new Map<string, QuizQuestion>();
  const add = (qs: QuizQuestion[], max: number) => {
    for (const q of qs) {
      if (picked.size >= size || max <= 0) break;
      if (scope && !scope.includes(q.conceptId)) continue;
      if (!picked.has(q.id)) {
        picked.set(q.id, q);
        max--;
      }
    }
  };
  add(dueQuestions(state), Math.ceil(size * 0.4));
  const weak = weakConcepts(state).map((w) => w.concept.id);
  add(shuffle(QUESTIONS.filter((q) => weak.includes(q.conceptId))), Math.ceil(size * 0.3));
  const mistakeQs = state.mistakes.filter((m) => !m.resolved && m.questionId).map((m) => m.questionId as string);
  add(shuffle(QUESTIONS.filter((q) => mistakeQs.includes(q.id))), Math.ceil(size * 0.2));
  const studied = studiedConceptIds(state);
  const unseen = QUESTIONS.filter((q) => studied.includes(q.conceptId) && !state.srs[q.id]);
  add(shuffle(unseen), size);
  add(shuffle(QUESTIONS.filter((q) => studied.includes(q.conceptId))), size);
  if (picked.size < size) {
    const pool = scope ? QUESTIONS.filter((q) => scope.includes(q.conceptId)) : QUESTIONS.filter((q) => CONCEPTS.slice(0, Math.max(3, studied.length + 2)).some((c) => c.id === q.conceptId));
    add(shuffle(pool), size);
  }
  return shuffle([...picked.values()]);
}

/* ---------------- XP & levels ---------------- */

export const XP = {
  lessonRead: 20,
  quizCorrect: 10,
  quizAttempt: 2,
  practiceComplete: 15,
  practiceCorrect: 10,
  journalEntry: 15,
  noTradeDiscipline: 20,
  riskWithinPlan: 10,
  videoWatched: 10,
  videoMastered: 25,
  mistakeReviewed: 8,
  checklistComplete: 50,
  examPassed: 60,
} as const;

export function xpLevel(xp: number) {
  // level n starts at 100 * (n-1)^2 * 1.5
  let n = 1;
  while (150 * n * n <= xp) n++;
  const start = 150 * (n - 1) * (n - 1);
  const next = 150 * n * n;
  return { level: n, progress: (xp - start) / (next - start), toNext: next - xp, next };
}

export const KNOWLEDGE_TITLES = ["Newcomer", "Foundation", "Technician", "Liquidity Reader", "System Builder", "Disciplined Trader"];

export function knowledgeLevel(state: AppState) {
  // A level counts as achieved when ≥70% of its concepts are proficient or mastered.
  let achieved = 0;
  for (const L of LEVELS) {
    const list = CONCEPTS.filter((c) => c.level === L.id);
    const ok = list.filter((c) => ["proficient", "mastered"].includes(conceptStatus(state.concepts[c.id]))).length;
    if (ok / list.length >= 0.7) achieved = L.id;
    else break;
  }
  return { level: achieved, title: KNOWLEDGE_TITLES[achieved] };
}

/* ---------------- streaks & study time ---------------- */

export function activeDays(state: AppState, tz?: string) {
  const set = new Set<string>(Object.keys(state.studyLog).filter((d) => state.studyLog[d] > 0));
  for (const a of state.activity) set.add(todayKey(new Date(a.t), tz));
  return set;
}

export function streak(state: AppState) {
  const tz = state.profile.timezone;
  const days = activeDays(state, tz);
  let cur = 0;
  const now = Date.now();
  const today = todayKey(new Date(now), tz);
  let k = days.has(today) ? 0 : 1; // streak survives until the end of today
  while (days.has(todayKey(new Date(now - k * 86400000), tz))) {
    cur++;
    k++;
  }
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && daysBetween(sorted[i - 1], sorted[i]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return { current: cur, best: Math.max(best, cur), activeToday: days.has(today) };
}

export const totalMinutes = (state: AppState) => Object.values(state.studyLog).reduce((a, b) => a + b, 0);

/* ---------------- accuracy & skills ---------------- */

export function accuracy(state: AppState, filter: (a: AppState["activity"][number]) => boolean) {
  const list = state.activity.filter((a) => filter(a) && typeof a.correct === "boolean");
  return { n: list.length, acc: list.length ? list.filter((a) => a.correct).length / list.length : null };
}

export const quizAccuracy = (s: AppState) => accuracy(s, (a) => a.type === "quiz_answer");
export const chartAccuracy = (s: AppState) => accuracy(s, (a) => a.type === "practice" && a.mode === "identify");
export const predictionAccuracy = (s: AppState) => accuracy(s, (a) => a.type === "practice" && a.mode === "predict");

export function paperStats(state: AppState) {
  return computeStats(state.journal.filter((t) => t.simulated && t.result !== "open").map((t) => ({ date: t.date, pnl: t.pnl, r: t.rMultiple, followedPlan: t.followedPlan })), state.plan.accountSize);
}

/** Risk score: share of logged/simulated trades whose risk respected the plan and had a valid stop and minimum R:R. */
export function riskScore(state: AppState) {
  const trades = state.journal.filter((t) => t.simulated);
  const practice = state.practice.filter((p) => p.mode === "trade");
  if (!trades.length && !practice.length) return null;
  const tScore = trades.length ? trades.filter((t) => t.riskPct <= state.plan.riskPerTradePct + 1e-9 && (t.rr ?? 0) >= state.plan.minRR).length / trades.length : null;
  const pScore = practice.length ? practice.reduce((a, p) => a + p.score, 0) / practice.length / 100 : null;
  const parts = [tScore, pScore].filter((x): x is number => x !== null);
  return Math.round((100 * parts.reduce((a, b) => a + b, 0)) / parts.length);
}

/** Discipline score: plan adherence, honest journaling, respecting daily limits, sensible no-trade calls. */
export function disciplineScore(state: AppState) {
  const trades = state.journal;
  const signals: number[] = [];
  if (trades.length) signals.push(trades.filter((t) => t.followedPlan).length / trades.length);
  const journaled = trades.filter((t) => t.reason.trim().length > 10 && t.emotion).length;
  if (trades.length) signals.push(journaled / trades.length);
  // max trades per day respected
  const perDay = new Map<string, number>();
  for (const t of trades) perDay.set(t.date.slice(0, 10), (perDay.get(t.date.slice(0, 10)) ?? 0) + 1);
  if (perDay.size) signals.push([...perDay.values()].filter((n) => n <= state.plan.maxTradesPerDay).length / perDay.size);
  const psych = CONCEPTS.filter((c) => c.level === 5).map((c) => masteryOf(state.concepts[c.id]) / 100);
  if (psych.some((x) => x > 0)) signals.push(psych.reduce((a, b) => a + b, 0) / psych.length);
  if (!signals.length) return null;
  return Math.round((100 * signals.reduce((a, b) => a + b, 0)) / signals.length);
}

export const SKILL_LABELS: Record<SkillKey, string> = {
  technical: "Technical analysis",
  structure: "Market structure",
  liquidity: "Liquidity",
  risk: "Risk management",
  psychology: "Psychology",
  execution: "Strategy execution",
  reading: "Chart reading",
  management: "Trade management",
};

export function skillScores(state: AppState): SkillScores {
  const acc: Record<string, { sum: number; n: number }> = {};
  for (const c of CONCEPTS)
    for (const s of c.skills) {
      acc[s] ??= { sum: 0, n: 0 };
      acc[s].sum += masteryOf(state.concepts[c.id]);
      acc[s].n++;
    }
  const out = {} as SkillScores;
  (Object.keys(SKILL_LABELS) as SkillKey[]).forEach((k) => (out[k] = acc[k] ? Math.round(acc[k].sum / acc[k].n) : 0));
  const chart = chartAccuracy(state);
  if (chart.n >= 3 && chart.acc !== null) out.reading = Math.round(0.5 * out.reading + 50 * chart.acc);
  const r = riskScore(state);
  if (r !== null) out.risk = Math.round(0.5 * out.risk + 0.5 * r);
  const tradePractice = state.practice.filter((p) => p.mode === "trade" || p.mode === "replay");
  if (tradePractice.length >= 3) {
    const s = tradePractice.reduce((a, p) => a + p.score, 0) / tradePractice.length;
    out.execution = Math.round(0.5 * out.execution + 0.5 * s);
    out.management = Math.round(0.6 * out.management + 0.4 * s);
  }
  return out;
}

/* ---------------- recommendations ---------------- */

export function nextLesson(state: AppState) {
  return CONCEPTS.find((c) => !state.concepts[c.id]?.read) ?? CONCEPTS.find((c) => conceptStatus(state.concepts[c.id]) !== "mastered") ?? CONCEPTS[0];
}

export function recommendation(state: AppState) {
  const weak = weakConcepts(state);
  if (weak.length) {
    const w = weak[0];
    return { kind: "revise" as const, concept: w.concept, reason: `Your recent accuracy on ${w.concept.title} is ${Math.round(w.stat.ewma * 100)}%. Revise it before moving on.` };
  }
  const n = nextLesson(state);
  return { kind: "learn" as const, concept: n, reason: state.concepts[n.id]?.read ? "Reading is done: now demonstrate understanding with practice." : "Next lesson in your roadmap." };
}

/* ---------------- daily checklist (auto-completing from real activity) ---------------- */

export interface ChecklistItem {
  id: string;
  label: string;
  href: string;
  target: number;
  done: number;
  complete: boolean;
  auto: boolean;
}

export function dailyChecklist(state: AppState): ChecklistItem[] {
  const tz = state.profile.timezone;
  const today = todayKey(new Date(), tz);
  const act = state.activity.filter((a) => todayKey(new Date(a.t), tz) === today);
  const count = (f: (a: AppState["activity"][number]) => boolean) => act.filter(f).length;
  const m = state.profile.dailyMinutes;
  const scale = m === 15 ? 0 : m === 30 ? 1 : m === 60 ? 2 : 3;
  const quizN = [5, 5, 10, 15][scale];
  const chartN = [1, 3, 5, 8][scale];
  const manual = state.checklistOverrides[today] ?? [];
  const items: Omit<ChecklistItem, "complete">[] = [
    { id: "learn", label: "Learn one new trading concept", href: `/academy/${recommendation(state).concept.id}`, target: 1, done: count((a) => a.type === "lesson_read"), auto: true },
    { id: "quiz", label: `Answer ${quizN} adaptive questions`, href: "/challenges", target: quizN, done: count((a) => a.type === "quiz_answer"), auto: true },
    { id: "chart", label: `Complete ${chartN} chart exercises`, href: "/practice", target: chartN, done: count((a) => a.type === "practice"), auto: true },
  ];
  if (scale >= 1) items.push({ id: "video", label: "Watch one recommended educational video", href: "/videos", target: 1, done: count((a) => a.type === "video_watched"), auto: true });
  if (scale >= 1) items.push({ id: "strategy", label: "Practise one strategy scenario", href: "/strategies", target: 1, done: count((a) => a.type === "strategy_practice" || (a.type === "practice" && a.mode === "trade")), auto: true });
  const openMistakes = state.mistakes.filter((x) => !x.resolved).length;
  if (openMistakes) items.push({ id: "mistakes", label: "Review previous mistakes", href: "/mistakes", target: Math.min(3, openMistakes), done: count((a) => a.type === "mistake_review"), auto: true });
  items.push({ id: "journal", label: "Complete your trading journal or reflection", href: "/journal", target: 1, done: count((a) => a.type === "journal" || a.type === "note"), auto: true });
  return items.map((i) => {
    const done = manual.includes(i.id) ? i.target : Math.min(i.done, i.target);
    return { ...i, done, complete: done >= i.target };
  });
}

/* ---------------- 90-day roadmap ---------------- */

export const ROADMAP_PHASES = [
  { n: 1, days: [1, 15] as const, title: "Trading foundations", concepts: CONCEPTS.filter((c) => c.level === 1).map((c) => c.id), focus: "Markets, candles, orders, units, leverage and basic risk." },
  { n: 2, days: [16, 30] as const, title: "Technical analysis & market structure", concepts: CONCEPTS.filter((c) => c.level === 2).map((c) => c.id), focus: "Structure, levels, indicators and multi-timeframe reading." },
  { n: 3, days: [31, 45] as const, title: "Liquidity, order blocks & fair value gaps", concepts: CONCEPTS.filter((c) => c.level === 3 && c.module !== "Ranges, Time & Models").map((c) => c.id), focus: "Liquidity pools, sweeps, imbalances and blocks." },
  { n: 4, days: [46, 60] as const, title: "Strategy development & execution", concepts: [...CONCEPTS.filter((c) => c.module === "Ranges, Time & Models" || c.module === "Building a View").map((c) => c.id)], focus: "Session models, bias, confluence and choosing 1–2 strategies." },
  { n: 5, days: [61, 75] as const, title: "Backtesting & paper trading", concepts: CONCEPTS.filter((c) => c.module === "Evidence & Statistics").map((c) => c.id), focus: "Evidence, statistics, backtests and simulated execution." },
  { n: 6, days: [76, 90] as const, title: "Psychology, consistency & review", concepts: CONCEPTS.filter((c) => c.level === 5).map((c) => c.id), focus: "Emotional control, routine and a full performance review." },
];

export function phaseProgress(state: AppState, phaseIdx: number) {
  const p = ROADMAP_PHASES[phaseIdx];
  const ms = p.concepts.map((id) => masteryOf(state.concepts[id]));
  const read = p.concepts.filter((id) => state.concepts[id]?.read).length;
  const avg = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : 0;
  return { avgMastery: Math.round(avg), read, total: p.concepts.length, ready: avg >= 60 && read === p.concepts.length };
}

export function roadmapStatus(state: AppState) {
  const calendarDay = Math.min(90, Math.max(1, daysBetween(state.profile.startDate.slice(0, 10), todayKey(new Date(), state.profile.timezone)) + 1));
  const calendarPhase = ROADMAP_PHASES.findIndex((p) => calendarDay >= p.days[0] && calendarDay <= p.days[1]);
  // adaptive: you are in the first phase that is not "ready", regardless of the calendar
  let readinessPhase = ROADMAP_PHASES.findIndex((_, i) => !phaseProgress(state, i).ready);
  if (readinessPhase === -1) readinessPhase = ROADMAP_PHASES.length - 1;
  const activePhase = Math.min(calendarPhase === -1 ? 5 : calendarPhase, readinessPhase);
  return { calendarDay, calendarPhase, readinessPhase, activePhase, behind: readinessPhase < calendarPhase };
}

/** Concrete tasks for a given programme day, sized to the study plan. */
export function dayPlan(state: AppState, day: number) {
  const phase = ROADMAP_PHASES.find((p) => day >= p.days[0] && day <= p.days[1]) ?? ROADMAP_PHASES[0];
  const offset = day - phase.days[0];
  const span = phase.days[1] - phase.days[0] + 1;
  const perDay = Math.max(1, Math.ceil(phase.concepts.length / (span - 3)));
  const isReview = offset >= span - 3;
  const conceptIds = isReview ? [] : phase.concepts.slice(offset * perDay, offset * perDay + perDay);
  const m = state.profile.dailyMinutes;
  const tasks: { label: string; minutes: number; href: string }[] = [];
  if (isReview) {
    tasks.push({ label: `Phase review quiz: ${phase.title}`, minutes: Math.round(m * 0.5), href: "/challenges?mode=revision" });
    tasks.push({ label: "Revise your weakest concepts from this phase", minutes: Math.round(m * 0.3), href: "/mistakes" });
    tasks.push({ label: "Write a reflection note on what you learned", minutes: Math.round(m * 0.2), href: "/notes" });
  } else {
    for (const id of conceptIds) tasks.push({ label: `Lesson: ${CONCEPT_MAP.get(id)?.title}`, minutes: Math.round((m * 0.45) / conceptIds.length), href: `/academy/${id}` });
    tasks.push({ label: "Adaptive quiz", minutes: Math.round(m * 0.2), href: "/challenges" });
    tasks.push({ label: "Chart practice lab", minutes: Math.round(m * 0.25), href: "/practice" });
    if (m >= 60) tasks.push({ label: "Educational video + notes", minutes: Math.round(m * 0.1), href: "/videos" });
    if (phase.n >= 4 && m >= 30) tasks.push({ label: "Replay / backtest session with your focus strategy", minutes: Math.round(m * 0.2), href: "/backtesting" });
  }
  return { phase, conceptIds, tasks, isReview };
}

/* ---------------- achievements ---------------- */

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
  check: (s: AppState) => boolean;
}

const count = (s: AppState, t: string) => s.activity.filter((a) => a.type === t).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-lesson", title: "First Step", desc: "Read your first lesson", icon: "BookOpen", check: (s) => count(s, "lesson_read") >= 1 },
  { id: "ten-lessons", title: "Studious", desc: "Read 10 lessons", icon: "Library", check: (s) => count(s, "lesson_read") >= 10 },
  { id: "foundations", title: "Solid Foundations", desc: "Reach knowledge level 1", icon: "Layers", check: (s) => knowledgeLevel(s).level >= 1 },
  { id: "first-mastery", title: "Mastery", desc: "Master your first concept with demonstrated understanding", icon: "Award", check: (s) => CONCEPTS.some((c) => conceptStatus(s.concepts[c.id]) === "mastered") },
  { id: "ten-mastery", title: "Deep Knowledge", desc: "Master 10 concepts", icon: "Gem", check: (s) => CONCEPTS.filter((c) => conceptStatus(s.concepts[c.id]) === "mastered").length >= 10 },
  { id: "q100", title: "Centurion", desc: "Answer 100 questions", icon: "Target", check: (s) => count(s, "quiz_answer") >= 100 },
  { id: "streak3", title: "Habit Forming", desc: "3-day learning streak", icon: "Flame", check: (s) => streak(s).best >= 3 },
  { id: "streak7", title: "Week Warrior", desc: "7-day learning streak", icon: "Flame", check: (s) => streak(s).best >= 7 },
  { id: "streak30", title: "Unbreakable", desc: "30-day learning streak", icon: "Crown", check: (s) => streak(s).best >= 30 },
  { id: "chart10", title: "Chart Reader", desc: "Complete 10 chart exercises", icon: "CandlestickChart", check: (s) => count(s, "practice") >= 10 },
  { id: "patience", title: "Patience Pays", desc: "Choose 'no trade' when conditions were unsuitable", icon: "Hourglass", check: (s) => count(s, "no_trade") >= 1 },
  { id: "patience5", title: "Sniper Discipline", desc: "Five well-judged 'no trade' decisions", icon: "Shield", check: (s) => count(s, "no_trade") >= 5 },
  { id: "journal1", title: "Honest Record", desc: "Write your first journal entry", icon: "NotebookPen", check: (s) => s.journal.length >= 1 },
  { id: "journal20", title: "Reflective Trader", desc: "20 journal entries with reasons and emotions", icon: "NotebookTabs", check: (s) => s.journal.filter((t) => t.reason && t.emotion).length >= 20 },
  { id: "risk-respect", title: "Capital Guardian", desc: "10 simulated trades within your risk plan", icon: "ShieldCheck", check: (s) => s.journal.filter((t) => t.simulated && t.riskPct <= s.plan.riskPerTradePct).length >= 10 },
  { id: "plan", title: "Plan Your Trade", desc: "Build your trading plan with 1–2 focus strategies", icon: "ClipboardList", check: (s) => s.plan.focusStrategies.length >= 1 && s.plan.focusStrategies.length <= 2 && s.plan.rules.length >= 3 },
  { id: "backtest30", title: "Evidence Seeker", desc: "Log 30 backtest trades in one session", icon: "FlaskConical", check: (s) => s.backtests.some((b) => b.trades.length >= 30) },
  { id: "mistakes-fixed", title: "Learning from Errors", desc: "Resolve 5 mistakes through revision", icon: "RefreshCcw", check: (s) => s.mistakes.filter((m) => m.resolved).length >= 5 },
  { id: "video5", title: "Scholar", desc: "Mark 5 videos as mastered", icon: "PlaySquare", check: (s) => s.videos.filter((v) => v.mastered).length >= 5 },
  { id: "exam", title: "Examined", desc: "Pass a monthly mastery exam", icon: "GraduationCap", check: (s) => s.exams.some((e) => e.kind === "monthly" && e.passed) },
];

/* ---------------- reports ---------------- */

export function periodReport(state: AppState, days: number) {
  const tz = state.profile.timezone;
  const keys = new Set(lastNDays(days, tz));
  const prevKeys = new Set(lastNDays(days * 2, tz).slice(0, days));
  const inP = state.activity.filter((a) => keys.has(todayKey(new Date(a.t), tz)));
  const inPrev = state.activity.filter((a) => prevKeys.has(todayKey(new Date(a.t), tz)));
  const acc = (list: typeof inP, f: (a: (typeof inP)[number]) => boolean) => {
    const l = list.filter((a) => f(a) && typeof a.correct === "boolean");
    return { n: l.length, acc: l.length ? l.filter((a) => a.correct).length / l.length : null };
  };
  const conceptsLearned = [...new Set(inP.filter((a) => a.type === "lesson_read").map((a) => a.conceptId!))].map((id) => CONCEPT_MAP.get(id)?.title ?? id);
  const perConcept = new Map<string, { c: number; n: number }>();
  for (const a of inP)
    if (a.conceptId && typeof a.correct === "boolean") {
      const v = perConcept.get(a.conceptId) ?? { c: 0, n: 0 };
      v.n++;
      if (a.correct) v.c++;
      perConcept.set(a.conceptId, v);
    }
  const ranked = [...perConcept.entries()].filter(([, v]) => v.n >= 2).map(([id, v]) => ({ id, title: CONCEPT_MAP.get(id)?.title ?? id, acc: v.c / v.n, n: v.n }));
  const strongest = [...ranked].sort((a, b) => b.acc - a.acc).slice(0, 3);
  const weakest = [...ranked].sort((a, b) => a.acc - b.acc).filter((r) => r.acc < 0.75).slice(0, 3);
  const mistakes = state.mistakes.filter((m) => keys.has(todayKey(new Date(m.lastSeen), tz)));
  const minutes = [...keys].reduce((a, k) => a + (state.studyLog[k] ?? 0), 0);
  const trades = state.journal.filter((t) => keys.has(todayKey(new Date(t.date), tz)));
  const sim = computeStats(trades.filter((t) => t.simulated && t.result !== "open").map((t) => ({ date: t.date, pnl: t.pnl, r: t.rMultiple, followedPlan: t.followedPlan })));
  const xp = inP.reduce((a, b) => a + b.xp, 0);
  const prevXp = inPrev.reduce((a, b) => a + b.xp, 0);
  const tomorrow: string[] = [];
  for (const w of weakest) tomorrow.push(`Revise “${w.title}”: ${Math.round(w.acc * 100)}% accuracy this period`);
  const open = state.mistakes.filter((m) => !m.resolved);
  if (open.length) tomorrow.push(`Clear ${Math.min(3, open.length)} items in My Mistakes`);
  const rec = recommendation(state);
  tomorrow.push(`${rec.kind === "revise" ? "Revise" : "Study"}: ${rec.concept.title}`);
  if (dueQuestions(state).length) tomorrow.push(`${dueQuestions(state).length} spaced-repetition questions are due`);
  return {
    days,
    xp,
    prevXp,
    minutes,
    conceptsLearned,
    lessons: inP.filter((a) => a.type === "lesson_read").length,
    quiz: acc(inP, (a) => a.type === "quiz_answer"),
    prevQuiz: acc(inPrev, (a) => a.type === "quiz_answer"),
    chart: acc(inP, (a) => a.type === "practice" && a.mode === "identify"),
    prediction: acc(inP, (a) => a.type === "practice" && a.mode === "predict"),
    practiceCount: inP.filter((a) => a.type === "practice").length,
    noTrades: inP.filter((a) => a.type === "no_trade").length,
    strongest,
    weakest,
    mistakes,
    trades: trades.length,
    sim,
    planAdherence: trades.length ? trades.filter((t) => t.followedPlan).length / trades.length : null,
    tomorrow,
  };
}

export function strategyName(id: string) {
  return STRATEGY_MAP.get(id)?.name ?? id;
}
