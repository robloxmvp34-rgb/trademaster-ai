"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ArrowRight, MoveHorizontal, Ban, CheckCircle2, XCircle, Info } from "lucide-react";
import type { Scenario } from "@/lib/market/types";
import { CandleChart } from "@/components/charts/CandleChart";
import { Badge, Button, Card, cn, Notice } from "@/components/ui";
import { useStore } from "@/store";
import { classifyFuture } from "@/lib/market/simulate";
import { PlaybackBar, usePlayback } from "./shared";

type Call = "bullish" | "bearish" | "consolidation" | "no-trade";
const CALLS: { id: Call; label: string; icon: typeof ArrowUpRight; tone: string }[] = [
  { id: "bullish", label: "Bullish", icon: ArrowUpRight, tone: "emerald" },
  { id: "bearish", label: "Bearish", icon: ArrowDownRight, tone: "bear" },
  { id: "consolidation", label: "Consolidate", icon: MoveHorizontal, tone: "electric" },
  { id: "no-trade", label: "Unclear: no trade", icon: Ban, tone: "amber" },
];

export function PredictMode({ sc, onNext }: { sc: Scenario; onNext: () => void }) {
  const record = useStore((s) => s.recordPractice);
  const [call, setCall] = useState<Call | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const pb = usePlayback(sc.cut + 1, sc.candles.length);
  useEffect(() => {
    setCall(null);
    setPicked([]);
    setReason("");
    setSubmitted(false);
  }, [sc.id]);

  const actual = useMemo(() => classifyFuture(sc.candles, sc.cut), [sc]);
  const evaluation = useMemo(() => {
    if (!call) return null;
    const present = sc.confluences.filter((c) => c.present);
    const tp = picked.filter((id) => present.some((p) => p.id === id)).length;
    const fp = picked.filter((id) => !present.some((p) => p.id === id)).length;
    const reasoning = Math.max(0, Math.min(1, (tp - fp) / Math.max(1, present.length)));
    const lowEvidence = ["news-spike", "volatility"].includes(sc.kind);
    const dirOk = call === actual;
    // "no trade" is a valid answer: fully credited when the evidence was genuinely poor, partially otherwise
    const noTradeScore = call === "no-trade" ? (lowEvidence ? 1 : 0.5) : 0;
    const decision = call === "no-trade" ? noTradeScore : dirOk ? 1 : lowEvidence ? 0.2 : 0;
    const wrote = reason.trim().length >= 25 ? 1 : reason.trim().length > 0 ? 0.5 : 0;
    const score = Math.round(100 * (0.4 * reasoning + 0.4 * decision + 0.2 * wrote));
    const soundButWrong = !dirOk && call !== "no-trade" && reasoning >= 0.6 && call === (sc.direction === "bull" ? "bullish" : "bearish");
    const luckyRight = dirOk && reasoning < 0.34;
    return { tp, fp, reasoning, decision, score, dirOk, lowEvidence, soundButWrong, luckyRight, present };
  }, [call, picked, reason, sc, actual]);

  const submit = () => {
    if (!call || !evaluation) return;
    setSubmitted(true);
    pb.play();
    const mistakes: { category: "Prediction" | "Psychology"; title: string; detail: string; conceptId?: string }[] = [];
    for (const id of picked) {
      const c = sc.confluences.find((x) => x.id === id);
      if (c && !c.present) mistakes.push({ category: "Prediction", title: `Claimed a confluence that wasn't present: ${c.label}`, detail: `On a ${sc.title} chart you selected "${c.label}", but it was not visible before the decision point. Only trade what is actually on the chart.`, conceptId: sc.conceptIds[0] });
    }
    if (evaluation.lowEvidence && call !== "no-trade") mistakes.push({ category: "Psychology", title: "Forced a directional call in unclear conditions", detail: "The chart offered no structure after a volatility event. Standing aside is a professional decision.", conceptId: "l5-patience" });
    record({ mode: "predict", scenario: sc.kind, conceptIds: sc.conceptIds, correct: call === "no-trade" ? evaluation.lowEvidence : evaluation.dirOk, score: evaluation.score, summary: `${call} vs actual ${actual}` }, { mistakes, noTrade: call === "no-trade" && evaluation.lowEvidence });
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <CandleChart
          candles={sc.candles}
          visible={submitted ? pb.pos : sc.cut + 1}
          annotations={submitted && pb.done ? sc.annotations : []}
          overlays={sc.overlays}
          rsi={sc.rsi}
          height={500}
          decimals={sc.instrument.decimals}
          tradeMarkers={[{ index: sc.cut, price: sc.candles[sc.cut].close, text: "Decision", color: "amber", position: "above" }]}
          label={
            <span className="flex items-center gap-2">
              <span className="font-semibold">{sc.instrument.symbol}</span>
              <span className="text-faint">{sc.timeframe}</span>
              {!submitted && <Badge tone="amber">Future hidden</Badge>}
            </span>
          }
        />
        {submitted && <PlaybackBar pb={pb} total={sc.candles.length} label={`${Math.max(0, pb.pos - sc.cut - 1)}/${sc.candles.length - sc.cut - 1} future candles`} />}
      </div>
      <div className="space-y-4">
        {!submitted ? (
          <Card glow="violet" title="What happens next?" subtitle="Price direction over roughly the next 18 candles. 'No trade' is a legitimate answer.">
            <div className="grid grid-cols-2 gap-2">
              {CALLS.map((c) => (
                <button key={c.id} onClick={() => setCall(c.id)} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition", call === c.id ? `border-${c.tone} bg-${c.tone}/10 text-${c.tone}` : "border-line text-muted hover:text-ink")}>
                  <c.icon className="h-4 w-4" /> {c.label}
                </button>
              ))}
            </div>
            <div className="label mb-2 mt-5">Which confluences are actually present?</div>
            <div className="space-y-1.5">
              {sc.confluences.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-panel-2">
                  <input type="checkbox" className="mt-0.5 accent-[rgb(var(--electric))]" checked={picked.includes(c.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))} />
                  <span className="text-muted">{c.label}</span>
                </label>
              ))}
            </div>
            <div className="label mb-2 mt-5">Your reasoning</div>
            <textarea className="input min-h-[84px] resize-y" placeholder="What evidence do you see? What would invalidate your view?" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button variant="primary" className="mt-4 w-full" onClick={submit} disabled={!call}>
              Submit &amp; reveal the future
            </Button>
          </Card>
        ) : (
          evaluation && (
            <>
              <Card className={cn(evaluation.score >= 70 ? "border-emerald/40" : evaluation.score >= 40 ? "border-amber/40" : "border-bear/40")}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="label">Process score</div>
                    <div className="kpi mt-1">{evaluation.score}/100</div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="text-muted">You said</div>
                    <div className="font-semibold capitalize">{call?.replace("-", " ")}</div>
                    <div className="mt-1 text-muted">Market did</div>
                    <div className="font-semibold capitalize">{actual}</div>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 text-xs">
                  <Row ok={evaluation.reasoning >= 0.6} label={`Evidence: ${evaluation.tp}/${evaluation.present.length} real confluences spotted${evaluation.fp ? `, ${evaluation.fp} imagined` : ""}`} />
                  <Row ok={call === "no-trade" ? evaluation.lowEvidence : evaluation.dirOk} label={call === "no-trade" ? (evaluation.lowEvidence ? "Standing aside was the disciplined choice here" : "No trade is acceptable, but there was usable evidence") : evaluation.dirOk ? "Direction call matched the outcome" : "Direction call did not match"} />
                  <Row ok={reason.trim().length >= 25} label="Reasoning written down" />
                </div>
                {evaluation.luckyRight && <Notice tone="amber" title="Right for the wrong reasons?">You called the direction but identified little real evidence. A correct prediction is not automatically a good decision; repeating this process would be a coin-flip.</Notice>}
                {evaluation.soundButWrong && <div className="mt-3"><Notice tone="electric" title="Sound reasoning, unfavourable outcome">Your read matched the evidence, but this setup failed. Losing on a well-reasoned setup is part of trading. Judge decisions by process across many trades.</Notice></div>}
              </Card>
              <Card title="What the evidence said">
                <p className="text-sm leading-relaxed text-muted">{sc.narrative.before}</p>
                <div className="mt-3 space-y-1">
                  {sc.confluences.map((c) => (
                    <div key={c.id} className="flex items-start gap-2 text-xs">
                      {c.present ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />}
                      <span className={c.present ? "text-ink" : "text-faint line-through"}>{c.label}</span>
                      {picked.includes(c.id) && <Badge tone={c.present ? "emerald" : "bear"}>{c.present ? "you spotted" : "imagined"}</Badge>}
                    </div>
                  ))}
                </div>
                <div className="label mb-1 mt-4">What actually happened</div>
                <p className="text-sm leading-relaxed text-muted">{pb.done ? sc.narrative.after : "Watch the replay…"}</p>
                <p className="mt-3 flex items-start gap-1.5 text-[11px] text-faint">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" /> Simulated chart. Outcomes were randomly assigned to include both successes and failures.
                </p>
              </Card>
              <Button variant="primary" className="w-full" onClick={onNext}>
                Next chart <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          )
        )}
      </div>
    </div>
  );
}

function Row({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-start gap-2">
      {ok ? <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0 text-emerald" /> : <XCircle className="mt-px h-3.5 w-3.5 shrink-0 text-bear" />}
      <span className="text-muted">{label}</span>
    </div>
  );
}
