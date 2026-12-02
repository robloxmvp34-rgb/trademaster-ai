"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Repeat, Trash2, RotateCcw, Crosshair, Target, ShieldAlert, Brain, BookOpen } from "lucide-react";
import { useStore } from "@/store";
import { CONCEPT_MAP, QUESTION_MAP, QUESTIONS } from "@/lib/content";
import type { MistakeCategory } from "@/store/types";
import type { QuizQuestion } from "@/types/content";
import { QuizRunner, type QuizResult } from "@/components/QuizRunner";
import { Badge, Button, Card, Empty, Notice, PageHeader, Tabs, cn } from "@/components/ui";
import { BarList } from "@/components/charts/Charts";

const PRACTICE_FOR: Partial<Record<MistakeCategory, { href: string; label: string; icon: typeof Crosshair }>> = {
  "Chart identification": { href: "/practice?mode=identify", label: "Identify drills", icon: Crosshair },
  Prediction: { href: "/practice?mode=predict", label: "Prediction drills", icon: Target },
  "Trade planning": { href: "/practice?mode=trade", label: "Trade planning drills", icon: Target },
  "Risk management": { href: "/risk", label: "Risk calculators", icon: ShieldAlert },
  Psychology: { href: "/practice?mode=mistake", label: "Spot-the-mistake drills", icon: Brain },
  Journal: { href: "/journal", label: "Journal review", icon: BookOpen },
};

