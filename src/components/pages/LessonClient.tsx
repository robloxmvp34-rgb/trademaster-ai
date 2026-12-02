"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Crosshair, ExternalLink, GraduationCap, Lightbulb, ListChecks, PlaySquare, ShieldAlert, Target, XCircle, Search, StickyNote, Award, Layers } from "lucide-react";
import { useStore, uid } from "@/store";
import { CONCEPTS, getConcept } from "@/lib/content";
import { ytSearch } from "@/lib/content/channels";
import { conceptStatus, masteryOf, MASTERY_RULES } from "@/lib/engine/learning";
import { ScenarioExample } from "@/components/charts/ScenarioExample";
import { SmtMode } from "@/components/practice/SmtMode";
import { QuizRunner, type QuizResult } from "@/components/QuizRunner";
import { Badge, Button, Card, cn, Empty, Notice, ProgressRing, Tabs } from "@/components/ui";

export function LessonClient() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const c = getConcept(id);
  const s = useStore();
  const [depth, setDepth] = useState<"beginner" | "advanced">("beginner");
  const [quizKey, setQuizKey] = useState(0);
  const [quizOpen, setQuizOpen] = useState(false);
  const [exTab, setExTab] = useState("0");
  const endRef = useRef<HTMLDivElement>(null);
  const stat = s.concepts[id];
  const idx = CONCEPTS.findIndex((x) => x.id === id);
  const prev = CONCEPTS[idx - 1];
  const next = CONCEPTS[idx + 1];

  // mark as read once the learner reaches the end of the explanation sections
  useEffect(() => {
    if (!c || stat?.read || !endRef.current) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          s.markLessonRead(c.id);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(endRef.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.id, stat?.read]);
  useEffect(() => {
    setQuizOpen(false);
    setExTab("0");
    window.scrollTo({ top: 0 });
  }, [id]);

  const linkedVideos = useMemo(() => s.videos.filter((v) => v.conceptIds.includes(id)), [s.videos, id]);

  if (!c) return <Empty title="Lesson not found" body="This concept doesn't exist." action={<Button href="/academy">Back to Academy</Button>} />;

  const mastery = masteryOf(stat);
  const status = conceptStatus(stat);
  const onQuizDone = (r: QuizResult) => s.recordLessonQuiz(c.id, r.correct / r.total);
  const createNote = () => {
    const now = new Date().toISOString();
    const nid = uid();
    s.upsertNote({ id: nid, title: `Notes: ${c.title}`, body: "", tags: [`level-${c.level}`], link: { type: "concept", id: c.id }, createdAt: now, updatedAt: now });
    router.push(`/notes?id=${nid}`);
  };

  const sections: { id: string; label: string }[] = [
    { id: "explain", label: "Explanation" },
    { id: "identify", label: "Identify" },
    { id: "examples", label: "Charts" },
    { id: "practice", label: "Practice" },
    { id: "quiz", label: "Quiz" },
    { id: "videos", label: "Videos" },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
      <div className="min-w-0 space-y-6">
        {/* Header */}
        <div>
          <Link prefetch={false} href="/academy" className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Trading Academy
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="electric">Level {c.level}</Badge>
            <Badge>{c.module}</Badge>
            <Badge>{c.minutes} min</Badge>
            {stat?.read && (
              <Badge tone="emerald">
                <CheckCircle2 className="h-3 w-3" /> Read
              </Badge>
            )}
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">{c.title}</h1>
          <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-muted">{c.short}</p>
        </div>

        {c.frameworkNote && (
          <Notice tone="violet" title="A framework, not a guarantee">
            Smart Money Concepts and ICT terminology vary between educators. These ideas are interpretive frameworks for reading price, not proven descriptions of what institutions actually do. Treat every setup as a hypothesis to be tested.
          </Notice>
        )}

        {/* Explanation */}
        <Card
          className="scroll-mt-20"
          title={
            <span className="flex items-center gap-2" id="explain">
              <BookOpen className="h-4 w-4 text-emerald" /> Explanation
            </span>
          }
          action={<Tabs size="sm" value={depth} onChange={setDepth} tabs={[{ id: "beginner", label: "Simple" }, { id: "advanced", label: "Advanced" }]} />}
        >
          <div className="prose-tm max-w-3xl text-[15px]">
            {(depth === "beginner" ? c.beginner : c.advanced).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {depth === "beginner" && (
            <button onClick={() => setDepth("advanced")} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-electric hover:underline">
              Ready for more depth? Read the advanced explanation <ArrowRight className="h-3 w-3" />
            </button>
          )}
          {c.keyTerms.length > 0 && (
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {c.keyTerms.map((k) => (
                <div key={k.term} className="rounded-lg border border-line bg-panel-2/50 px-3 py-2.5">
                  <div className="text-xs font-semibold text-ink">{k.term}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-muted">{k.def}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Identify / useful / fails / mistakes */}
        <div id="identify" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
          <ListCard icon={<Target className="h-4 w-4 text-electric" />} title="How to identify it" items={c.identify} />
          <ListCard icon={<Lightbulb className="h-4 w-4 text-emerald" />} title="When it may be useful" items={c.useful} />
          <ListCard icon={<ShieldAlert className="h-4 w-4 text-amber" />} title="When it may fail" items={c.fails} />
          <ListCard icon={<XCircle className="h-4 w-4 text-bear" />} title="Common mistakes" items={c.mistakes} />
        </div>
        <div ref={endRef} />

        {/* Chart examples */}
        <Card
          className="scroll-mt-20"
          title={
            <span id="examples" className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-violet" /> Interactive chart examples
            </span>
          }
          subtitle="Simulated educational charts with exact annotations. Each starts at the decision point: think first, then reveal the outcome. Failures are included deliberately."
          action={
            c.examples.length > 1 && (
              <Tabs
                size="sm"
                value={exTab}
                onChange={setExTab}
                tabs={c.examples.map((e, i) => ({ id: String(i), label: `${e.direction === "bull" ? "Bull" : "Bear"} · ${e.outcome === "success" ? "works" : "fails"}` }))}
              />
            )
          }
        >
          {c.examples.length ? <ScenarioExample key={`${c.id}-${exTab}`} example={c.examples[Number(exTab)] ?? c.examples[0]} height={380} /> : <p className="text-sm text-muted">This concept is about numbers and process rather than a chart pattern. Use the exercises and calculators below.</p>}
        </Card>

        {c.id === "l3-smt" && (
          <Card title="Two correlated markets, side by side" subtitle="SMT divergence needs two charts: one market takes its prior extreme, the correlated one fails to. Simulated example with the full outcome shown.">
            <SmtMode seed={4242} demo />
            <Button size="sm" variant="secondary" className="mt-3" href="/practice?mode=smt">
              Practise SMT divergence
            </Button>
          </Card>
        )}

        {/* Exercises */}
        <Card
          className="scroll-mt-20"
          title={
            <span id="practice" className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-emerald" /> Practical exercises
            </span>
          }
        >
          <div className="grid gap-4 md:grid-cols-2">
            {c.exercises.map((ex, i) => (
              <div key={i} className="flex flex-col rounded-xl border border-line bg-panel-2/40 p-4">
                <div className="text-sm font-semibold">{ex.title}</div>
                <ol className="mt-2 flex-1 list-decimal space-y-1.5 pl-4 text-sm text-muted marker:text-faint">
                  {ex.steps.map((st, k) => (
                    <li key={k}>{st}</li>
                  ))}
                </ol>
                {ex.practice && (
                  <Button size="sm" variant="secondary" className="mt-3 self-start" href={`/${ex.practice.mode === "replay" ? "replay" : "practice"}?mode=${ex.practice.mode}${ex.practice.scenario ? `&scenario=${ex.practice.scenario}` : ""}&concept=${c.id}`}>
                    <Crosshair className="h-3.5 w-3.5" /> Open in {ex.practice.mode === "replay" ? "Market Replay" : "Chart Lab"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Quiz */}
        <Card
          className="scroll-mt-20"
          glow="electric"
          title={
            <span id="quiz" className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-electric" /> Lesson quiz
            </span>
          }
          subtitle={`${c.quiz.length} questions · pass mark ${Math.round(MASTERY_RULES.lessonQuizPass * 100)}% · best so far ${stat?.lessonQuizBest != null ? Math.round(stat.lessonQuizBest * 100) + "%" : "not attempted"}`}
        >
          {quizOpen ? (
            <div key={quizKey}>
              <QuizRunner questions={c.quiz} source="lesson" onFinish={onQuizDone} />
              <div className="mt-4 flex justify-center">
                <Button variant="ghost" onClick={() => setQuizKey((k) => k + 1)}>
                  Retake quiz
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-lg text-sm text-muted">Test yourself to turn reading into demonstrated understanding. Wrong answers go into your spaced-repetition queue and My Mistakes.</p>
              <Button variant="electric" onClick={() => setQuizOpen(true)}>
                Start quiz
              </Button>
            </div>
          )}
        </Card>

        {/* Videos */}
        <Card
          className="scroll-mt-20"
          title={
            <span id="videos" className="flex items-center gap-2">
              <PlaySquare className="h-4 w-4 text-bear" /> Related videos
            </span>
          }
          subtitle="Search links open YouTube with a focused query. Nothing here is a fabricated video or endorsement. Save videos you find in the YouTube Hub to unlock study pages."
        >
          {linkedVideos.length > 0 && (
            <div className="mb-4 grid gap-2 sm:grid-cols-2">
              {linkedVideos.map((v) => (
                <Link prefetch={false} key={v.id} href={`/videos/watch?id=${v.id}`} className="flex items-center gap-3 rounded-lg border border-line p-2 hover:bg-panel-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" className="h-12 w-20 rounded object-cover" />
                  <div className="min-w-0">
                    <div className="truncate text-sm">{v.title}</div>
                    <div className="text-xs text-muted">{v.channel}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {c.videoQueries.map((q) => (
              <a key={q} href={ytSearch(q)} target="_blank" rel="noopener noreferrer" className="chip hover:border-faint hover:text-ink">
                <Search className="h-3 w-3" /> {q} <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          {prev ? (
            <Button variant="ghost" href={`/academy/${prev.id}`}>
              <ArrowLeft className="h-4 w-4" /> <span className="max-w-[120px] truncate sm:max-w-none">{prev.title}</span>
            </Button>
          ) : (
            <span />
          )}
          {next && (
            <Button variant="outline" href={`/academy/${next.id}`}>
              <span className="max-w-[120px] truncate sm:max-w-none">{next.title}</span> <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Sidebar */}
      <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
        <Card>
          <div className="flex items-center gap-4">
            <ProgressRing value={mastery} size={84} stroke={7} tone={status === "mastered" ? "emerald" : status === "weak" ? "amber" : "electric"} sub="Mastery" />
            <div className="text-xs text-muted">
              <div className="mb-1 text-sm font-semibold capitalize text-ink">{status === "new" ? "Not started" : status}</div>
              {stat?.attempts ?? 0} graded attempts
              <br />
              {stat ? `${Math.round(stat.ewma * 100)}% recent accuracy` : "No answers yet"}
            </div>
          </div>
          <div className="mt-4 space-y-1.5 text-[11px] text-muted">
            <Req ok={!!stat?.read} label="Lesson read" />
            <Req ok={(stat?.attempts ?? 0) >= MASTERY_RULES.minAttempts} label={`${MASTERY_RULES.minAttempts}+ graded attempts`} />
            <Req ok={mastery >= MASTERY_RULES.masteredScore} label="80%+ recency-weighted accuracy" />
            <Req ok={(stat?.lessonQuizBest ?? 0) >= MASTERY_RULES.lessonQuizPass} label="Lesson quiz passed (80%)" />
          </div>
          {status === "mastered" && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald/10 px-3 py-2 text-xs font-medium text-emerald">
              <Award className="h-4 w-4" /> Mastery badge earned
            </div>
          )}
        </Card>
        <Card padded={false} className="p-2">
          <nav className="hidden xl:block" aria-label="Lesson sections">
            {sections.map((sec) => (
              <a key={sec.id} href={`#${sec.id}`} className="block rounded-md px-3 py-1.5 text-sm text-muted hover:bg-panel-2 hover:text-ink">
                {sec.label}
              </a>
            ))}
          </nav>
          <div className="grid gap-1.5 p-1 xl:mt-1 xl:border-t xl:border-line xl:pt-2">
            {!stat?.read && (
              <Button size="sm" variant="secondary" onClick={() => s.markLessonRead(c.id)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark as read
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={createNote}>
              <StickyNote className="h-3.5 w-3.5" /> Take notes
            </Button>
            <Button size="sm" variant="secondary" href={`/mentor?ask=${encodeURIComponent(`Explain "${c.title}" with a chart example and quiz me on it.`)}`}>
              Ask the AI mentor
            </Button>
          </div>
        </Card>
      </aside>
    </div>
  );
}

function ListCard({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  return (
    <Card title={<span className="flex items-center gap-2">{icon}{title}</span>}>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
            {it}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Req({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={cn("flex items-center gap-2", ok && "text-emerald")}>
      {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="ml-[3px] mr-[3px] h-2 w-2 rounded-full border border-faint" />}
      {label}
    </div>
  );
}
