"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, Play, RotateCcw, CheckCircle2, XCircle } from "lucide-react";
import type { ChartExampleRef } from "@/types/content";
import { buildScenario } from "@/lib/market/scenarios";
import { CandleChart } from "./CandleChart";
import { Badge, Button, cn } from "@/components/ui";

/**
 * Renders a ChartExampleRef as an annotated, interactive chart.
 * The user can hide/show annotations and reveal "what happened next" from the decision point.
 */
export function ScenarioExample({ example, height = 340, compact }: { example: ChartExampleRef; height?: number; compact?: boolean }) {
  const sc = useMemo(() => buildScenario({ kind: example.scenario, direction: example.direction, outcome: example.outcome, seed: example.seed }), [example]);
  const [ann, setAnn] = useState(true);
  const [revealed, setRevealed] = useState(example.scenario === "anatomy");
  const visible = revealed ? sc.candles.length : sc.cut + 1;
  return (
    <div className="space-y-2.5">
      <CandleChart
        candles={sc.candles}
        visible={visible}
        annotations={sc.annotations.filter((a) => (a.type === "marker" ? a.index <= visible - 1 : a.type === "segment" ? Math.max(a.a.i, a.b.i) <= visible - 1 : true))}
        showAnnotations={ann}
        overlays={sc.overlays}
        rsi={sc.rsi}
        height={height}
        decimals={sc.instrument.decimals}
        label={
          <span className="flex items-center gap-2">
            <span className="font-semibold">{sc.instrument.symbol}</span>
            <span className="text-faint">{sc.timeframe}</span>
            <Badge tone={example.direction === "bull" ? "emerald" : "bear"}>{example.direction === "bull" ? "Bullish" : "Bearish"}</Badge>
            {revealed && example.scenario !== "anatomy" && (
              <Badge tone={example.outcome === "success" ? "emerald" : "amber"}>
                {example.outcome === "success" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {example.outcome === "success" ? "Played out" : "Failed"}
              </Badge>
            )}
          </span>
        }
      />
      <div className={cn("flex flex-wrap items-start justify-between gap-2", compact && "text-xs")}>
        <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted">{example.caption}</p>
        <div className="flex gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => setAnn((a) => !a)}>
            {ann ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {ann ? "Hide labels" : "Show labels"}
          </Button>
          {example.scenario !== "anatomy" &&
            (revealed ? (
              <Button size="sm" variant="ghost" onClick={() => setRevealed(false)}>
                <RotateCcw className="h-3.5 w-3.5" /> Back to decision
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setRevealed(true)}>
                <Play className="h-3.5 w-3.5" /> Reveal outcome
              </Button>
            ))}
        </div>
      </div>
      {revealed && example.scenario !== "anatomy" && <p className="rounded-lg border border-line bg-panel-2/60 px-3 py-2 text-xs leading-relaxed text-muted">{sc.narrative.after}</p>}
    </div>
  );
}
