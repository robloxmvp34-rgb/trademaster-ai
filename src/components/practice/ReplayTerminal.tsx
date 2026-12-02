"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, X, Pause, Play, StepForward, FastForward } from "lucide-react";
import type { Candle, Instrument } from "@/lib/market/types";
import { CandleChart, type Drawing, type PriceLine, type TradeMarker } from "@/components/charts/CandleChart";
import { Badge, Button, Card, cn, Field } from "@/components/ui";
import type { BacktestTrade } from "@/store/types";
import { uid } from "@/store";

interface Open {
  id: string;
  direction: "long" | "short";
  index: number;
  entry: number;
  stop: number;
  target: number;
  note: string;
}

export interface ReplayProps {
  candles: Candle[];
  startIndex: number;
  endIndex?: number; // exclusive bound for this segment (e.g. in-sample end)
  instrument: Instrument;
  label: React.ReactNode;
  synthetic: boolean;
  watermark?: string;
  includeCosts: boolean;
  trades: BacktestTrade[];
  onTrade: (t: BacktestTrade) => void;
  onPositionChange?: (pos: number) => void;
  initialPos?: number;
  riskPct: number;
  accountSize: number;
}

/** Bar-by-bar replay with simulated orders. Future candles are never rendered before they are reached. */
export function ReplayTerminal(p: ReplayProps) {
  const end = p.endIndex ?? p.candles.length;
  const [pos, setPos] = useState(Math.max(p.startIndex, p.initialPos ?? p.startIndex)); // number of visible candles
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [open, setOpen] = useState<Open | null>(null);
  const [stopIn, setStopIn] = useState("");
  const [targetIn, setTargetIn] = useState("");
  const [note, setNote] = useState("");
  const [pick, setPick] = useState<"stop" | "target">("stop");
  const d = p.instrument.decimals;
  const spread = p.includeCosts ? p.instrument.spreadPips * p.instrument.pip : 0;
  const last = p.candles[pos - 1];
  const done = pos >= end;
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    setPos(Math.max(p.startIndex, p.initialPos ?? p.startIndex));
    setOpen(null);
    setPlaying(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.candles, p.startIndex]);
  useEffect(() => {
    p.onPositionChange?.(pos);
  }, [pos]); // eslint-disable-line react-hooks/exhaustive-deps

  // advance one candle and resolve any open position against it (conservative: stop first)
  const posRef = useRef(pos);
  posRef.current = pos;
  const advance = () => {
    const cur = posRef.current;
    if (cur >= end) {
      setPlaying(false);
      return;
    }
    const c = p.candles[cur];
    const o = openRef.current;
    if (o) {
      const long = o.direction === "long";
      const stopHit = long ? c.low - spread / 2 <= o.stop : c.high + spread / 2 >= o.stop;
      const tgtHit = long ? c.high - spread / 2 >= o.target : c.low + spread / 2 <= o.target;
      if (stopHit || tgtHit) {
        const gap = stopHit && (long ? c.open < o.stop : c.open > o.stop);
        const exit = stopHit ? (gap ? c.open : o.stop) : o.target;
        openRef.current = null;
        close(o, exit, cur, stopHit ? "stopped" : "target", c.time);
      }
    }
    posRef.current = cur + 1;
    setPos(cur + 1);
  };
  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(advance, 450 / speed);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, end]);

  function close(o: Open, exit: number, index: number, outcome: BacktestTrade["outcome"], time: number) {
    const long = o.direction === "long";
    const risk = Math.abs(o.entry - o.stop);
    const pnlPts = (long ? exit - o.entry : o.entry - exit) - (p.includeCosts ? spread : 0);
    const r = risk > 0 ? pnlPts / risk : 0;
    const money = (r * p.accountSize * p.riskPct) / 100;
    p.onTrade({ id: o.id, index: o.index, time, direction: o.direction, entry: o.entry, stop: o.stop, target: o.target, exit, r: Math.round(r * 100) / 100, pnl: Math.round(money * 100) / 100, outcome, note: o.note });
    setOpen(null);
  }

  const place = (direction: "long" | "short") => {
    if (!last || done) return;
    const entry = last.close + (direction === "long" ? spread / 2 : -spread / 2);
    const st = Number(stopIn);
    const tg = Number(targetIn);
    const ok = direction === "long" ? st < entry && tg > entry : st > entry && tg < entry;
    if (!ok) return;
    setOpen({ id: uid(), direction, index: pos - 1, entry, stop: st, target: tg, note });
    setNote("");
  };

  const onDraw = (dr: Drawing) => {
    if (dr.kind !== "level") return;
    if (pick === "stop") {
      setStopIn(dr.price.toFixed(d));
      setPick("target");
    } else {
      setTargetIn(dr.price.toFixed(d));
      setPick("stop");
    }
  };

  const lines: PriceLine[] = useMemo(() => {
    if (open)
      return [
        { price: open.entry, color: "electric", label: open.direction === "long" ? "Long" : "Short" },
        { price: open.stop, color: "bear", label: "Stop", dashed: true },
        { price: open.target, color: "emerald", label: "Target", dashed: true },
      ];
    const out: PriceLine[] = [];
    if (Number(stopIn) > 0) out.push({ price: Number(stopIn), color: "bear", label: "Planned stop", dashed: true });
    if (Number(targetIn) > 0) out.push({ price: Number(targetIn), color: "emerald", label: "Planned target", dashed: true });
    return out;
  }, [open, stopIn, targetIn]);

  const markers: TradeMarker[] = useMemo(
    () =>
      p.trades
        .filter((t) => t.index < pos)
        .slice(-30)
        .flatMap((t) => [
          { index: t.index, price: t.entry, text: t.direction === "long" ? "B" : "S", color: "electric" as const, position: t.direction === "long" ? ("below" as const) : ("above" as const) },
        ])
        .concat(open ? [{ index: open.index, price: open.entry, text: open.direction === "long" ? "B" : "S", color: "electric", position: open.direction === "long" ? "below" : "above" }] : []),
    [p.trades, pos, open],
  );

  const unreal = open && last ? ((open.direction === "long" ? last.close - open.entry : open.entry - last.close) / Math.abs(open.entry - open.stop)) : 0;
  const entryPrev = last ? last.close : 0;
  const longOk = Number(stopIn) < entryPrev && Number(targetIn) > entryPrev && Number(stopIn) > 0;
  const shortOk = Number(stopIn) > entryPrev && Number(targetIn) < entryPrev && Number(targetIn) > 0;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <CandleChart candles={p.candles} visible={pos} height={520} decimals={d} priceLines={lines} tradeMarkers={markers} tools={["level"]} tool="level" onDraw={onDraw} synthetic={p.synthetic} watermark={p.watermark} label={p.label} />
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2">
          {playing ? (
            <Button size="sm" variant="secondary" onClick={() => setPlaying(false)}>
              <Pause className="h-3.5 w-3.5" /> Pause
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => setPlaying(true)} disabled={done}>
              <Play className="h-3.5 w-3.5" /> Play
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={advance} disabled={done || playing}>
            <StepForward className="h-3.5 w-3.5" /> Next candle
          </Button>
          <Button size="sm" variant="ghost" onClick={() => [...Array(10)].forEach(() => advance())} disabled={done || playing}>
            <FastForward className="h-3.5 w-3.5" /> +10
          </Button>
          <div className="flex items-center gap-1 text-xs text-muted">
            {[1, 2, 4, 8].map((s) => (
              <button key={s} onClick={() => setSpeed(s)} className={cn("rounded px-1.5 py-0.5", speed === s ? "bg-electric text-white" : "hover:text-ink")}>
                {s}×
              </button>
            ))}
          </div>
          <span className="ml-auto text-xs tabular-nums text-faint">
            Candle {pos - p.startIndex}/{end - p.startIndex}
            {done && " · segment complete"}
          </span>
        </div>
      </div>
      <div className="space-y-3">
        <Card title="Order ticket" subtitle={p.includeCosts ? `Market orders at the close ± half spread (${p.instrument.spreadPips} ${p.instrument.pipLabel})` : "Costs excluded (less realistic)"}>
          {open ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge tone={open.direction === "long" ? "emerald" : "bear"}>{open.direction === "long" ? "Long open" : "Short open"}</Badge>
                <span className={cn("font-mono text-sm tabular-nums", unreal >= 0 ? "text-emerald" : "text-bear")}>
                  {unreal >= 0 ? "+" : ""}
                  {unreal.toFixed(2)}R
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div>
                  <div className="text-faint">Entry</div>
                  <div className="font-mono">{open.entry.toFixed(d)}</div>
                </div>
                <div>
                  <div className="text-faint">Stop</div>
                  <div className="font-mono text-bear">{open.stop.toFixed(d)}</div>
                </div>
                <div>
                  <div className="text-faint">Target</div>
                  <div className="font-mono text-emerald">{open.target.toFixed(d)}</div>
                </div>
              </div>
              <Button size="sm" variant="outline" className="w-full" onClick={() => last && close(open, last.close + (open.direction === "long" ? -spread / 2 : spread / 2), pos - 1, "manual", last.time)}>
                <X className="h-3.5 w-3.5" /> Close at market
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted">Click the chart to set the stop, then the target, or type them. Entry is at the current close.</p>
              <div className="grid grid-cols-2 gap-2">
                <Field label={<button onClick={() => setPick("stop")} className={cn(pick === "stop" && "text-electric")}>Stop {pick === "stop" && "•"}</button>}>
                  <input className="input font-mono text-xs" inputMode="decimal" value={stopIn} onFocus={() => setPick("stop")} onChange={(e) => setStopIn(e.target.value)} aria-label="Stop" />
                </Field>
                <Field label={<button onClick={() => setPick("target")} className={cn(pick === "target" && "text-electric")}>Target {pick === "target" && "•"}</button>}>
                  <input className="input font-mono text-xs" inputMode="decimal" value={targetIn} onFocus={() => setPick("target")} onChange={(e) => setTargetIn(e.target.value)} aria-label="Target" />
                </Field>
              </div>
              <input className="input text-xs" placeholder="Reason / setup note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" className="bg-bull/90 text-black hover:bg-bull" onClick={() => place("long")} disabled={!longOk || done}>
                  <ArrowUpRight className="h-3.5 w-3.5" /> Buy
                </Button>
                <Button size="sm" variant="danger" onClick={() => place("short")} disabled={!shortOk || done}>
                  <ArrowDownRight className="h-3.5 w-3.5" /> Sell
                </Button>
              </div>
              {last && (
                <p className="text-[11px] text-faint">
                  Last close <span className="font-mono">{last.close.toFixed(d)}</span>. Each trade risks {p.riskPct}% of the paper account.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
