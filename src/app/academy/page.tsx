"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, CheckCircle2, Circle, AlertTriangle, Award, Clock, Sparkles } from "lucide-react";
import { useStore } from "@/store";
import { CONCEPTS } from "@/lib/content";
import { LEVELS } from "@/lib/content/syllabus";
import { conceptStatus, masteryOf, type ConceptStatus } from "@/lib/engine/learning";
import { Badge, Card, cn, PageHeader, Progress, Tabs, Notice } from "@/components/ui";

const STATUS: Record<ConceptStatus, { label: string; tone: "muted" | "electric" | "amber" | "emerald" | "violet"; icon: typeof Circle }> = {
  new: { label: "Not started", tone: "muted", icon: Circle },
  studying: { label: "Studying", tone: "electric", icon: Sparkles },
  weak: { label: "Needs work", tone: "amber", icon: AlertTriangle },
  proficient: { label: "Proficient", tone: "violet", icon: CheckCircle2 },
  mastered: { label: "Mastered", tone: "emerald", icon: Award },
};
const LEVEL_TONE = ["emerald", "electric", "violet", "amber", "bear"] as const;

export default function Academy() {
  const concepts = useStore((s) => s.concepts);
  const [level, setLevel] = useState<string>("all");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");

  const filtered = useMemo(
    () =>
      CONCEPTS.filter((c) => (level === "all" || String(c.level) === level) && (status === "all" || conceptStatus(concepts[c.id]) === status) && (!q || `${c.title} ${c.short} ${c.module}`.toLowerCase().includes(q.toLowerCase()))),
    [concepts, level, q, status],
  );

  return (
    <div>
      <PageHeader eyebrow="Trading Academy" title="From complete beginner to independent trader" subtitle="79 concepts across five levels. Each one has plain-language and advanced explanations, annotated charts with winning and failing examples, exercises and a quiz. Mastery has to be demonstrated, not clicked through." />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {LEVELS.map((L, i) => {
          const list = CONCEPTS.filter((c) => c.level === L.id);
          const ok = list.filter((c) => ["proficient", "mastered"].includes(conceptStatus(concepts[c.id]))).length;
          const read = list.filter((c) => concepts[c.id]?.read).length;
          return (
            <button key={L.id} onClick={() => setLevel(level === String(L.id) ? "all" : String(L.id))} className={cn("card card-hover p-4 text-left transition", level === String(L.id) && "ring-2 ring-electric/50")}>
              <div className="flex items-center justify-between">
                <Badge tone={LEVEL_TONE[i]}>Level {L.id}</Badge>
                <span className="text-xs tabular-nums text-faint">
                  {ok}/{list.length}
                </span>
              </div>
              <div className="mt-2.5 text-sm font-semibold">{L.name}</div>
              <div className="mt-0.5 line-clamp-2 text-xs text-muted">{L.tagline}</div>
              <Progress value={(ok / list.length) * 100} tone={LEVEL_TONE[i]} className="mt-3" />
              <div className="mt-1.5 text-[11px] text-faint">{read} read</div>
            </button>
          );
        })}
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Filter concepts…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter concepts" />
        </div>
        <Tabs size="sm" value={status} onChange={setStatus} tabs={[{ id: "all", label: "All" }, { id: "new", label: "New" }, { id: "studying", label: "Studying" }, { id: "weak", label: "Needs work" }, { id: "mastered", label: "Mastered" }]} />
      </div>

      {LEVELS.filter((L) => level === "all" || String(L.id) === level).map((L, li) => {
        const modules = [...new Set(CONCEPTS.filter((c) => c.level === L.id).map((c) => c.module))];
        const anyInLevel = filtered.some((c) => c.level === L.id);
        if (!anyInLevel) return null;
        return (
          <section key={L.id} className="mb-8">
            <div className="mb-3 flex items-baseline gap-3">
              <h2 className="font-display text-lg font-semibold">
                Level {L.id}: {L.name}
              </h2>
            </div>
            {L.id === 3 && (
              <div className="mb-4">
                <Notice tone="violet" title="About Smart Money Concepts and ICT">
                  SMC and ICT terminology varies between educators. These concepts are interpretive frameworks for reading price, not proven descriptions of institutional behaviour. Learn them critically and test them with evidence.
                </Notice>
              </div>
            )}
            <div className="space-y-5">
              {modules.map((m) => {
                const list = filtered.filter((c) => c.level === L.id && c.module === m);
                if (!list.length) return null;
                return (
                  <div key={m}>
                    <div className="label mb-2">{m}</div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {list.map((c) => {
                        const st = conceptStatus(concepts[c.id]);
                        const S = STATUS[st];
                        const m = masteryOf(concepts[c.id]);
                        return (
                          <Link prefetch={false} key={c.id} href={`/academy/${c.id}`} className="card card-hover group flex flex-col p-4">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold leading-snug group-hover:text-emerald">{c.title}</h3>
                              <Badge tone={S.tone}>
                                <S.icon className="h-3 w-3" />
                                {S.label}
                              </Badge>
                            </div>
                            <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{c.short}</p>
                            <div className="mt-3 flex items-center gap-3">
                              <Progress value={m} tone={LEVEL_TONE[li % 5]} className="flex-1" height={4} />
                              <span className="w-9 text-right text-[11px] tabular-nums text-faint">{m}%</span>
                              <span className="flex items-center gap-1 text-[11px] text-faint">
                                <Clock className="h-3 w-3" />
                                {c.minutes}m
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {filtered.length === 0 && (
        <Card>
          <p className="text-center text-sm text-muted">No concepts match these filters.</p>
        </Card>
      )}
    </div>
  );
}
