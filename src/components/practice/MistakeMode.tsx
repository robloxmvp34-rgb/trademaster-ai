"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { buildScenario } from "@/lib/market/scenarios";
import type { Scenario } from "@/lib/market/types";
import { CandleChart, type PriceLine, type TradeMarker } from "@/components/charts/CandleChart";
import { Badge, Button, Card, cn } from "@/components/ui";
import { useStore } from "@/store";
import { Rng } from "@/lib/market/rng";
import Link from "next/link";
import { CONCEPT_MAP } from "@/lib/content";

export const MISTAKE_TYPES = [
  { id: "early", label: "Entering too early", concept: "l3-liquidity-sweeps" },
  { id: "chase", label: "Chasing price", concept: "l5-fomo" },
  { id: "liquidity", label: "Ignoring liquidity", concept: "l3-equal-highs-lows" },
  { id: "structure", label: "Trading against market structure", concept: "l2-market-structure" },
  { id: "stop", label: "Poor stop-loss placement", concept: "l3-order-blocks" },
  { id: "risk", label: "Excessive risk", concept: "l4-position-sizing" },
  { id: "news", label: "Trading during major news", concept: "l4-news-fundamentals" },
  { id: "forced", label: "Forcing a trade without sufficient evidence", concept: "l5-patience" },
] as const;
type MistakeId = (typeof MISTAKE_TYPES)[number]["id"];

interface Case {
  sc: Scenario;
  mistake: MistakeId;
  side: "long" | "short";
  entryIdx: number;
  entry: number;
  stop: number;
  target: number;
  riskPct: number;
  story: string;
  explanation: string;
  options: MistakeId[];
}

