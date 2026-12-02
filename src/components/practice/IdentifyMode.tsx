"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle, ArrowRight, HelpCircle } from "lucide-react";
import type { Scenario } from "@/lib/market/types";
import { CandleChart, type Drawing, type Tool } from "@/components/charts/CandleChart";
import { Badge, Button, Card, cn } from "@/components/ui";
import { useStore } from "@/store";
import { CONCEPT_MAP } from "@/lib/content";
import { gradeTarget } from "./shared";
import Link from "next/link";

export function IdentifyMode({ sc, onNext }: { sc: Scenario; onNext: () => void }) {
  const record = useStore((s) => s.recordPractice);
  const target = useMemo(() => sc.targets[sc.seed % Math.max(1, sc.targets.length)], [sc]);
  const defaultTool: Tool = target?.answerMode === "candle" ? "click" : target?.answerMode === "level" ? "level" : "rect";
  const [tool, setTool] = useState<Tool>(defaultTool);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [result, setResult] = useState<{ correct: boolean; reason: string } | null>(null);
  useEffect(() => {
    setTool(defaultTool);
    setDrawings([]);
    setResult(null);
  }, [sc.id, defaultTool]);

  if (!target) return <Card>This chart has no identification question. Try another.</Card>;

  const submit = () => {
    const g = gradeTarget(target, drawings);
    if (g.reason.startsWith("Select") || g.reason.startsWith("Place") || g.reason.startsWith("Draw a")) return setResult({ correct: false, reason: g.reason + " " });
    setResult(g);
    record(
      { mode: "identify", scenario: sc.kind, conceptIds: [target.conceptId, ...sc.conceptIds.filter((c) => c !== target.conceptId)], correct: g.correct, score: g.correct ? 100 : 0, summary: target.question },
      g.correct ? undefined : { mistakes: [{ category: "Chart identification", title: `Misidentified: ${target.question.replace(/\.$/, "")}`, detail: target.explanation, conceptId: target.conceptId }] },
    );
  };
  const graded = result && !result.reason.endsWith(" ");
  const toolHint = { candle: "Use the crosshair tool and click the candle.", level: "Use the horizontal-line tool and click the price.", zone: "Use the rectangle tool and drag over the zone." }[target.answerMode];

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <CandleChart
        candles={sc.candles}
        visible={sc.cut + 1}
        annotations={graded ? sc.annotations.filter((a) => (a.type === "marker" ? a.index <= sc.cut : true)) : []}
        overlays={sc.overlays}
        rsi={sc.rsi}
        height={500}
        tools={["click", "rect", "level", "line"]}
        tool={tool}
        onToolChange={setTool}
        drawings={drawings}
        onDraw={(d) => !graded && setDrawings((x) => [...x.filter((y) => y.kind !== d.kind || d.kind === "line"), d])}
        onClearDrawings={() => !graded && setDrawings([])}
        highlight={graded ? target.zone : null}
        decimals={sc.instrument.decimals}
        label={
          <span className="flex items-center gap-2">
            <span className="font-semibold">{sc.instrument.symbol}</span>
            <span className="text-faint">{sc.timeframe}</span>
          </span>
        }
      />
      <div className="space-y-4">
        <Card glow="electric">
          <div className="label mb-2 flex items-center gap-1.5 text-electric">
            <HelpCircle className="h-3.5 w-3.5" /> Question
          </div>
          <p className="text-[15px] font-medium leading-relaxed">{target.question}</p>
          <p className="mt-2 text-xs text-muted">{toolHint} No labels are shown until you submit.</p>
          {result && !graded && <p className="mt-3 text-xs font-medium text-amber">{result.reason}</p>}
          {!graded ? (
            <Button variant="primary" className="mt-4 w-full" onClick={submit} disabled={!drawings.length}>
              Submit answer
            </Button>
          ) : (
            <Button variant="primary" className="mt-4 w-full" onClick={onNext}>
              Next chart <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </Card>
        {graded && result && (
          <Card className={cn(result.correct ? "border-emerald/40" : "border-bear/40")}>
            <div className={cn("flex items-center gap-2 text-sm font-semibold", result.correct ? "text-emerald" : "text-bear")}>
              {result.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {result.correct ? "Correct" : "Not quite"}
            </div>
            <p className="mt-1 text-xs text-muted">{result.reason}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{target.explanation}</p>
            <p className="mt-3 text-xs text-faint">The pulsing green box shows the accepted answer; the full teaching annotations are now visible.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[target.conceptId].map((id) => (
                <Link prefetch={false} key={id} href={`/academy/${id}`} className="chip hover:text-ink">
                  Lesson: {CONCEPT_MAP.get(id)?.title}
                </Link>
              ))}
            </div>
          </Card>
        )}
        <Card>
          <div className="label mb-2">Context</div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="amber">Simulated chart</Badge>
            <Badge>{sc.instrument.name}</Badge>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">Synthetic educational data with known answers, so every chart can be graded exactly. Use Market Replay for real historical data.</p>
        </Card>
      </div>
    </div>
  );
}