export default function MistakesPage() {
  const s = useStore();
  const [view, setView] = useState<"open" | "resolved" | "all">("open");
  const [cat, setCat] = useState<string>("all");
  const [revising, setRevising] = useState<QuizQuestion[] | null>(null);
  const [runKey, setRunKey] = useState(0);

  const list = useMemo(
    () =>
      s.mistakes
        .filter((m) => (view === "all" ? true : view === "open" ? !m.resolved : m.resolved))
        .filter((m) => cat === "all" || m.category === cat)
        .sort((a, b) => b.count - a.count || b.lastSeen.localeCompare(a.lastSeen)),
    [s.mistakes, view, cat],
  );
  const open = s.mistakes.filter((m) => !m.resolved);
  const repeated = open.filter((m) => m.count >= 3);
  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of open) m.set(x.category, (m.get(x.category) ?? 0) + x.count);
    return [...m.entries()].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n);
  }, [open]);
  const byConcept = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of open) if (x.conceptId) m.set(x.conceptId, (m.get(x.conceptId) ?? 0) + x.count);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [open]);

  const startRevision = () => {
    const qs: QuizQuestion[] = [];
    const seen = new Set<string>();
    const prioritised = [...open].sort((a, b) => b.count - a.count);
    for (const m of prioritised) {
      if (qs.length >= 10) break;
      const q = m.questionId ? QUESTION_MAP.get(m.questionId) : undefined;
      if (q && !seen.has(q.id)) {
        qs.push(q);
        seen.add(q.id);
        continue;
      }
      if (m.conceptId) {
        const pool = QUESTIONS.filter((x) => x.conceptId === m.conceptId && !seen.has(x.id));
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) {
          qs.push(pick);
          seen.add(pick.id);
        }
      }
    }
    setRevising(qs);
    setRunKey((k) => k + 1);
  };

  const onFinish = (r: QuizResult) => {
    // concept-level mistakes (no specific question) are reviewed via any question on that concept
    for (const a of r.answers) {
      for (const m of useStore.getState().mistakes.filter((x) => !x.resolved && !x.questionId && x.conceptId === a.q.conceptId)) s.reviewMistake(m.id, a.correct);
    }
    s.recordExam({ kind: "revision", score: r.correct / r.total, total: r.total, passed: r.correct / r.total >= 0.8 });
  };

  if (revising)
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader eyebrow="Personalised revision" title="Revision session" subtitle="Built from your most frequent open mistakes. Each mistake is resolved after two consecutive correct reviews." actions={<Button variant="ghost" onClick={() => setRevising(null)}>Back</Button>} />
        <Card glow="violet">{revising.length ? <QuizRunner key={runKey} questions={revising} source="review" onFinish={onFinish} /> : <p className="text-sm text-muted">Your open mistakes are about trading process rather than quiz questions. Use the targeted drills on each card instead.</p>}</Card>
      </div>
    );

  return (
    <div>
      <PageHeader
        eyebrow="Smart mistake notebook"
        title="My Mistakes"
        subtitle="Every wrong answer, misread chart, poorly planned trade and rule break is collected here automatically, grouped and ranked by frequency, until you prove you've fixed it."
        actions={
          <Button variant="primary" onClick={startRevision} disabled={!open.length}>
            <Repeat className="h-4 w-4" /> Start revision session
          </Button>
        }
      />
      {repeated.length > 0 && (
        <div className="mb-5">
          <Notice tone="bear" icon={<AlertTriangle className="h-4 w-4" />} title={`${repeated.length} repeated mistake${repeated.length > 1 ? "s" : ""}: targeted practice assigned`}>
            You&apos;ve made {repeated.map((m) => `“${m.title.slice(0, 48)}${m.title.length > 48 ? "…" : ""}”`).slice(0, 3).join(", ")} three or more times. These are the highest priority: revise the lesson, then complete the linked drills until it stops recurring.
          </Notice>
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Tabs size="sm" value={view} onChange={setView} tabs={[{ id: "open", label: `Open (${open.length})` }, { id: "resolved", label: "Resolved" }, { id: "all", label: "All" }]} />
            <Tabs size="sm" value={cat} onChange={setCat} tabs={[{ id: "all", label: "All types" }, ...[...new Set(s.mistakes.map((m) => m.category))].map((c) => ({ id: c, label: c }))]} />
          </div>
          {list.length === 0 ? (
            <Empty icon={<CheckCircle2 className="h-8 w-8" />} title={view === "open" ? "No open mistakes" : "Nothing here"} body="Mistakes appear automatically when you answer incorrectly, misidentify a chart, break your risk plan or log a journal mistake." />
          ) : (
            <div className="space-y-2.5">
              {list.map((m) => {
                const P = PRACTICE_FOR[m.category];
                const c = m.conceptId ? CONCEPT_MAP.get(m.conceptId) : undefined;
                return (
                  <div key={m.id} className={cn("card p-4", m.count >= 3 && !m.resolved && "border-bear/40")}>
                    <div className="flex flex-wrap items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={m.resolved ? "emerald" : m.count >= 3 ? "bear" : "amber"}>{m.category}</Badge>
                          {m.count > 1 && <Badge tone={m.count >= 3 ? "bear" : "muted"}>×{m.count}</Badge>}
                          {m.resolved && (
                            <Badge tone="emerald">
                              <CheckCircle2 className="h-3 w-3" /> Resolved
                            </Badge>
                          )}
                          {!m.resolved && m.reviewCorrect > 0 && <Badge tone="electric">1 of 2 correct reviews</Badge>}
                          <span className="text-[11px] text-faint">{new Date(m.lastSeen).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                        </div>
                        <div className="mt-1.5 text-sm font-medium">{m.title}</div>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{m.detail}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {c && (
                        <Button size="sm" variant="secondary" href={`/academy/${c.id}`}>
                          <BookOpen className="h-3.5 w-3.5" /> {c.title}
                        </Button>
                      )}
                      {P && (
                        <Button size="sm" variant="secondary" href={P.href} onClick={() => s.log("mistake_review", 0)}>
                          <P.icon className="h-3.5 w-3.5" /> {P.label}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => s.resolveMistake(m.id, !m.resolved)}>
                        {m.resolved ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {m.resolved ? "Reopen" : "Mark resolved"}
                      </Button>
                      <Button size="sm" variant="ghost" className="ml-auto text-faint hover:text-bear" onClick={() => s.deleteMistake(m.id)} aria-label="Delete mistake">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <Card title="By category" subtitle="Open mistakes, weighted by repetitions">
            {byCat.length ? <BarList data={byCat} valueKey="n" height={Math.max(120, byCat.length * 34)} format={(v) => String(v)} /> : <p className="text-sm text-muted">No data yet.</p>}
          </Card>
          <Card title="Concepts behind your mistakes">
            {byConcept.length ? (
              <ul className="space-y-2">
                {byConcept.map(([id, n]) => (
                  <li key={id}>
                    <Link prefetch={false} href={`/academy/${id}`} className="flex items-center justify-between text-sm hover:text-emerald">
                      <span className="truncate">{CONCEPT_MAP.get(id)?.title ?? id}</span>
                      <Badge tone={n >= 3 ? "bear" : "amber"}>{n}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No data yet.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
