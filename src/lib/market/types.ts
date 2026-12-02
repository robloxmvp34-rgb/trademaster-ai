import type { Direction, Outcome, ScenarioKind } from "@/types/content";

export interface Candle {
  time: number; // UTC seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type AnnColor = "emerald" | "electric" | "violet" | "bear" | "bull" | "amber" | "muted";

/** All coordinates are candle indices + prices, so annotations survive zoom/pan. */
export type Annotation =
  | { type: "zone"; from: number; to: number; top: number; bottom: number; color: AnnColor; label?: string }
  | { type: "level"; from: number; to: number; price: number; color: AnnColor; label?: string; dashed?: boolean }
  | { type: "marker"; index: number; price: number; text: string; color: AnnColor; position: "above" | "below" }
  | { type: "segment"; a: { i: number; p: number }; b: { i: number; p: number }; color: AnnColor; label?: string; dashed?: boolean };

export interface TargetZone {
  from: number;
  to: number;
  top: number;
  bottom: number;
}

/** A gradeable "find the concept" question attached to a scenario. */
export interface Target {
  id: string;
  question: string;
  conceptId: string;
  answerMode: "candle" | "zone" | "level";
  zone: TargetZone;
  explanation: string;
}

export interface Overlay {
  name: string;
  color: AnnColor;
  values: (number | null)[];
}

export interface Confluence {
  id: string;
  label: string;
  present: boolean; // true = genuinely visible before the decision point
}

export interface ReferencePlan {
  bias: Direction;
  entry: number;
  stop: number;
  target: number;
  invalidation: number; // structural level that invalidates the idea
}

export interface Instrument {
  symbol: string;
  name: string;
  base: number;
  decimals: number;
  pip: number; // smallest "pip/point" unit used for display & costs
  pipLabel: "pip" | "point" | "tick";
  unitFactor: number;
  spreadPips: number; // typical simulated spread in pips/points
  valuePerPointPerUnit: number; // P&L per 1.0 price move per 1 unit of size
  sizeLabel: string;
}

export interface Scenario {
  id: string;
  kind: ScenarioKind;
  direction: Direction;
  outcome: Outcome;
  seed: number;
  synthetic: boolean;
  instrument: Instrument;
  timeframe: string;
  candles: Candle[];
  cut: number; // index of the last candle visible at the decision point
  annotations: Annotation[];
  targets: Target[];
  overlays: Overlay[];
  rsi?: (number | null)[];
  confluences: Confluence[];
  plan: ReferencePlan;
  title: string;
  narrative: { before: string; after: string };
  conceptIds: string[];
}
