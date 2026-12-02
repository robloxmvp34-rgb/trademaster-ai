"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, XCircle, Trophy, RotateCcw, Calculator } from "lucide-react";
import type { QuizQuestion } from "@/types/content";
import { useStore } from "@/store";
import { Badge, Button, cn, Progress } from "@/components/ui";
import { CONCEPT_MAP } from "@/lib/content";
import Link from "next/link";

export interface QuizResult {
  correct: number;
  total: number;
  answers: { q: QuizQuestion; correct: boolean }[];
}

const TYPE_LABEL: Record<QuizQuestion["type"], string> = { mcq: "Multiple choice", truefalse: "True or false", scenario: "Scenario", calc: "Calculation" };

export function isCalcCorrect(q: QuizQuestion, raw: string) {
  const v = Number(raw.replace(/[,£$€%\s]/g, ""));
  return Number.isFinite(v) && Math.abs(v - (q.numericAnswer ?? NaN)) <= (q.tolerance ?? 0.01) + 1e-9;
}

/** Runs a sequence of questions, records every answer (mastery, SRS, mistakes) and shows full explanations. */
export function QuizRunner({ questions, source, onFinish, title, passMark = 0.8 }: { questions: QuizQuestion[]; source: "quiz" | "lesson" | "exam" | "review" | "video"; onFinish?: (r: QuizResult) => void; title?: string; passMark?: number }) {
  const record = useStore((s) => s.recordAnswer);
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [calc, setCalc] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState<QuizResult["answers"]>([]);
  const [done, setDone] = useState(false);
  const q = questions[i];
  const correct = useMemo(() => {
    if (!q || !submitted) return false;
    return q.type === "calc" ? isCalcCorrect(q, calc) : choice === q.answer;
  }, [q, submitted, calc, choice]);

  if (!questions.length) return <p className="text-sm text-muted">No questions available yet.</p>;

  const submit = () => {
    if (q.type === "calc" ? !calc.trim() : choice === null) return;
    const ok = q.type === "calc" ? isCalcCorrect(q, calc) : choice === q.answer;
    setSubmitted(true);
    setAnswers((a) => [...a, { q, correct: ok }]);
    record({ questionId: q.id, conceptId: q.conceptId, correct: ok, source, prompt: q.prompt, explanation: q.explanation, chosen: q.type === "calc" ? `${calc} ${q.unit ?? ""}`.trim() : q.options[choice as number] });
  };
  const next = () => {
    if (i + 1 >= questions.length) {
      setDone(true);
      const c = answers.filter((a) => a.correct).length;
      onFinish?.({ correct: c, total: questions.length, answers });
      return;
    }
    setI(i + 1);
    setChoice(null);
    setCalc("");
    setSubmitted(false);
  };

  if (done) {
    const c = answers.filter((a) => a.correct).length;
    const pct = c / questions.length;
    const wrongConcepts = [...new Set(answers.filter((a) => !a.correct).map((a) => a.q.conceptId))];
    return (
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        <div className={cn("mx-auto grid h-16 w-16 place-items-center rounded-2xl", pct >= passMark ? "bg-emerald/15 text-emerald" : "bg-amber/15 text-amber")}>
          <Trophy className="h-8 w-8" />
        </div>
        <h3 className="mt-4 font-display text-2xl font-semibold">
          {c}/{questions.length} correct
        </h3>
        <p className="mt-1 text-sm text-muted">{pct >= passMark ? "Strong work. Understanding demonstrated." : "Not yet. Every wrong answer has been added to My Mistakes and your spaced-repetition queue."}</p>
        {wrongConcepts.length > 0 && (
          <div className="mx-auto mt-5 max-w-md text-left">
            <div className="label mb-2">Revise these</div>
            <div className="flex flex-wrap gap-1.5">
              {wrongConcepts.map((id) => (
                <Link prefetch={false} key={id} href={`/academy/${id}`} className="chip hover:text-ink">
                  {CONCEPT_MAP.get(id)?.title ?? "Risk calculation"}
                </Link>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <span className="text-xs tabular-nums text-muted">
          {i + 1} / {questions.length}
        </span>
        <Progress value={((i + (submitted ? 1 : 0)) / questions.length) * 100} className="flex-1" tone="electric" />
        {title && <span className="hidden text-xs text-faint sm:inline">{title}</span>}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id + i} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="electric">{TYPE_LABEL[q.type]}</Badge>
            <Badge>{CONCEPT_MAP.get(q.conceptId)?.title ?? "Risk maths"}</Badge>
            <Badge tone={q.difficulty === 3 ? "bear" : q.difficulty === 2 ? "amber" : "emerald"}>{["", "Easy", "Medium", "Hard"][q.difficulty]}</Badge>
          </div>
          <p className="text-[15px] font-medium leading-relaxed">{q.prompt}</p>
          {q.type === "calc" ? (
            <div className="mt-4 flex items-center gap-2">
              <div className="relative flex-1">
                <Calculator className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <input className="input pl-9 font-mono" inputMode="decimal" placeholder="Your answer" value={calc} disabled={submitted} onChange={(e) => setCalc(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (submitted ? next() : submit())} autoFocus />
              </div>
              {q.unit && <span className="text-sm text-muted">{q.unit}</span>}
            </div>
          ) : (
            <div className="mt-4 grid gap-2">
              {q.options.map((o, k) => {
                const isAns = submitted && k === q.answer;
                const isWrong = submitted && k === choice && k !== q.answer;
                return (
                  <button
                    key={k}
                    disabled={submitted}
                    onClick={() => setChoice(k)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                      !submitted && (choice === k ? "border-electric bg-electric/10" : "border-line hover:border-faint/60 hover:bg-panel-2/60"),
                      isAns && "border-emerald bg-emerald/10",
                      isWrong && "border-bear bg-bear/10",
                      submitted && !isAns && !isWrong && "border-line opacity-60",
                    )}
                  >
                    <span className={cn("mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md border text-[11px] font-semibold", choice === k ? "border-electric text-electric" : "border-line text-faint")}>{String.fromCharCode(65 + k)}</span>
                    <span className="flex-1">{o}</span>
                    {isAns && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald" />}
                    {isWrong && <XCircle className="h-4 w-4 shrink-0 text-bear" />}
                  </button>
                );
              })}
            </div>
          )}
          <AnimatePresence>
            {submitted && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("mt-4 rounded-xl border p-4", correct ? "border-emerald/30 bg-emerald/[.06]" : "border-bear/30 bg-bear/[.06]")}>
                <div className={cn("mb-1 flex items-center gap-2 text-sm font-semibold", correct ? "text-emerald" : "text-bear")}>
                  {correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {correct ? "Correct" : q.type === "calc" ? `Not quite. The answer is ${q.numericAnswer} ${q.unit ?? ""}` : "Not quite"}
                </div>
                <p className="text-sm leading-relaxed text-muted">{q.explanation}</p>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-5 flex justify-end gap-2">
            {!submitted ? (
              <Button variant="primary" onClick={submit} disabled={q.type === "calc" ? !calc.trim() : choice === null}>
                Check answer
              </Button>
            ) : (
              <Button variant="primary" onClick={next}>
                {i + 1 >= questions.length ? "See results" : "Next question"} <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" onClick={onClick}>
      <RotateCcw className="h-4 w-4" /> Try again
    </Button>
  );
}