/** Builds a bad-trade case whose flaw is structurally true of the generated chart. */
export function buildMistakeCase(seed: number): Case {
  const r = new Rng(seed * 13 + 5);
  const mistake = r.pick(MISTAKE_TYPES.map((m) => m.id));
  const dir = r.next() < 0.5 ? "bull" : "bear";
  const s = (x: number) => (dir === "bull" ? x : -x); // sign helper: favourable direction for the setup
  const long = dir === "bull";
  const mk = (kind: Parameters<typeof buildScenario>[0]["kind"], outcome: "success" | "failure" = "success") => buildScenario({ kind, direction: dir, outcome, seed });
  let c: Omit<Case, "options">;
  switch (mistake) {
    case "early": {
      const sc = mk("liquidity-sweep");
      const sw = sc.targets.find((t) => t.id === "sweep")!.zone.from;
      const lvl = sc.annotations.find((a) => a.type === "level");
      const L = lvl && lvl.type === "level" ? lvl.price : sc.candles[sw].low;
      const i = sw - 2;
      const e = sc.candles[i].close;
      const risk = Math.abs(e - L) * 1.15;
      c = { sc, mistake, side: long ? "long" : "short", entryIdx: i, entry: e, stop: e - s(risk), target: e + s(risk * 2.5), riskPct: 0.5, story: `The trader went ${long ? "long" : "short"} ahead of the equal ${long ? "lows" : "highs"}, expecting them to hold, with a stop just beyond them.`, explanation: `Obvious equal ${long ? "lows" : "highs"} are exactly where stops cluster. The entry came before the sweep had happened, and the stop sat inside the liquidity pool, so the sweep took the trade out before the real move. Patience (waiting for the sweep and a close back inside, then displacement) would have given a far better entry.` };
      break;
    }
    case "chase": {
      const sc = mk("bos", "failure");
      const brk = sc.targets[0].zone.from;
      const i = brk + 1;
      const e = long ? sc.candles[i].high : sc.candles[i].low;
      const st = e - s(Math.abs(sc.candles[i].high - sc.candles[i].low) * 0.8);
      c = { sc, mistake, side: long ? "long" : "short", entryIdx: i, entry: e, stop: st, target: e + s(Math.abs(e - st) * 2), riskPct: 0.5, story: "After a huge breakout candle, the trader jumped in at the extreme of the next candle so as not to miss the move.", explanation: "The entry was taken at the most extended price after displacement, far from any level that defines risk. Chasing means a poor location: price often retraces, and the stop is either too wide or (as here) arbitrary. Wait for a pullback to the broken level or a defined zone." };
      break;
    }
    case "liquidity": {
      const sc = mk("equal-levels");
      const cut = sc.cut;
      const lvl = sc.annotations.find((a) => a.type === "level");
      const eq = lvl && lvl.type === "level" ? lvl.price : sc.candles[cut].close;
      const e = sc.candles[cut].close;
      const st = eq + s(Math.abs(eq - e) * 0.15);
      c = { sc, mistake, side: long ? "short" : "long", entryIdx: cut, entry: e, stop: st, target: e - s(Math.abs(st - e) * 2), riskPct: 0.5, story: `The trader ${long ? "shorted" : "bought"} just ${long ? "below" : "above"} the equal ${long ? "highs" : "lows"}, placing the stop a few ${sc.instrument.pipLabel}s beyond them.`, explanation: `Equal ${long ? "highs" : "lows"} are a magnet for liquidity. Placing the stop just beyond them put it in the same place as everyone else's, right where price was likely to be drawn. Price ran the level and took the stop. Either wait for the sweep, or place stops beyond where obvious liquidity rests.` };
      break;
    }
    case "structure": {
      const sc = mk("trend");
      const i = sc.cut;
      const e = sc.candles[i].close;
      const hh = long ? Math.max(...sc.candles.slice(0, i + 1).map((x) => x.high)) : Math.min(...sc.candles.slice(0, i + 1).map((x) => x.low));
      const st = hh + s(Math.abs(hh - e) * 0.1);
      c = { sc, mistake, side: long ? "short" : "long", entryIdx: i, entry: e, stop: st, target: e - s(Math.abs(st - e) * 2), riskPct: 0.5, story: `Price "looked expensive", so the trader went ${long ? "short" : "long"} as it bounced from the latest ${long ? "higher low" : "lower high"}.`, explanation: `The chart showed a clean sequence of ${long ? "higher highs and higher lows" : "lower highs and lower lows"}, and price had just respected a ${long ? "higher low" : "lower high"}. Trading against intact structure, with no change of character, fights the prevailing order flow. Counter-trend ideas need evidence such as a CHoCH first.` };
      break;
    }
    case "stop": {
      const sc = mk("order-block");
      const ob = sc.targets[0].zone;
      const i = sc.cut;
      const e = sc.candles[i].close;
      const mid = (ob.top + ob.bottom) / 2;
      const st = long ? Math.max(mid, Math.min(...sc.candles.slice(i + 1, i + 4).map((x) => x.low)) + (ob.top - ob.bottom) * 0.05) : Math.min(mid, Math.max(...sc.candles.slice(i + 1, i + 4).map((x) => x.high)) - (ob.top - ob.bottom) * 0.05);
      // make sure the tight stop is actually hit by the next candles' wick
      const tight = long ? Math.min(st, ...sc.candles.slice(i + 1, i + 4).map((x) => x.low + (ob.top - ob.bottom) * 0.02)) : Math.max(st, ...sc.candles.slice(i + 1, i + 4).map((x) => x.high - (ob.top - ob.bottom) * 0.02));
      c = { sc, mistake, side: long ? "long" : "short", entryIdx: i, entry: e, stop: tight, target: e + s(Math.abs(e - tight) * 4), riskPct: 0.5, story: "The trader entered at the order block with a very tight stop in the middle of the block, to get a large R:R.", explanation: `The idea is only invalidated if price closes beyond the whole order block (${long ? "below its low" : "above its high"}). A stop inside the block can be taken by normal noise while the idea is still valid. A great R:R on paper is worthless if the stop sits where routine wicks reach. Size down and place the stop beyond structure instead.` };
      break;
    }
    case "risk": {
      const sc = mk("fvg", "failure");
      const z = sc.targets[0].zone;
      const i = sc.cut;
      const e = sc.candles[i].close;
      const st = long ? z.bottom - (z.top - z.bottom) * 0.3 : z.top + (z.top - z.bottom) * 0.3;
      c = { sc, mistake, side: long ? "long" : "short", entryIdx: i, entry: e, stop: st, target: e + s(Math.abs(e - st) * 2), riskPct: 8, story: "A textbook-looking FVG retest. Feeling confident after three wins, the trader risked 8% of the account.", explanation: "The setup and stop placement were reasonable, and setups like this still fail. That's normal. The mistake was size: 8% on one trade means a handful of normal losses would cause a deep drawdown (five 8% losses ≈ −34%, which needs +52% to recover). Confidence after wins is a classic trigger for oversizing. Keep risk fixed and small (e.g. 0.5–1%)." };
      break;
    }
    case "news": {
      const sc = mk("news-spike", r.next() < 0.5 ? "success" : "failure");
      const i = sc.cut;
      const e = long ? sc.candles[i].high : sc.candles[i].low;
      const st = long ? sc.candles[i].low : sc.candles[i].high;
      c = { sc, mistake, side: long ? "long" : "short", entryIdx: i, entry: e, stop: st, target: e + s(Math.abs(e - st)), riskPct: 1, story: "A high-impact release produced a huge candle. The trader jumped in on the spike.", explanation: "Entering on the release candle means wide and unpredictable spreads, slippage, and a two-way whipsaw. There was no structure, no defined level and no edge, only adrenaline. Most plans forbid entries for a set window around red-folder news. Waiting for structure to form after the release is the professional move." };
      break;
    }
    default: {
      const sc = mk("range");
      const mid = sc.annotations.find((a) => a.type === "level" && a.label === "Mid-range");
      const midP = mid && mid.type === "level" ? mid.price : sc.candles[10].close;
      const i = sc.candles.findIndex((x, k) => k > 6 && k < sc.cut && Math.abs(x.close - midP) / midP < 0.0012) ?? 10;
      const idx = i > 0 ? i : Math.floor(sc.cut / 2);
      const e = sc.candles[idx].close;
      const atr = Math.abs(sc.candles[idx].high - sc.candles[idx].low) * 1.2;
      c = { sc, mistake: "forced", side: r.next() < 0.5 ? "long" : "short", entryIdx: idx, entry: e, stop: 0, target: 0, riskPct: 0.5, story: "Bored after a quiet session, the trader opened a position in the middle of a range with no specific trigger.", explanation: "Mid-range is the worst location in a range: there is no edge in either direction and the stop has no structural reference. No confluence, no trigger, only the urge to be in a trade. Forcing trades out of boredom is overtrading. The edges of the range were where any range idea would have had defined risk." };
      c.stop = c.side === "long" ? e - atr : e + atr;
      c.target = c.side === "long" ? e + atr * 2 : e - atr * 2;
      break;
    }
  }
  const distractors = r.shuffle(MISTAKE_TYPES.map((m) => m.id).filter((m) => m !== c.mistake)).slice(0, 3);
  return { ...c, options: r.shuffle([c.mistake, ...distractors]) };
}

