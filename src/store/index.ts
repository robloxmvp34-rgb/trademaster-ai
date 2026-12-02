"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PracticeMode } from "@/types/content";
import { ACHIEVEMENTS, scheduleCard, todayKey, updateConceptStat, XP, emptyStat, xpLevel, conceptStatus } from "@/lib/engine/learning";
import { CONCEPT_MAP } from "@/lib/content";
import { DEFAULT_CHANNELS } from "@/lib/content/channels";
import type { PaperAccount, PaperClosed, PaperOrder, PaperPosition, TrackedTrade, TrackedTrader, Activity, ActivityType, AppState, BacktestSession, Channel, ExamRecord, JournalTrade, MentorMessage, Mistake, MistakeCategory, Note, PracticeRecord, Profile, TradingPlan, VideoItem } from "./types";

export const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

/**
 * localStorage wrapper that batches writes (at most one every 400 ms) and always flushes when the
 * page is hidden or closed. Writing the whole progress file on every tiny change caused stalls on phones.
 */
let batched: Storage | null = null;
let flushNow: () => boolean = () => true;
/** Write any batched progress to localStorage immediately. Returns false if the browser refused (storage full). */
export const flushSave = () => flushNow();
function batchedLocalStorage(): Storage {
  if (batched) return batched;
  const pending = new Map<string, string>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    let ok = true;
    pending.forEach((v, k) => {
      try {
        localStorage.setItem(k, v);
      } catch (e) {
        ok = false;
        console.warn("Could not save progress (storage full?)", e);
      }
    });
    pending.clear();
    return ok;
  };
  flushNow = flush;
  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }
  batched = {
    get length() {
      return localStorage.length;
    },
    key: (i: number) => localStorage.key(i),
    getItem: (k: string) => (pending.has(k) ? pending.get(k)! : localStorage.getItem(k)),
    setItem: (k: string, v: string) => {
      pending.set(k, v);
      timer ??= setTimeout(flush, 400);
    },
    removeItem: (k: string) => {
      pending.delete(k);
      localStorage.removeItem(k);
    },
    clear: () => {
      pending.clear();
      localStorage.clear();
    },
  };
  return batched;
}

export const newPaperAccount = (startBalance: number): PaperAccount => ({ startBalance, balance: startBalance, positions: [], orders: [], history: [], createdAt: new Date().toISOString(), resets: 0 });

export const initialState = (): AppState => ({
  version: 1,
  profile: { name: "", startDate: new Date().toISOString(), dailyMinutes: 30, currency: "GBP", theme: "dark", timezone: "Europe/London", onboarded: false },
  plan: {
    accountSize: 10000,
    riskPerTradePct: 0.5,
    maxDailyLossPct: 2,
    maxWeeklyLossPct: 4,
    maxTradesPerDay: 3,
    minRR: 2,
    allowedSessions: ["London", "New York"],
    focusStrategies: [],
    rules: [],
    noTradeConditions: ["Within 15 minutes of high-impact news", "After hitting my daily loss limit", "When I feel tired, angry or rushed"],
    updatedAt: new Date().toISOString(),
  },
  xp: 0,
  concepts: {},
  srs: {},
  activity: [],
  mistakes: [],
  journal: [],
  backtests: [],
  notes: [],
  videos: [],
  channels: DEFAULT_CHANNELS,
  favouriteStrategies: [],
  achievements: {},
  practice: [],
  exams: [],
  mentor: [],
  studyLog: {},
  checklistOverrides: {},
  paper: newPaperAccount(10000),
  trackedTraders: [],
  trackedTrades: [],
});

