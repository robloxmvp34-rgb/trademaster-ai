"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, StepForward } from "lucide-react";
import { Button, cn } from "@/components/ui";
import type { Drawing } from "@/components/charts/CandleChart";
import type { Target } from "@/lib/market/types";

/** Candle-by-candle playback from `start` to `end` (inclusive count). */
export function usePlayback(start: number, end: number) {
  const [pos, setPos] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    setPos(start);
    setPlaying(false);
  }, [start, end]);
  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setPos((p) => {
        if (p >= end) {
          setPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, 520 / speed);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, speed, end]);
  const play = useCallback(() => {
    setPos((p) => (p >= end ? start : p));
    setPlaying(true);
  }, [end, start]);
  return {
    pos,
    playing,
    speed,
    setSpeed,
    play,
    pause: () => setPlaying(false),
    step: () => setPos((p) => Math.min(end, p + 1)),
    toEnd: () => (setPlaying(false), setPos(end)),
    replay: () => (setPos(start), setPlaying(true)),
    done: pos >= end,
  };
}

export function PlaybackBar({ pb, total, label }: { pb: ReturnType<typeof usePlayback>; total: number; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel-2/60 px-3 py-2">
      {pb.playing ? (
        <Button size="sm" variant="secondary" onClick={pb.pause} aria-label="Pause">
          <Pause className="h-3.5 w-3.5" /> Pause
        </Button>
      ) : (
        <Button size="sm" variant="primary" onClick={pb.play} aria-label="Play">
          <Play className="h-3.5 w-3.5" /> Play
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={pb.step} disabled={pb.done} aria-label="Next candle">
        <StepForward className="h-3.5 w-3.5" /> Next candle
      </Button>
      <Button size="sm" variant="ghost" onClick={pb.toEnd} disabled={pb.done} aria-label="Skip to end">
        <SkipForward className="h-3.5 w-3.5" />
      </Button>
      <Button size="sm" variant="ghost" onClick={pb.replay} aria-label="Replay">
        <RotateCcw className="h-3.5 w-3.5" /> Replay
      </Button>
      <div className="ml-auto flex items-center gap-1 text-xs text-muted">
        {label && <span className="mr-2 tabular-nums">{label}</span>}
        Speed
        {[0.5, 1, 2, 4].map((s) => (
          <button key={s} onClick={() => pb.setSpeed(s)} className={cn("rounded px-1.5 py-0.5 tabular-nums", pb.speed === s ? "bg-electric text-white" : "hover:text-ink")}>
            {s}×
          </button>
        ))}
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full bg-electric transition-all" style={{ width: `${Math.min(100, (pb.pos / Math.max(1, total)) * 100)}%` }} />
      </div>
    </div>
  );
}

/** Grade a user's drawing against a target zone. */
export function gradeTarget(t: Target, drawings: Drawing[]): { correct: boolean; reason: string } {
  const z = t.zone;
  if (t.answerMode === "candle") {
    const c = [...drawings].reverse().find((d) => d.kind === "click");
    if (!c || c.kind !== "click") return { correct: false, reason: "Select a candle with the candle tool first." };
    const ok = c.index >= z.from && c.index <= z.to;
    return { correct: ok, reason: ok ? "You selected the right candle." : `You selected candle #${c.index + 1}; the answer is ${z.from === z.to ? `#${z.from + 1}` : `#${z.from + 1}–#${z.to + 1}`}.` };
  }
  if (t.answerMode === "level") {
    const l = [...drawings].reverse().find((d) => d.kind === "level");
    if (!l || l.kind !== "level") return { correct: false, reason: "Place a horizontal level first." };
    const ok = l.price >= z.bottom && l.price <= z.top;
    return { correct: ok, reason: ok ? "Your level sits inside the accepted zone." : "Your level is outside the accepted zone." };
  }
  const r = [...drawings].reverse().find((d) => d.kind === "rect");
  if (!r || r.kind !== "rect") return { correct: false, reason: "Draw a rectangle first." };
  const u = r.zone;
  const timeOverlap = u.from <= z.to + 2 && u.to >= z.from - 1;
  const inter = Math.max(0, Math.min(u.top, z.top) - Math.max(u.bottom, z.bottom));
  const covA = inter / Math.max(1e-12, z.top - z.bottom);
  const covU = inter / Math.max(1e-12, u.top - u.bottom);
  const ok = timeOverlap && covA >= 0.5 && covU >= 0.4;
  return {
    correct: ok,
    reason: ok
      ? `Good match: your zone covers ${Math.round(covA * 100)}% of the answer and is ${Math.round(covU * 100)}% on target.`
      : !timeOverlap
        ? "Your rectangle is in the wrong part of the chart (time)."
        : covA < 0.5
          ? `Your zone covers only ${Math.round(covA * 100)}% of the correct price range.`
          : `Your zone is too large: only ${Math.round(covU * 100)}% of it is the correct area.`,
  };
}

export function fmtP(p: number, d: number) {
  return p.toFixed(d);
}