export function MistakeMode({ seed, onNext }: { seed: number; onNext: () => void }) {
  const cs = useMemo(() => buildMistakeCase(seed), [seed]);
  const record = useStore((s) => s.recordPractice);
  const [choice, setChoice] = useState<MistakeId | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setChoice(null);
    setDone(false);
  }, [seed]);
  const sc = cs.sc;
  const d = sc.instrument.decimals;
  const def = MISTAKE_TYPES.find((m) => m.id === cs.mistake)!;
  const submit = () => {
    if (!choice) return;
    setDone(true);
    const ok = choice === cs.mistake;
    record({ mode: "mistake", scenario: sc.kind, conceptIds: [def.concept], correct: ok, score: ok ? 100 : 0, summary: `Spot the mistake: ${def.label}` }, ok ? undefined : { mistakes: [{ category: "Psychology", title: `Missed a trading mistake: ${def.label}`, detail: cs.explanation, conceptId: def.concept }] });
  };
  const lines: PriceLine[] = [
    { price: cs.entry, color: "electric", label: "Entry" },
    { price: cs.stop, color: "bear", label: "Stop", dashed: true },
    { price: cs.target, color: "emerald", label: "Target", dashed: true },
  ];
  const markers: TradeMarker[] = [{ index: cs.entryIdx, price: cs.entry, text: cs.side === "long" ? "Bought" : "Sold", color: "electric", position: cs.side === "long" ? "below" : "above" }];
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <CandleChart
        candles={sc.candles}
        annotations={done ? sc.annotations : []}
        overlays={sc.overlays}
        height={500}
        decimals={d}
        priceLines={lines}
        tradeMarkers={markers}
        label={
          <span className="flex items-center gap-2">
            <span className="font-semibold">{sc.instrument.symbol}</span>
            <span className="text-faint">{sc.timeframe}</span>
            <Badge tone="bear">Bad trade</Badge>
            <Badge>Risk {cs.riskPct}%</Badge>
          </span>
        }
      />
      <div className="space-y-4">
        <Card title="Spot the mistake" glow="violet">
          <p className="text-sm leading-relaxed text-muted">{cs.story}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-panel-2/70 p-2.5 text-center text-[11px]">
            <div>
              <div className="text-faint">{cs.side === "long" ? "Long" : "Short"} @</div>
              <div className="font-mono">{cs.entry.toFixed(d)}</div>
            </div>
            <div>
              <div className="text-faint">Stop</div>
              <div className="font-mono">{cs.stop.toFixed(d)}</div>
            </div>
            <div>
              <div className="text-faint">Risk</div>
              <div className={cn("font-mono", cs.riskPct > 2 && "text-bear")}>{cs.riskPct}%</div>
            </div>
          </div>
          <div className="label mb-2 mt-4">What was the main mistake?</div>
          <div className="space-y-2">
            {cs.options.map((o) => {
              const m = MISTAKE_TYPES.find((x) => x.id === o)!;
              const isAns = done && o === cs.mistake;
              const isWrong = done && o === choice && o !== cs.mistake;
              return (
                <button key={o} disabled={done} onClick={() => setChoice(o)} className={cn("flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition", !done && (choice === o ? "border-electric bg-electric/10" : "border-line hover:bg-panel-2"), isAns && "border-emerald bg-emerald/10", isWrong && "border-bear bg-bear/10", done && !isAns && !isWrong && "border-line opacity-60")}>
                  <span className="flex-1">{m.label}</span>
                  {isAns && <CheckCircle2 className="h-4 w-4 text-emerald" />}
                  {isWrong && <XCircle className="h-4 w-4 text-bear" />}
                </button>
              );
            })}
          </div>
          {!done ? (
            <Button variant="primary" className="mt-4 w-full" onClick={submit} disabled={!choice}>
              Submit
            </Button>
          ) : (
            <Button variant="primary" className="mt-4 w-full" onClick={onNext}>
              Next case <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </Card>
        {done && (
          <Card title={def.label}>
            <p className="text-sm leading-relaxed text-muted">{cs.explanation}</p>
            <Link prefetch={false} href={`/academy/${def.concept}`} className="chip mt-3 hover:text-ink">
              Lesson: {CONCEPT_MAP.get(def.concept)?.title}
            </Link>
          </Card>
        )}
      </div>
    </div>
  );
}