/** Global event bus for celebrations/toasts (decoupled from React tree). */
export type ToastKind = "xp" | "achievement" | "info" | "warning" | "levelup" | "mastery";
type Toast = { id: string; title: string; body?: string; kind: ToastKind };
const listeners = new Set<(t: Toast) => void>();
export const toastBus = {
  emit(t: Omit<Toast, "id">) {
    const full = { ...t, id: uid() };
    listeners.forEach((l) => l(full));
  },
  on(l: (t: Toast) => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

interface Actions {
  setProfile: (p: Partial<Profile>) => void;
  setPlan: (p: Partial<TradingPlan>) => void;
  log: (type: ActivityType, xp: number, extra?: Partial<Activity>) => void;
  markLessonRead: (conceptId: string) => void;
  recordAnswer: (a: { questionId: string; conceptId: string; correct: boolean; source: "quiz" | "lesson" | "exam" | "review" | "video"; prompt: string; explanation: string; chosen?: string }) => void;
  recordLessonQuiz: (conceptId: string, score: number) => void;
  recordPractice: (p: Omit<PracticeRecord, "id" | "t">, opts?: { mistakes?: { category: MistakeCategory; title: string; detail: string; conceptId?: string }[]; noTrade?: boolean; strategy?: boolean }) => void;
  addMistake: (m: { category: MistakeCategory; title: string; detail: string; conceptId?: string; questionId?: string }) => void;
  reviewMistake: (id: string, correct: boolean) => void;
  resolveMistake: (id: string, resolved: boolean) => void;
  deleteMistake: (id: string) => void;
  upsertTrade: (t: JournalTrade) => void;
  deleteTrade: (id: string) => void;
  upsertBacktest: (b: BacktestSession) => void;
  deleteBacktest: (id: string) => void;
  upsertNote: (n: Note) => void;
  deleteNote: (id: string) => void;
  upsertVideo: (v: VideoItem) => void;
  updateVideo: (id: string, patch: Partial<VideoItem>) => void;
  deleteVideo: (id: string) => void;
  addChannel: (c: Omit<Channel, "id" | "custom">) => void;
  removeChannel: (id: string) => void;
  toggleFavourite: (strategyId: string) => void;
  addMentorMessage: (m: Omit<MentorMessage, "id" | "t">) => void;
  clearMentor: () => void;
  recordExam: (e: Omit<ExamRecord, "id" | "t">) => void;
  addStudySeconds: (sec: number) => void;
  toggleChecklist: (itemId: string) => void;
  checkAchievements: () => void;
  importState: (s: AppState) => void;
  // paper trading
  paperReset: (startBalance: number) => void;
  paperOpen: (p: Omit<PaperPosition, "id" | "openedAt">) => string;
  paperPlaceOrder: (o: Omit<PaperOrder, "id" | "createdAt">) => void;
  paperCancelOrder: (id: string) => void;
  paperFillOrder: (id: string, fillPrice: number) => void;
  paperUpdatePosition: (id: string, patch: Partial<Pick<PaperPosition, "stop" | "target" | "note">>) => void;
  paperClose: (id: string, exitPrice: number, reason: PaperClosed["reason"]) => PaperClosed | null;
  // trader tracker
  upsertTrader: (t: TrackedTrader) => void;
  deleteTrader: (id: string) => void;
  upsertTrackedTrade: (t: TrackedTrade) => void;
  deleteTrackedTrade: (id: string) => void;
  resetAll: () => void;
}

export type Store = AppState & Actions & { _studySecBuffer: number };

/** Emit a celebration for any concept whose status became "mastered" between two snapshots. */
function announceMastery(before: AppState["concepts"], after: AppState["concepts"], ids: string[]) {
  for (const id of ids)
    if (conceptStatus(before[id]) !== "mastered" && conceptStatus(after[id]) === "mastered")
      toastBus.emit({ kind: "mastery", title: `${CONCEPT_MAP.get(id)?.title ?? id} mastered`, body: "Understanding demonstrated: 6+ graded attempts, 80%+ recent accuracy and the lesson quiz passed." });
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialState(),
      _studySecBuffer: 0,

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setPlan: (p) => {
        set((s) => ({ plan: { ...s.plan, ...p, updatedAt: new Date().toISOString() } }));
        get().checkAchievements();
      },

      log: (type, xp, extra) => {
        const a: Activity = { id: uid(), t: new Date().toISOString(), type, xp, ...extra };
        const before = xpLevel(get().xp).level;
        set((s) => ({ activity: [...s.activity, a].slice(-6000), xp: s.xp + xp }));
        const after = xpLevel(get().xp).level;
        if (after > before) toastBus.emit({ kind: "levelup", title: `Level ${after} reached`, body: "Earned through study, practice and discipline, not trading profit." });
        if (xp >= 20) toastBus.emit({ kind: "xp", title: `+${xp} XP` });
      },

      markLessonRead: (conceptId) => {
        const s = get();
        const st = s.concepts[conceptId] ?? emptyStat();
        if (st.read) return;
        set({ concepts: { ...s.concepts, [conceptId]: { ...st, read: true, readAt: new Date().toISOString() } } });
        get().log("lesson_read", XP.lessonRead, { conceptId });
        get().checkAchievements();
      },

      recordAnswer: ({ questionId, conceptId, correct, source, prompt, explanation, chosen }) => {
        const prevConcepts = get().concepts;
        set((s) => ({
          concepts: { ...s.concepts, [conceptId]: updateConceptStat(s.concepts[conceptId], correct) },
          srs: questionId.startsWith("gen-") ? s.srs : { ...s.srs, [questionId]: scheduleCard(s.srs[questionId], correct) },
        }));
        announceMastery(prevConcepts, get().concepts, [conceptId]);
        get().log("quiz_answer", correct ? XP.quizCorrect : XP.quizAttempt, { conceptId, correct, detail: source });
        if (!correct) get().addMistake({ category: "Quiz", title: prompt.length > 120 ? prompt.slice(0, 117) + "…" : prompt, detail: `${chosen ? `You answered: ${chosen}. ` : ""}${explanation}`, conceptId, questionId });
        else {
          // a correct answer on a question linked to an open mistake counts as a review
          const m = get().mistakes.find((x) => x.questionId === questionId && !x.resolved);
          if (m) get().reviewMistake(m.id, true);
        }
        get().checkAchievements();
      },

      recordLessonQuiz: (conceptId, score) => {
        const prevConcepts = get().concepts;
        set((s) => {
          const st = s.concepts[conceptId] ?? emptyStat();
          return { concepts: { ...s.concepts, [conceptId]: { ...st, lessonQuizBest: Math.max(st.lessonQuizBest ?? 0, score) } } };
        });
        announceMastery(prevConcepts, get().concepts, [conceptId]);
        get().checkAchievements();
      },

      recordPractice: (p, opts) => {
        const rec: PracticeRecord = { ...p, id: uid(), t: new Date().toISOString() };
        const prevConcepts = get().concepts;
        set((s) => {
          const concepts = { ...s.concepts };
          if (typeof p.correct === "boolean") for (const c of p.conceptIds.slice(0, 2)) concepts[c] = updateConceptStat(concepts[c], p.correct);
          return { practice: [...s.practice, rec].slice(-3000), concepts };
        });
        announceMastery(prevConcepts, get().concepts, p.conceptIds.slice(0, 2));
        const xp = XP.practiceComplete + (p.correct ? XP.practiceCorrect : 0);
        get().log("practice", xp, { mode: p.mode as PracticeMode, correct: p.correct ?? undefined, conceptId: p.conceptIds[0], detail: p.summary });
        if (opts?.noTrade) get().log("no_trade", XP.noTradeDiscipline, { detail: "Chose not to trade unsuitable conditions" });
        if (opts?.strategy) get().log("strategy_practice", 0);
        for (const m of opts?.mistakes ?? []) get().addMistake(m);
        get().checkAchievements();
      },

      addMistake: (m) => {
        const s = get();
        const key = m.questionId ? (x: Mistake) => x.questionId === m.questionId : (x: Mistake) => x.title === m.title && x.category === m.category;
        const existing = s.mistakes.find(key);
        const now = new Date().toISOString();
        if (existing) {
          set({ mistakes: s.mistakes.map((x) => (x.id === existing.id ? { ...x, count: x.count + 1, lastSeen: now, resolved: false, reviewCorrect: 0, detail: m.detail } : x)) });
          if (existing.count + 1 >= 3) toastBus.emit({ kind: "warning", title: "Repeated mistake detected", body: `“${m.title.slice(0, 60)}” has happened ${existing.count + 1} times. Targeted practice has been added to My Mistakes.` });
        } else {
          set({ mistakes: [{ id: uid(), t: now, lastSeen: now, count: 1, resolved: false, reviewCorrect: 0, ...m }, ...s.mistakes].slice(0, 1500) });
        }
      },

      reviewMistake: (id, correct) => {
        set((s) => ({
          mistakes: s.mistakes.map((m) => {
            if (m.id !== id) return m;
            const rc = correct ? m.reviewCorrect + 1 : 0;
            return { ...m, reviewCorrect: rc, resolved: rc >= 2, lastSeen: new Date().toISOString() };
          }),
        }));
        get().log("mistake_review", XP.mistakeReviewed, { correct });
        get().checkAchievements();
      },
      resolveMistake: (id, resolved) => set((s) => ({ mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, resolved } : m)) })),
      deleteMistake: (id) => set((s) => ({ mistakes: s.mistakes.filter((m) => m.id !== id) })),

      upsertTrade: (t) => {
        const isNew = !get().journal.some((x) => x.id === t.id);
        set((s) => ({ journal: isNew ? [t, ...s.journal] : s.journal.map((x) => (x.id === t.id ? t : x)) }));
        if (isNew) {
          // reward honest journaling and staying within risk, never profit
          const honest = t.reason.trim().length >= 10 && !!t.emotion;
          get().log("journal", honest ? XP.journalEntry : 5, { detail: t.instrument });
          if (t.riskPct <= get().plan.riskPerTradePct) get().log("journal", XP.riskWithinPlan, { detail: "Risk within plan" });
          if (t.riskPct > get().plan.riskPerTradePct)
            get().addMistake({ category: "Risk management", title: "Risked more than your plan allows", detail: `Trade on ${t.instrument} risked ${t.riskPct}% vs plan maximum ${get().plan.riskPerTradePct}%.`, conceptId: "l4-position-sizing" });
          if (!t.followedPlan) get().addMistake({ category: "Psychology", title: "Trade taken outside the trading plan", detail: `${t.instrument} ${t.direction}: ${t.reason || "no reason recorded"}`, conceptId: "l5-discipline" });
          for (const m of t.mistakes) get().addMistake({ category: "Journal", title: m, detail: `Logged on ${t.instrument} (${t.date.slice(0, 10)}).` });
        }
        get().checkAchievements();
      },
      deleteTrade: (id) => set((s) => ({ journal: s.journal.filter((t) => t.id !== id) })),

      upsertBacktest: (b) => {
        set((s) => ({ backtests: s.backtests.some((x) => x.id === b.id) ? s.backtests.map((x) => (x.id === b.id ? b : x)) : [b, ...s.backtests] }));
        get().checkAchievements();
      },
      deleteBacktest: (id) => set((s) => ({ backtests: s.backtests.filter((b) => b.id !== id) })),

      upsertNote: (n) => {
        const isNew = !get().notes.some((x) => x.id === n.id);
        set((s) => ({ notes: isNew ? [n, ...s.notes] : s.notes.map((x) => (x.id === n.id ? n : x)) }));
        if (isNew) get().log("note", 5);
      },
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      upsertVideo: (v) => set((s) => ({ videos: s.videos.some((x) => x.id === v.id) ? s.videos.map((x) => (x.id === v.id ? { ...x, ...v } : x)) : [v, ...s.videos] })),
      updateVideo: (id, patch) => {
        const before = get().videos.find((v) => v.id === id);
        set((s) => ({ videos: s.videos.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
        if (before && patch.watched && !before.watched) get().log("video_watched", XP.videoWatched, { detail: before.title });
        if (before && patch.mastered && !before.mastered) get().log("video_mastered", XP.videoMastered, { detail: before.title });
        get().checkAchievements();
      },
      deleteVideo: (id) => set((s) => ({ videos: s.videos.filter((v) => v.id !== id) })),
      addChannel: (c) => set((s) => ({ channels: [...s.channels, { ...c, id: uid(), custom: true }] })),
      removeChannel: (id) => set((s) => ({ channels: s.channels.filter((c) => c.id !== id) })),
      toggleFavourite: (id) => set((s) => ({ favouriteStrategies: s.favouriteStrategies.includes(id) ? s.favouriteStrategies.filter((x) => x !== id) : [...s.favouriteStrategies, id] })),

      addMentorMessage: (m) => set((s) => ({ mentor: [...s.mentor, { ...m, id: uid(), t: new Date().toISOString() }].slice(-200) })),
      clearMentor: () => set({ mentor: [] }),

      recordExam: (e) => {
        set((s) => ({ exams: [...s.exams, { ...e, id: uid(), t: new Date().toISOString() }] }));
        get().log("exam", e.passed ? XP.examPassed : 10, { detail: `${e.kind} ${Math.round(e.score * 100)}%` });
        get().checkAchievements();
      },

      addStudySeconds: (sec) => {
        const s = get();
        const buf = s._studySecBuffer + sec;
        if (buf < 60) return set({ _studySecBuffer: buf });
        const mins = Math.floor(buf / 60);
        const day = todayKey(new Date(), s.profile.timezone);
        set({ _studySecBuffer: buf - mins * 60, studyLog: { ...s.studyLog, [day]: (s.studyLog[day] ?? 0) + mins } });
      },

      toggleChecklist: (itemId) => {
        const s = get();
        const day = todayKey(new Date(), s.profile.timezone);
        const cur = s.checklistOverrides[day] ?? [];
        set({ checklistOverrides: { ...s.checklistOverrides, [day]: cur.includes(itemId) ? cur.filter((x) => x !== itemId) : [...cur, itemId] } });
      },

      checkAchievements: () => {
        const s = get();
        const unlocked = { ...s.achievements };
        let changed = false;
        for (const a of ACHIEVEMENTS)
          if (!unlocked[a.id] && a.check(s)) {
            unlocked[a.id] = new Date().toISOString();
            changed = true;
            toastBus.emit({ kind: "achievement", title: `Achievement unlocked: ${a.title}`, body: a.desc });
          }
        if (changed) set({ achievements: unlocked });
      },

      importState: (imported) => set({ ...initialState(), ...imported }),

      paperReset: (startBalance) => set((s) => ({ paper: { ...newPaperAccount(startBalance), resets: s.paper.resets + 1 } })),
      paperOpen: (p) => {
        const id = uid();
        set((s) => ({ paper: { ...s.paper, positions: [...s.paper.positions, { ...p, id, openedAt: new Date().toISOString() }] } }));
        return id;
      },
      paperPlaceOrder: (o) => set((s) => ({ paper: { ...s.paper, orders: [...s.paper.orders, { ...o, id: uid(), createdAt: new Date().toISOString() }] } })),
      paperCancelOrder: (id) => set((s) => ({ paper: { ...s.paper, orders: s.paper.orders.filter((o) => o.id !== id) } })),
      paperFillOrder: (id, fillPrice) => {
        const o = get().paper.orders.find((x) => x.id === id);
        if (!o) return;
        set((s) => ({ paper: { ...s.paper, orders: s.paper.orders.filter((x) => x.id !== id) } }));
        const risk = o.stop !== null ? (Math.abs(fillPrice - o.stop) * o.qty * o.pointValue * 100) / Math.max(1, get().paper.balance) : null;
        get().paperOpen({ symbol: o.symbol, tvSymbol: o.tvSymbol, mode: o.mode, direction: o.direction, qty: o.qty, pointValue: o.pointValue, entry: fillPrice, stop: o.stop, target: o.target, note: o.note, riskPct: risk === null ? null : Math.round(risk * 100) / 100 });
      },
      paperUpdatePosition: (id, patch) => set((s) => ({ paper: { ...s.paper, positions: s.paper.positions.map((p) => (p.id === id ? { ...p, ...patch } : p)) } })),
      paperClose: (id, exitPrice, reason) => {
        const p = get().paper.positions.find((x) => x.id === id);
        if (!p) return null;
        const pnl = Math.round((p.direction === "long" ? exitPrice - p.entry : p.entry - exitPrice) * p.qty * p.pointValue * 100) / 100;
        const closed: PaperClosed = { id: p.id, symbol: p.symbol, mode: p.mode, direction: p.direction, qty: p.qty, pointValue: p.pointValue, entry: p.entry, exit: exitPrice, pnl, openedAt: p.openedAt, closedAt: new Date().toISOString(), reason, note: p.note, riskPct: p.riskPct };
        set((s) => ({ paper: { ...s.paper, balance: Math.round((s.paper.balance + pnl) * 100) / 100, positions: s.paper.positions.filter((x) => x.id !== id), history: [closed, ...s.paper.history].slice(0, 2000) } }));
        return closed;
      },

      upsertTrader: (t) => set((s) => ({ trackedTraders: s.trackedTraders.some((x) => x.id === t.id) ? s.trackedTraders.map((x) => (x.id === t.id ? t : x)) : [...s.trackedTraders, t] })),
      deleteTrader: (id) => set((s) => ({ trackedTraders: s.trackedTraders.filter((x) => x.id !== id), trackedTrades: s.trackedTrades.filter((t) => t.traderId !== id) })),
      upsertTrackedTrade: (t) => set((s) => ({ trackedTrades: s.trackedTrades.some((x) => x.id === t.id) ? s.trackedTrades.map((x) => (x.id === t.id ? t : x)) : [t, ...s.trackedTrades] })),
      deleteTrackedTrade: (id) => set((s) => ({ trackedTrades: s.trackedTrades.filter((t) => t.id !== id) })),
      resetAll: () => set({ ...initialState() }),
    }),
    {
      name: "trademaster-ai",
      version: 1,
      storage: createJSONStorage(() => batchedLocalStorage()),
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { _studySecBuffer, ...rest } = s;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as unknown as Store;
      },
    },
  ),
);

/** Snapshot of persisted data only (for export / cloud sync). */
export function snapshot(): AppState {
  const s = useStore.getState();
  const keys = Object.keys(initialState()) as (keyof AppState)[];
  return Object.fromEntries(keys.map((k) => [k, s[k]])) as unknown as AppState;
}
