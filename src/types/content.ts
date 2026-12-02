// Core educational content types for TradeMaster AI.
// Content files (academy concepts, strategies) are authored against these types.

export type LevelId = 1 | 2 | 3 | 4 | 5;
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type Direction = "bull" | "bear";
export type Outcome = "success" | "failure";

/** Skill axes used by the radar chart and adaptive engine. */
export type SkillKey =
  | "technical" // Technical analysis
  | "structure" // Market structure
  | "liquidity" // Liquidity
  | "risk" // Risk management
  | "psychology" // Trading psychology
  | "execution" // Strategy execution
  | "reading" // Chart reading
  | "management"; // Trade management

/**
 * Synthetic chart scenario generators (see src/lib/market/scenarios.ts).
 * Every scenario supports both directions and both outcomes, renders with
 * accurate OHLC relationships, and returns exact annotation coordinates
 * so answers can be graded.
 */
export type ScenarioKind =
  | "anatomy" // a handful of large candles labelled body / wick / open / close
  | "trend" // HH/HL (bull) or LH/LL (bear) trend with swing labels
  | "range" // consolidation box between support and resistance
  | "sr-level" // horizontal level tested several times then holds (success) or breaks (failure)
  | "bos" // trend continuation: swing high/low broken with displacement
  | "choch" // first opposite break after a trend = change of character
  | "liquidity-sweep" // equal lows/highs run then sharp reversal
  | "equal-levels" // equal highs / equal lows resting liquidity, later taken
  | "fvg" // displacement leaves 3-candle fair value gap, price returns into it
  | "ifvg" // FVG violated then respected from the other side (inverse FVG)
  | "order-block" // last opposite candle before displacement, revisited
  | "breaker" // failed order block after sweep + structure break becomes breaker
  | "supply-demand" // base then rally/drop, zone revisited
  | "break-retest" // level broken, retested from the other side
  | "fib-ote" // impulse leg then retracement into 62–79% zone
  | "ma-pullback" // trend with 20/50 moving averages; pullback to MA
  | "rsi" // RSI overbought/oversold with divergence
  | "vwap" // intraday session with anchored VWAP; reclaim / rejection
  | "power-of-three" // accumulation, manipulation (judas swing), distribution
  | "premium-discount" // dealing range with equilibrium, entry from discount/premium
  | "double-top" // double top (bear) / double bottom (bull) chart pattern
  | "pdh-pdl" // previous day high/low raid
  | "inducement" // minor swing taken before the real move from the zone
  | "news-spike" // high-impact news whipsaw both directions
  | "volatility"; // quiet regime expands into high volatility

export interface ChartExampleRef {
  scenario: ScenarioKind;
  direction: Direction;
  outcome: Outcome; // "success" = concept played out; "failure" = concept failed / invalidated
  seed: number; // deterministic variation (any positive integer)
  caption: string; // one-sentence description of what this example teaches
}

export type QuestionType = "mcq" | "truefalse" | "scenario" | "calc";

export interface QuizQuestion {
  id: string; // globally unique, e.g. "l3-fvg-q1"
  conceptId: string;
  type: QuestionType;
  prompt: string;
  /** For mcq/scenario: 3–4 options. For truefalse: exactly ["True", "False"]. For calc: [] */
  options: string[];
  /** Index of the correct option (mcq/scenario/truefalse). For calc: -1 */
  answer: number;
  /** calc only: correct numeric answer, accepted tolerance and display unit */
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  explanation: string; // why the answer is right AND why the tempting wrong answers are wrong
  difficulty: 1 | 2 | 3;
}

export type PracticeMode = "identify" | "predict" | "trade" | "mistake" | "replay";

export interface Exercise {
  title: string;
  steps: string[];
  practice?: { mode: PracticeMode; scenario?: ScenarioKind };
}

export interface Concept {
  id: string;
  level: LevelId;
  module: string;
  title: string;
  short: string; // one-line summary
  skills: SkillKey[];
  minutes: number; // estimated study time
  beginner: string[]; // paragraphs, plain language
  advanced: string[]; // paragraphs, nuanced
  keyTerms: { term: string; def: string }[];
  identify: string[]; // how to identify it
  useful: string[]; // when it may be useful
  fails: string[]; // when it may fail
  mistakes: string[]; // common mistakes
  examples: ChartExampleRef[]; // include bull+bear and success+failure where a chart applies
  exercises: Exercise[];
  quiz: QuizQuestion[];
  videoQueries: string[]; // YouTube search queries — never fabricated video ids
  frameworkNote?: boolean; // shows the SMC/ICT "framework, not proof" disclaimer
}

export interface Strategy {
  id: string;
  name: string;
  family: "ICT / SMC" | "Price Action" | "Indicator" | "Session" | "Mean Reversion" | "Trend";
  difficulty: Difficulty;
  markets: string[];
  timeframes: string[];
  conditions: string[];
  overview: string[];
  steps: string[];
  entry: string[];
  stopLoss: string[];
  takeProfit: string[];
  risk: string[];
  mistakes: string[];
  avoid: string[]; // when NOT to trade it
  checklist: string[];
  examples: ChartExampleRef[]; // bull + bear, winning + losing
  practice: { scenario: ScenarioKind; direction: Direction }[];
  backtestExercise: string[];
  videoQueries: string[];
  relatedConcepts: string[]; // concept ids
  /** Qualitative 1–5 characteristics for comparison. NOT performance claims. */
  traits: { complexity: number; frequency: number; screenTime: number; discretion: number; newsSensitivity: number };
  evidenceNote: string; // honest note on evidence / lack of verified statistics
}
