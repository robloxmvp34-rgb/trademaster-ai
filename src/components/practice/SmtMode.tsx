"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle, GitCompare } from "lucide-react";
import { buildSmtPair, type SmtPair } from "@/lib/market/smt";
import { CandleChart } from "@/components/charts/CandleChart";
import type { Annotation } from "@/lib/market/types";
import { Badge, Button, Card, Notice, cn } from "@/components/ui";
import { useStore } from "@/store";
import { PlaybackBar, usePlayback } from "./shared";

type Which = "A" | "B" | "both" | "neither";
type Reading = "bull" | "bear" | "none";

/** Annotations proving the divergence: prior extreme → sweep bar on each chart. */
function smtAnnotations(p: SmtPair, primary: boolean): Annotation[] {
  const c = primary ? p.primary.candles : p.secondary.candles;
  const bull = p.direction === "bull";
  const seg = c.slice(p.priorIndex - 1, p.sweepIndex - 1);
  const ext = bull ? Math.min(...seg.map((x) => x.low)) : Math.max(...seg.map((x) => x.high));
  const extIdx = p.priorIndex - 1 + seg.findIndex((x) => (bull ? x.low : x.high) === ext);
  const now = bull ? c[p.sweepIndex].low : c[p.sweepIndex].high;
  const label = primary ? (bull ? "Lower low: liquidity taken" : "Higher high: liquidity taken") : bull ? "Higher low: fails to confirm" : "Lower high: fails to confirm";
  return [
    { type: "segment", a: { i: extIdx, p: ext }, b: { i: p.sweepIndex, p: now }, color: primary ? "bear" : "emerald", label },
    { type: "level", from: extIdx, to: p.sweepIndex + 2, price: ext, color: "muted", dashed: true },
  ];
}

