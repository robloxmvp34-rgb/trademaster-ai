import type { Concept, QuizQuestion, Strategy } from "@/types/content";
import { LEVEL1 } from "./concepts/level1";
import { LEVEL2 } from "./concepts/level2";
import { LEVEL3A } from "./concepts/level3a";
import { LEVEL3B } from "./concepts/level3b";
import { LEVEL4 } from "./concepts/level4";
import { LEVEL5 } from "./concepts/level5";
import { STRATEGIES } from "./strategies";
import { SYLLABUS } from "./syllabus";

const byId = new Map<string, Concept>([...LEVEL1, ...LEVEL2, ...LEVEL3A, ...LEVEL3B, ...LEVEL4, ...LEVEL5].map((c) => [c.id, c]));

/** All concepts in syllabus (learning) order. */
export const CONCEPTS: Concept[] = SYLLABUS.map((s) => byId.get(s.id)).filter((c): c is Concept => !!c);
export const CONCEPT_MAP = new Map(CONCEPTS.map((c) => [c.id, c]));
export const QUESTIONS: QuizQuestion[] = CONCEPTS.flatMap((c) => c.quiz);
export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));
export { STRATEGIES };
export const STRATEGY_MAP = new Map<string, Strategy>(STRATEGIES.map((s) => [s.id, s]));

export function getConcept(id: string) {
  return CONCEPT_MAP.get(id);
}
export function conceptIndex(id: string) {
  return CONCEPTS.findIndex((c) => c.id === id);
}
