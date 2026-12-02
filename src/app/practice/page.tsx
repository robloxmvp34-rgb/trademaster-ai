"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Crosshair, Eye, Target, Bug, Shuffle, GitCompare } from "lucide-react";
import type { Direction, ScenarioKind } from "@/types/content";
import { buildScenario, IDENTIFY_SCENARIOS, SCENARIO_LABEL, TRADEABLE_SCENARIOS } from "@/lib/market/scenarios";
import { randomSeed } from "@/lib/market/rng";
import { useStore } from "@/store";
import { Badge, Button, PageHeader, Select, Tabs, Skeleton, fmtPct } from "@/components/ui";
import { IdentifyMode } from "@/components/practice/IdentifyMode";
import { PredictMode } from "@/components/practice/PredictMode";
import { TradeMode } from "@/components/practice/TradeMode";
import { MistakeMode } from "@/components/practice/MistakeMode";
import { SmtMode } from "@/components/practice/SmtMode";
import { CONCEPT_MAP } from "@/lib/content";

type Mode = "identify" | "predict" | "trade" | "mistake" | "smt";
const MODES: { id: Mode; label: string; icon: typeof Crosshair; desc: string }[] = [
  { id: "identify", label: "Identify", icon: Crosshair, desc: "Find the concept on an unlabelled chart" },
  { id: "predict", label: "Predict", icon: Eye, desc: "Call direction, then watch the future unfold" },
  { id: "trade", label: "Find the trade", icon: Target, desc: "Plan entry, stop, target and size; replay it" },
  { id: "mistake", label: "Spot the mistake", icon: Bug, desc: "Diagnose what went wrong in a bad trade" },
  { id: "smt", label: "SMT divergence", icon: GitCompare, desc: "Compare two correlated markets" },
];

function PracticeInner() {
  const params = useSearchParams();
  const router = useRouter();
  const practice = useStore((s) => s.practice);
  const initialMode = (params.get("mode") as Mode) || "identify";
  const [mode, setMode] = useState<Mode>(MODES.some((m) => m.id === initialMode) ? initialMode : "identify");
  const [kind, setKind] = useState<string>(params.get("scenario") ?? "random");
  const [dirPref, setDirPref] = useState<string>(params.get("direction") ?? "random");
  const [seed, setSeed] = useState<number>(() => randomSeed());
  const concept = params.get("concept");

  useEffect(() => {
    const p = new URLSearchParams();
    p.set("mode", mode);
    if (kind !== "random") p.set("scenario", kind);
    if (dirPref !== "random") p.set("direction", dirPref);
    if (concept) p.set("concept", concept);
    router.replace(`/practice?${p.toString()}`, { scroll: false });
  }, [mode, kind, dirPref, concept, router]);

  const pool = mode === "identify" ? IDENTIFY_SCENARIOS.filter((k) => k !== "anatomy" || true) : TRADEABLE_SCENARIOS;
  const effectiveKind = useMemo<ScenarioKind>(() => {
    if (kind !== "random" && (pool as string[]).includes(kind)) return kind as ScenarioKind;
    return pool[seed % pool.length];
  }, [kind, seed, pool]);
  const sc = useMemo(() => buildScenario({ kind: effectiveKind, seed, direction: dirPref === "random" ? undefined : (dirPref as Direction) }), [effectiveKind, seed, dirPref]);
  const next = () => setSeed(randomSeed());

  const stats = useMemo(() => {
    const list = practice.filter((p) => p.mode === mode);
    const graded = list.filter((p) => typeof p.correct === "boolean");
    return { n: list.length, acc: graded.length ? graded.filter((p) => p.correct).length / graded.length : null, avg: list.length ? Math.round(list.reduce((a, p) => a + p.score, 0) / list.length) : null };
  }, [practice, mode]);

  return (
    <div>
      <PageHeader
        eyebrow="Interactive chart laboratory"
        title="Chart Practice"
        subtitle="Realistic candlestick scenarios with hidden futures and exact answers. Every exercise is graded and feeds your mastery, mistakes and skill radar."
        actions={
          <div className="flex items-center gap-2 text-xs text-muted">
            <Badge>{stats.n} done</Badge>
            <Badge tone="emerald">{mode === "trade" || mode === "predict" ? `avg score ${stats.avg ?? "—"}` : `accuracy ${fmtPct(stats.acc)}`}</Badge>
          </div>
        }
      />
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => (setMode(m.id), next())} className={`card card-hover flex items-start gap-3 p-3.5 text-left transition ${mode === m.id ? "ring-2 ring-emerald/50" : ""}`}>
            <div className={`rounded-lg p-2 ${mode === m.id ? "bg-emerald/15 text-emerald" : "bg-panel-2 text-muted"}`}>
              <m.icon className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold">{m.label}</div>
              <div className="text-xs text-muted">{m.desc}</div>
            </div>
          </button>
        ))}
      </div>
      {mode !== "mistake" && mode !== "smt" && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Select ariaLabel="Scenario" className="w-auto min-w-[200px]" value={kind} onChange={(v) => (setKind(v), next())} options={[{ value: "random", label: "Random scenario" }, ...pool.map((k) => ({ value: k, label: SCENARIO_LABEL[k] }))]} />
          <Tabs size="sm" value={dirPref} onChange={(v) => (setDirPref(v), next())} tabs={[{ id: "random", label: "Any" }, { id: "bull", label: "Bullish" }, { id: "bear", label: "Bearish" }]} />
          <Button size="sm" variant="ghost" onClick={next}>
            <Shuffle className="h-3.5 w-3.5" /> New chart
          </Button>
          {concept && CONCEPT_MAP.get(concept) && <Badge tone="violet">From lesson: {CONCEPT_MAP.get(concept)!.title}</Badge>}
          <span className="ml-auto text-xs text-faint">Seed #{seed}</span>
        </div>
      )}
      {mode === "identify" && <IdentifyMode sc={sc} onNext={next} />}
      {mode === "predict" && <PredictMode sc={sc} onNext={next} />}
      {mode === "trade" && <TradeMode sc={sc} onNext={next} />}
      {mode === "mistake" && <MistakeMode seed={seed} onNext={next} />}
      {mode === "smt" && <SmtMode seed={seed} onNext={next} />}
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <PracticeInner />
    </Suspense>
  );
}