export function SmtMode({ seed, onNext, demo }: { seed: number; onNext?: () => void; demo?: boolean }) {
  const pair = useMemo(() => buildSmtPair(seed), [seed]);
  const record = useStore((s) => s.recordPractice);
  const [which, setWhich] = useState<Which | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [done, setDone] = useState(!!demo);
  const pb = usePlayback(pair.cut + 1, pair.primary.candles.length);
  useEffect(() => {
    setWhich(null);
    setReading(null);
    setDone(!!demo);
  }, [seed, demo]);

  const bull = pair.direction === "bull";
  const word = bull ? "low" : "high";
  const correctWhich: Which = pair.primaryIsA ? "A" : "B";
  const correctReading: Reading = pair.direction;
  const visible = done ? (demo ? pair.primary.candles.length : pb.pos) : pair.cut + 1;

  const charts = [
    { key: "A", primary: pair.primaryIsA },
    { key: "B", primary: !pair.primaryIsA },
  ].map((x) => ({ ...x, candles: x.primary ? pair.primary.candles : pair.secondary.candles, inst: x.primary ? pair.primary.instrument : pair.secondary.instrument }));

  const submit = () => {
    if (!which || !reading) return;
    setDone(true);
    pb.play();
    const ok = which === correctWhich && reading === correctReading;
    record(
      { mode: "identify", scenario: "smt-divergence", conceptIds: ["l3-smt", "l3-liquidity-sweeps"], correct: ok, score: (which === correctWhich ? 50 : 0) + (reading === correctReading ? 50 : 0), summary: "SMT divergence" },
      ok ? undefined : { mistakes: [{ category: "Chart identification", title: "Misread SMT divergence between correlated markets", detail: `Compare the same swing on both charts: if one market takes its prior ${word} and the correlated market does not, the "failure to confirm" is the SMT divergence. Here that pointed ${bull ? "bullish" : "bearish"}.`, conceptId: "l3-smt" }] },
    );
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <div className="space-y-3">
        {charts.map((c) => (
          <CandleChart
            key={c.key + seed}
            candles={c.candles}
            visible={visible}
            height={demo ? 250 : 270}
            decimals={c.inst.decimals}
            annotations={done && (demo || pb.done || pb.pos > pair.sweepIndex) ? smtAnnotations(pair, c.primary) : []}
            tradeMarkers={done && !demo ? [] : [{ index: pair.cut, price: c.candles[pair.cut].close, text: "Now", color: "amber", position: "above" }]}
            label={
              <span className="flex items-center gap-2">
                <Badge tone="electric">Chart {c.key}</Badge>
                <span className="font-semibold">{c.inst.symbol}</span>
                <span className="text-faint">15m</span>
              </span>
            }
          />
        ))}
        {done && !demo && <PlaybackBar pb={pb} total={pair.primary.candles.length} />}
      </div>
      {!demo && (
        <div className="space-y-4">
          {!done ? (
            <Card glow="violet" title={<span className="flex items-center gap-2"><GitCompare className="h-4 w-4 text-violet" /> Compare the two markets</span>} subtitle="These simulated markets are positively correlated: they usually move together.">
              <div className="label mb-2">1. Which market took out its prior {word}?</div>
              <div className="grid grid-cols-2 gap-2">
                {(["A", "B", "both", "neither"] as Which[]).map((w) => (
                  <button key={w} onClick={() => setWhich(w)} className={cn("rounded-lg border px-3 py-2 text-sm font-medium capitalize", which === w ? "border-electric bg-electric/10 text-electric" : "border-line text-muted hover:text-ink")}>
                    {w === "A" || w === "B" ? `Chart ${w}` : w}
                  </button>
                ))}
              </div>
              <div className="label mb-2 mt-5">2. What does that suggest?</div>
              <div className="space-y-2">
                {(
                  [
                    ["bull", "Bullish SMT divergence"],
                    ["bear", "Bearish SMT divergence"],
                    ["none", "No divergence: both confirm"],
                  ] as [Reading, string][]
                ).map(([k, l]) => (
                  <button key={k} onClick={() => setReading(k)} className={cn("w-full rounded-lg border px-3 py-2 text-left text-sm", reading === k ? "border-electric bg-electric/10 text-electric" : "border-line text-muted hover:text-ink")}>
                    {l}
                  </button>
                ))}
              </div>
              <Button variant="primary" className="mt-5 w-full" onClick={submit} disabled={!which || !reading}>
                Submit &amp; reveal
              </Button>
            </Card>
          ) : (
            <>
              <Card className={cn(which === correctWhich && reading === correctReading ? "border-emerald/40" : "border-bear/40")}>
                <Row ok={which === correctWhich} label={`Chart ${correctWhich} took its prior ${word}; chart ${correctWhich === "A" ? "B" : "A"} did not.`} />
                <Row ok={reading === correctReading} label={`That failure to confirm is ${bull ? "bullish" : "bearish"} SMT divergence.`} />
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {bull
                    ? "One market swept sell-side liquidity below its prior low while its correlated partner held a higher low. ICT reads that as a sign the sell-off lacks broad participation, so the sweep may be a reversal rather than the start of a breakdown."
                    : "One market swept buy-side liquidity above its prior high while its correlated partner made a lower high. ICT reads that as a sign the rally lacks broad participation, so the sweep may be a reversal rather than the start of a breakout."}
                </p>
              </Card>
              {pb.done && (
                <Card title="What happened">
                  <p className="text-sm leading-relaxed text-muted">
                    {pair.outcome === "success"
                      ? `Price reversed ${bull ? "up" : "down"} from the sweep in both markets, as the divergence suggested.`
                      : "The divergence failed: both markets went on to make new extremes. SMT is a framework-based clue, not a guarantee. It still needs structure confirmation and a stop beyond the sweep."}
                  </p>
                </Card>
              )}
              <Notice tone="violet">SMT divergence is ICT terminology. Correlations change over time, and these charts are simulated so the divergence is exact; real markets are messier.</Notice>
              <Button variant="primary" className="w-full" onClick={onNext}>
                Next pair <ArrowRight className="h-4 w-4" />
              </Button>
              <Link prefetch={false} href="/academy/l3-smt" className="block text-center text-xs text-electric hover:underline">
                Revise the SMT divergence lesson
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="mb-1.5 flex items-start gap-2 text-sm">
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-bear" />}
      <span className="text-muted">{label}</span>
    </div>
  );
}
