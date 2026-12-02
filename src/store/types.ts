import type { PracticeMode, SkillKey } from "@/types/content";

export type Currency = "GBP" | "USD" | "EUR";
export type StudyPlan = 15 | 30 | 60 | 120;

export interface Profile {
  name: string;
  startDate: string; // ISO date the programme started
  dailyMinutes: StudyPlan;
  currency: Currency;
  theme: "dark" | "light";
  timezone: string; // default Europe/London
  onboarded: boolean;
}

export interface TradingPlan {
  accountSize: number;
  riskPerTradePct: number;
  maxDailyLossPct: number;
  maxWeeklyLossPct: number;
  maxTradesPerDay: number;
  minRR: number;
  allowedSessions: string[];
  focusStrategies: string[]; // strategy ids (aim for 1–2)
  rules: string[];
  noTradeConditions: string[];
  updatedAt: string;
}

export interface ConceptStat {
  attempts: number;
  correct: number;
  ewma: number; // recency-weighted accuracy 0..1
  lastSeen: string | null;
  read: boolean;
  readAt: string | null;
  lessonQuizBest: number | null; // 0..1 best score on the lesson's own quiz
  minutes: number;
}

export interface SrsCard {
  due: string; // ISO datetime
  interval: number; // days
  ease: number;
  reps: number;
  lapses: number;
}

export type ActivityType =
  | "lesson_read"
  | "quiz_answer"
  | "practice"
  | "journal"
  | "video_watched"
  | "video_mastered"
  | "strategy_practice"
  | "mistake_review"
  | "backtest_trade"
  | "no_trade"
  | "checklist_complete"
  | "exam"
  | "mentor"
  | "note";

export interface Activity {
  id: string;
  t: string; // ISO datetime
  type: ActivityType;
  xp: number;
  conceptId?: string;
  correct?: boolean;
  mode?: PracticeMode;
  detail?: string;
}

export type MistakeCategory = "Quiz" | "Chart identification" | "Prediction" | "Trade planning" | "Risk management" | "Psychology" | "Strategy rules" | "Journal";

export interface Mistake {
  id: string;
  t: string;
  category: MistakeCategory;
  conceptId?: string;
  questionId?: string;
  title: string;
  detail: string;
  count: number; // repetitions of the same mistake
  lastSeen: string;
  resolved: boolean;
  reviewCorrect: number; // consecutive correct reviews (resolved at 2)
}

export interface JournalTrade {
  id: string;
  simulated: boolean; // paper/simulated vs real (manually logged)
  date: string; // ISO datetime
  instrument: string;
  session: string;
  strategy: string;
  direction: "long" | "short";
  entry: number;
  stop: number;
  target: number;
  exit: number | null;
  riskPct: number;
  rr: number | null;
  result: "win" | "loss" | "breakeven" | "open";
  pnl: number;
  rMultiple: number | null;
  reason: string;
  emotion: string;
  mistakes: string[];
  lessons: string;
  followedPlan: boolean;
  screenshotBefore?: string; // data URL (compressed)
  screenshotAfter?: string;
  source?: "manual" | "practice" | "replay" | "backtest" | "paper";
}

export interface BacktestTrade {
  id: string;
  index: number;
  time: number;
  direction: "long" | "short";
  entry: number;
  stop: number;
  target: number;
  exit: number;
  r: number;
  pnl: number;
  outcome: "target" | "stopped" | "manual" | "open";
  note?: string;
}

export interface BacktestSession {
  id: string;
  name: string;
  strategyId: string;
  createdAt: string;
  dataLabel: string; // e.g. "SIM-EURUSD 1H synthetic seed 42" or "BTCUSDT 1h Binance (real)"
  synthetic: boolean;
  split: "in-sample" | "out-of-sample";
  trades: BacktestTrade[];
  notes: string;
  costsIncluded: boolean;
  spec?: { kind: "sim"; seed: number } | { kind: "real"; symbol: string; interval: string; start: number };
  cursor?: number; // candles revealed so far (resume point)
  screenshots?: string[]; // compressed data URLs
}

export interface Note {
  id: string;
  title: string;
  body: string;
  tags: string[];
  link?: { type: "concept" | "strategy" | "video"; id: string };
  createdAt: string;
  updatedAt: string;
  pinned?: boolean;
}

export interface VideoQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface VideoItem {
  id: string; // YouTube video id
  title: string;
  channel: string;
  url: string;
  thumbnail?: string;
  durationSec?: number;
  publishedAt?: string;
  metadataSource: "youtube-api" | "oembed" | "manual";
  topics: string[];
  conceptIds: string[];
  difficulty?: "Beginner" | "Intermediate" | "Advanced";
  addedAt: string;
  watched: boolean;
  mastered: boolean;
  saved: boolean;
  notes: string;
  transcript?: string;
  transcriptSource?: "user" | "none";
  material?: {
    generatedBy: "ai" | "keyword-analysis";
    generatedAt: string;
    summary?: string;
    keyLessons?: string[];
    takeaways?: string[];
    mistakes?: string[];
    terms?: { term: string; def: string }[];
    timestamps?: { t: string; label: string }[];
    questions?: VideoQuestion[];
    caveat: string;
  };
}

