"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, XCircle, Shuffle, GripVertical } from "lucide-react";
import { buildScenario } from "@/lib/market/scenarios";
import { randomSeed, Rng } from "@/lib/market/rng";
import { CandleChart } from "@/components/charts/CandleChart";
import { Badge, Button, Card, cn } from "@/components/ui";
import { useStore } from "@/store";
import type { Annotation } from "@/lib/market/types";

const LABELS = ["HH", "HL", "LH", "LL"] as const;

/** Drag-and-drop (or tap-to-place) structure labels onto numbered swing points of a real trend scenario. */
export function LabelChallenge() {
  const record = useStore((s) => s.recordPractice);
  const [seed, setSeed] = useState(randomSeed);
  const sc = useMemo(() => buildScenario({ kind: "trend", seed, outcome: "success" }), [seed]);
  const points = useMemo(() => {
    const r = new Rng(seed);
    const ms = sc.annotations.filter((a): a is Extract<Annotation, { type: "marker" }> => a.type === "marker" && (LABELS as readonly string[]).includes(a.text.replace(" (latest)", "")) && a.index <= sc.cut);
    const uniq = ms.filter((m, i) => ms.findIndex((x) => x.index === m.index) === i);
    return r.shuffle(uniq).slice(0, 4).sort((a, b) => a.index - b.index).map((m) => ({ ...m, answer: m.text.replace(" (latest)", "") }));
  }, [sc, seed]);
  const [slots, setSlots] = useState<Record<number, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const markers = points.map((p, i) => ({ index: p.index, price: p.price, text: `${i + 1}`, color: "amber" as const, position: p.position }));
  const place = (slot: number, label: string) => !checked && setSlots((s) => ({ ...s, [slot]: label }));
  const correctCount = points.filter((p, i) => slots[i] === p.answer).length;
  const check = () => {
    setChecked(true);
    const ok = correctCount === points.length;
    record({ mode: "identify", scenario: "trend-labels", conceptIds: [sc.direction === "bull" ? "l2-hh-hl" : "l2-lh-ll", "l2-market-structure"], correct: ok, score: Math.round((correctCount / points.length) * 100), summary: "Label swing points" }, ok ? undefined : { mistakes: [{ category: "Chart identification", title: "Mislabelled market-structure swing points", detail: "Compare each swing with the previous swing of the same type: a high above the prior high is HH, below it LH; a low above the prior low is HL, below it LL.", conceptId: "l2-market-structure" }] });
  };
  const reset = () => (setSeed(randomSeed()), setSlots({}), setChecked(false));

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <CandleChart candles={sc.candles} visible={sc.cut + 1} height={460} decimals={sc.instrument.decimals} tradeMarkers={markers} annotations={checked ? sc.annotations.filter((a) => a.type !== "marker" || a.index <= sc.cut) : []} label={<span className="font-semibold">{sc.instrument.symbol} · {sc.timeframe}</span>} />
      <Card title="Label the swing points" subtitle="Drag each label onto a numbered slot (or tap a label, then a slot).">
        <div className="mb-4 flex flex-wrap gap-2">
          {LABELS.map((l) => (
            <button
              key={l}
              draggable={!checked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", l)}
              onClick={() => setHeld(held === l ? null : l)}
              className={cn("flex cursor-grab items-center gap-1 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold active:cursor-grabbing", held === l ? "border-electric bg-electric/15 text-electric" : "border-line bg-panel-2")}
              aria-pressed={held === l}
            >
              <GripVertical className="h-3 w-3 text-faint" />
              {l}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {points.map((p, i) => {
            const v = slots[i];
            const ok = checked && v === p.answer;
            const bad = checked && v !== p.answer;
            return (
              <div
                key={i}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => place(i, e.dataTransfer.getData("text/plain"))}
                onClick={() => held && (place(i, held), setHeld(null))}
                className={cn("flex items-center gap-3 rounded-xl border border-dashed px-3 py-2.5 transition", ok ? "border-emerald bg-emerald/10" : bad ? "border-bear bg-bear/10" : v ? "border-electric/60" : "border-line hover:border-faint")}
              >
                <span className="grid h-6 w-6 place-items-center rounded-md bg-amber/15 text-xs font-bold text-amber">{i + 1}</span>
                <span className="flex-1 font-mono text-sm">{v ?? <span className="text-faint">drop label</span>}</span>
                {ok && <CheckCircle2 className="h-4 w-4 text-emerald" />}
                {bad && (
                  <span className="flex items-center gap-1 text-xs text-bear">
                    <XCircle className="h-4 w-4" /> {p.answer}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {checked ? (
          <div className="mt-4 space-y-3">
            <Badge tone={correctCount === points.length ? "emerald" : "amber"}>
              {correctCount}/{points.length} correct
            </Badge>
            <p className="text-xs leading-relaxed text-muted">Each swing is compared with the previous swing of the same type. Full annotations are now shown on the chart.</p>
            <Button variant="primary" className="w-full" onClick={reset}>
              <Shuffle className="h-4 w-4" /> New chart
            </Button>
          </div>
        ) : (
          <Button variant="primary" className="mt-4 w-full" disabled={Object.keys(slots).length < points.length} onClick={check}>
            Check labels
          </Button>
        )}
      </Card>
    </div>
  );
}
