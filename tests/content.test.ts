import { test } from "node:test";
import assert from "node:assert/strict";
import { CONCEPTS, QUESTIONS, STRATEGIES, CONCEPT_MAP } from "../src/lib/content";
import { SYLLABUS } from "../src/lib/content/syllabus";
import { ALL_SCENARIOS } from "../src/lib/market/scenarios";

test("every syllabus entry has content", () => {
  assert.equal(CONCEPTS.length, SYLLABUS.length);
});
test("quiz ids are globally unique and well formed", () => {
  const ids = new Set<string>();
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), q.id);
    ids.add(q.id);
    if (q.type === "calc") assert.ok(typeof q.numericAnswer === "number" && q.answer === -1, q.id);
    else assert.ok(q.answer >= 0 && q.answer < q.options.length, q.id);
  }
});
test("every chart example and practice link references a real scenario", () => {
  for (const c of CONCEPTS) {
    for (const e of c.examples) assert.ok(ALL_SCENARIOS.includes(e.scenario), `${c.id} ${e.scenario}`);
    for (const x of c.exercises) if (x.practice?.scenario) assert.ok(ALL_SCENARIOS.includes(x.practice.scenario), `${c.id}`);
  }
  for (const s of STRATEGIES) {
    for (const e of s.examples) assert.ok(ALL_SCENARIOS.includes(e.scenario), s.id);
    for (const r of s.relatedConcepts) assert.ok(CONCEPT_MAP.has(r), `${s.id} -> ${r}`);
  }
});
test("no fabricated win-rate claims in strategies", () => {
  const txt = JSON.stringify(STRATEGIES).toLowerCase();
  assert.ok(!/\d+\s?% win rate|win rate of \d/.test(txt));
});