export interface Channel {
  id: string;
  name: string;
  url: string;
  focus: string;
  custom: boolean;
}

export interface MentorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  t: string;
  source?: "ai" | "offline";
  image?: string;
}

export interface PracticeRecord {
  id: string;
  t: string;
  mode: PracticeMode;
  scenario: string;
  conceptIds: string[];
  correct: boolean | null;
  score: number; // 0..100
  summary: string;
}

export interface ExamRecord {
  id: string;
  t: string;
  kind: "daily" | "weekly" | "monthly" | "lesson" | "revision" | "custom";
  score: number; // 0..1
  total: number;
  passed: boolean;
}

export interface AppState {
  version: number;
  profile: Profile;
  plan: TradingPlan;
  xp: number;
  concepts: Record<string, ConceptStat>;
  srs: Record<string, SrsCard>;
  activity: Activity[];
  mistakes: Mistake[];
  journal: JournalTrade[];
  backtests: BacktestSession[];
  notes: Note[];
  videos: VideoItem[];
  channels: Channel[];
  favouriteStrategies: string[];
  achievements: Record<string, string>; // id -> unlocked ISO
  practice: PracticeRecord[];
  exams: ExamRecord[];
  mentor: MentorMessage[];
  studyLog: Record<string, number>; // YYYY-MM-DD -> minutes
  checklistOverrides: Record<string, string[]>; // date -> manually ticked item ids
  paper: PaperAccount;
  trackedTraders: TrackedTrader[];
  trackedTrades: TrackedTrade[];
}

/* ---------------- Paper trading (simulated money) ---------------- */

/** "live" = price streamed automatically (public crypto data); "manual" = the user enters prices they read off a chart. */
export type PriceMode = "live" | "manual";

export interface PaperPosition {
  id: string;
  symbol: string; // e.g. "BTCUSDT" (live) or "EURUSD" / "NAS100" (manual)
  tvSymbol?: string; // TradingView symbol used for the chart, e.g. "BINANCE:BTCUSDT", "FX:EURUSD"
  mode: PriceMode;
  direction: "long" | "short";
  qty: number; // units; P&L = (exit − entry) × qty × pointValue (sign by direction)
  pointValue: number; // account currency per 1.0 price move per unit (1 for crypto/most CFDs)
  entry: number;
  stop: number | null;
  target: number | null;
  openedAt: string;
  note: string;
  riskPct: number | null; // % of balance at risk at entry (if a stop was set)
  feeRate?: number; // fee per side as a fraction (live crypto), e.g. 0.001
  overLimit?: boolean; // opened after the daily loss limit was hit
  initialStop?: number | null; // stop at entry (for R-multiples after edits)
}

export interface PaperOrder {
  id: string;
  symbol: string;
  tvSymbol?: string;
  mode: PriceMode;
  direction: "long" | "short";
  type: "limit" | "stop";
  price: number;
  qty: number;
  pointValue: number;
  stop: number | null;
  target: number | null;
  createdAt: string;
  note: string;
}

export interface PaperClosed {
  id: string;
  symbol: string;
  mode: PriceMode;
  direction: "long" | "short";
  qty: number;
  pointValue: number;
  entry: number;
  exit: number;
  pnl: number; // account currency, after costs if any
  openedAt: string;
  closedAt: string;
  reason: "manual" | "stop" | "target";
  note: string;
  riskPct: number | null;
  fees?: number; // total fees deducted (account currency)
  stop?: number | null;
  target?: number | null;
  feeRate?: number;
  overLimit?: boolean;
  initialStop?: number | null;
}

export interface PaperAccount {
  startBalance: number;
  balance: number; // realised balance (start + closed P&L)
  positions: PaperPosition[];
  orders: PaperOrder[];
  history: PaperClosed[];
  createdAt: string;
  resets: number;
}

/* ---------------- Trader tracker (other people's trades, entered by the user) ---------------- */

export interface TrackedTrader {
  id: string;
  name: string;
  handle?: string;
  platform?: string; // e.g. "YouTube", "X", "Discord", "eToro", "Friend"
  url?: string;
  style?: string; // e.g. "ICT scalper", "Swing trader"
  notes: string;
  colour: string; // one of the theme accent names
  createdAt: string;
}

export interface TrackedTrade {
  id: string;
  traderId: string;
  date: string; // ISO
  instrument: string;
  direction: "long" | "short";
  entry: number | null;
  exit: number | null;
  size: string; // free text, e.g. "1 lot", "0.5%"
  pnl: number; // in pnlUnit
  pnlUnit: "currency" | "percent" | "R" | "pips";
  result: "win" | "loss" | "breakeven" | "open";
  evidence: "verified" | "screenshot" | "claimed"; // how sure we are this trade really happened
  source: string; // link or where it was posted
  notes: string;
  screenshot?: string; // compressed data URL
}

export type SkillScores = Record<SkillKey, number>;
