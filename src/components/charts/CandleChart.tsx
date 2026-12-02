"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createChart, CrosshairMode, LineStyle, type IChartApi, type ISeriesApi, type Logical, type UTCTimestamp } from "lightweight-charts";
import { AnimatePresence, motion } from "framer-motion";
import { ZoomIn, ZoomOut, Maximize2, Minimize2, MousePointer2, Square, Minus, TrendingUp, Eraser, Crosshair as CrossIcon, RotateCcw } from "lucide-react";
import type { AnnColor, Annotation, Candle, Overlay, TargetZone } from "@/lib/market/types";
import { cn } from "@/components/ui";

export type Tool = "pan" | "click" | "rect" | "level" | "line";

export type Drawing =
  | { kind: "click"; index: number; price: number }
  | { kind: "rect"; zone: TargetZone }
  | { kind: "level"; price: number }
  | { kind: "line"; a: { i: number; p: number }; b: { i: number; p: number } };

export interface PriceLine {
  price: number;
  color: AnnColor;
  label: string;
  dashed?: boolean;
}

export interface TradeMarker {
  index: number;
  price: number;
  text: string;
  color: AnnColor;
  position: "above" | "below";
}

interface Props {
  candles: Candle[];
  visible?: number; // number of candles to show (hides the future)
  annotations?: Annotation[];
  showAnnotations?: boolean;
  overlays?: Overlay[];
  rsi?: (number | null)[];
  height?: number;
  tools?: Tool[];
  tool?: Tool;
  onToolChange?: (t: Tool) => void;
  drawings?: Drawing[];
  onDraw?: (d: Drawing) => void;
  onClearDrawings?: () => void;
  priceLines?: PriceLine[];
  tradeMarkers?: TradeMarker[];
  highlight?: TargetZone | null; // correct-answer zone to reveal
  decimals?: number;
  label?: React.ReactNode;
  synthetic?: boolean;
  watermark?: string;
  rightOffset?: number;
  onPriceClick?: (price: number) => void;
}

const NO_ANN: Annotation[] = [];
const NO_OVERLAYS: Overlay[] = [];
const NO_DRAWINGS: Drawing[] = [];
const NO_LINES: PriceLine[] = [];
const NO_MARKERS: TradeMarker[] = [];
const NO_TOOLS: Tool[] = [];

const cssColor = (name: AnnColor | "ink" | "line" | "panel" | "faint", alpha = 1) => {
  if (typeof window === "undefined") return "#888";
  const map: Record<string, string> = { muted: "muted", bull: "bull" };
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${map[name] ?? name}`).trim();
  return alpha === 1 ? `rgb(${v.split(" ").join(",")})` : `rgba(${v.split(" ").join(",")},${alpha})`;
};

export function CandleChart({
  candles,
  visible,
  annotations = NO_ANN,
  showAnnotations = true,
  overlays = NO_OVERLAYS,
  rsi,
  height = 420,
  tools = NO_TOOLS,
  tool = "pan",
  onToolChange,
  drawings = NO_DRAWINGS,
  onDraw,
  onClearDrawings,
  priceLines = NO_LINES,
  tradeMarkers = NO_MARKERS,
  highlight,
  decimals = 5,
  label,
  synthetic = true,
  watermark,
  rightOffset = 8,
  onPriceClick,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const series = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const lineRefs = useRef<ISeriesApi<"Line">[]>([]);
  const rsiRef = useRef<ISeriesApi<"Line"> | null>(null);
  const priceLineRefs = useRef<ReturnType<ISeriesApi<"Candlestick">["createPriceLine"]>[]>([]);
  const [tick, setTick] = useState(0);
  const [full, setFull] = useState(false);
  const [theme, setTheme] = useState(0);
  const [draft, setDraft] = useState<{ a: { x: number; y: number }; b: { x: number; y: number } } | null>(null);
  const [hover, setHover] = useState<Candle | null>(null);
  const n = Math.min(candles.length, visible ?? candles.length);
  const shown = useMemo(() => candles.slice(0, n), [candles, n]);
  const prevLen = useRef(0);
  const chartReady = tick > 0;

  // theme observer
  useEffect(() => {
    const mo = new MutationObserver(() => setTheme((t) => t + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  // create chart
  useEffect(() => {
    if (!host.current) return;
    const chart = createChart(host.current, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: cssColor("faint"), fontSize: 11, fontFamily: "var(--font-geist-mono), ui-monospace, monospace" },
      grid: { vertLines: { color: cssColor("line", 0.35) }, horzLines: { color: cssColor("line", 0.35) } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: cssColor("faint", 0.6), labelBackgroundColor: cssColor("panel") }, horzLine: { color: cssColor("faint", 0.6), labelBackgroundColor: cssColor("panel") } },
      rightPriceScale: { borderColor: cssColor("line"), scaleMargins: { top: 0.08, bottom: rsi ? 0.3 : 0.18 } },
      timeScale: { borderColor: cssColor("line"), timeVisible: true, secondsVisible: false, rightOffset },
      // Phones: a vertical swipe over the chart must scroll the PAGE (otherwise the site feels frozen);
      // horizontal drag pans the chart and pinch zooms it.
      handleScroll: { vertTouchDrag: false, horzTouchDrag: true, mouseWheel: true, pressedMouseMove: true },
      handleScale: { pinch: true, mouseWheel: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
      kineticScroll: { touch: true, mouse: false },
    });
    const s = chart.addCandlestickSeries({
      upColor: cssColor("bull"),
      downColor: cssColor("bear"),
      borderUpColor: cssColor("bull"),
      borderDownColor: cssColor("bear"),
      wickUpColor: cssColor("bull"),
      wickDownColor: cssColor("bear"),
      priceFormat: { type: "price", precision: decimals, minMove: Math.pow(10, -decimals) },
    });
    const v = chart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale("vol").applyOptions({ scaleMargins: { top: rsi ? 0.62 : 0.84, bottom: rsi ? 0.3 : 0 }, visible: false });
    chartRef.current = chart;
    series.current = s;
    volRef.current = v;
    if (rsi) {
      const r = chart.addLineSeries({ priceScaleId: "rsi", color: cssColor("violet"), lineWidth: 2, lastValueVisible: true, priceLineVisible: false, priceFormat: { type: "price", precision: 1, minMove: 0.1 } });
      chart.priceScale("rsi").applyOptions({ scaleMargins: { top: 0.75, bottom: 0.02 } });
      r.createPriceLine({ price: 70, color: cssColor("bear", 0.6), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: "70" });
      r.createPriceLine({ price: 30, color: cssColor("bull", 0.6), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: "30" });
      rsiRef.current = r;
    }
    chart.subscribeCrosshairMove((p) => {
      const d = p.seriesData.get(s) as { open: number; high: number; low: number; close: number; time: number } | undefined;
      setHover(d ? (d as unknown as Candle) : null);
    });
    // Event-driven overlay refresh, coalesced to at most one React render per animation frame.
    // (No permanent polling loop: idle charts cost ~0% CPU, which matters a lot on phones.)
    let raf = 0;
    const bump = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setTick((t) => t + 1);
      });
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(bump);
    const ro = new ResizeObserver(bump);
    ro.observe(host.current);
    // price-axis drags / wheel zoom change the vertical scale without a range event
    const el = host.current;
    const onInteract = () => bump();
    el.addEventListener("pointermove", onInteract, { passive: true });
    el.addEventListener("wheel", onInteract, { passive: true });
    el.addEventListener("dblclick", onInteract);
    prevLen.current = 0;
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onInteract);
      el.removeEventListener("wheel", onInteract);
      el.removeEventListener("dblclick", onInteract);
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      series.current = null;
      lineRefs.current = [];
      rsiRef.current = null;
      priceLineRefs.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, !!rsi, decimals, candles[0]?.time]);

  // data
  useEffect(() => {
    const s = series.current;
    const chart = chartRef.current;
    if (!s || !chart) return;
    const data = shown.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close }));
    // incremental update when exactly one candle is appended (smooth replay)
    if (shown.length === prevLen.current + 1 && prevLen.current > 0) s.update(data[data.length - 1]);
    else s.setData(data);
    volRef.current?.setData(shown.map((c) => ({ time: c.time as UTCTimestamp, value: c.volume, color: c.close >= c.open ? cssColor("bull", 0.28) : cssColor("bear", 0.28) })));
    if (prevLen.current === 0 || shown.length < prevLen.current) {
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(-2, shown.length - 90), to: shown.length + rightOffset });
    } else if (shown.length > prevLen.current) {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (r && r.to < shown.length + 2) chart.timeScale().scrollToPosition(rightOffset, false);
    }
    prevLen.current = shown.length;
    // overlays
    lineRefs.current.forEach((l) => chart.removeSeries(l));
    lineRefs.current = overlays.map((o) => {
      const l = chart.addLineSeries({ color: cssColor(o.color), lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
      l.setData(o.values.slice(0, shown.length).map((v, i) => (v === null ? { time: shown[i].time as UTCTimestamp } : { time: shown[i].time as UTCTimestamp, value: v })));
      return l;
    });
    if (rsiRef.current && rsi) rsiRef.current.setData(rsi.slice(0, shown.length).map((v, i) => (v === null ? { time: shown[i].time as UTCTimestamp } : { time: shown[i].time as UTCTimestamp, value: v })));
    setTick((t) => t + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, overlays, rsi, theme]);

  // price lines (entry / stop / target)
  useEffect(() => {
    const s = series.current;
    if (!s) return;
    priceLineRefs.current.forEach((p) => s.removePriceLine(p));
    priceLineRefs.current = priceLines.map((p) => s.createPriceLine({ price: p.price, color: cssColor(p.color), lineWidth: 2, lineStyle: p.dashed ? LineStyle.Dashed : LineStyle.Solid, axisLabelVisible: true, title: p.label }));
  }, [priceLines, theme, chartReady]);

  // fullscreen
  useEffect(() => {
    const h = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);
  const toggleFull = async () => {
    try {
      if (!document.fullscreenElement) await wrap.current?.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      setFull((f) => !f);
    }
  };

  /** Zoom around the latest candles: factor < 1 zooms in (fewer candles), > 1 zooms out. */
  const zoom = (factor: number) => {
    const ts = chartRef.current?.timeScale();
    const r = ts?.getVisibleLogicalRange();
    if (!ts || !r) return;
    const width = Math.min(Math.max((r.to - r.from) * factor, 12), Math.max(40, n + 40));
    const right = Math.min(r.to, n + rightOffset);
    ts.setVisibleLogicalRange({ from: right - width, to: right });
  };

  /* ---------- coordinate helpers ---------- */
  const X = (i: number) => chartRef.current?.timeScale().logicalToCoordinate(i as Logical) ?? null;
  const Y = (p: number) => series.current?.priceToCoordinate(p) ?? null;
  const toIdx = (x: number) => {
    const l = chartRef.current?.timeScale().coordinateToLogical(x);
    return l === null || l === undefined ? null : Math.round(l);
  };
  const toPrice = (y: number) => series.current?.coordinateToPrice(y) ?? null;
  const bar = () => {
    const a = X(0);
    const b = X(1);
    return a !== null && b !== null ? Math.max(2, b - a) : 6;
  };

  const local = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const interactive = tool !== "pan" && !!onDraw;
  const tapTool = tool === "click" || tool === "level";
  // tap tools fire on pointer-UP and only for a genuine tap, so a swipe that starts on the chart scrolls the page instead
  const tapStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    const p = local(e);
    if (tapTool) {
      tapStart.current = { ...p, t: Date.now() };
      return;
    }
    (e.currentTarget as SVGElement).setPointerCapture(e.pointerId);
    setDraft({ a: p, b: p });
  };
  const onTapUp = (e: React.PointerEvent) => {
    const st = tapStart.current;
    tapStart.current = null;
    if (!st) return;
    const p = local(e);
    if (Math.hypot(p.x - st.x, p.y - st.y) > 10 || Date.now() - st.t > 700) return; // it was a scroll/drag, not a tap
    if (tool === "click") {
      const i = toIdx(p.x);
      const pr = toPrice(p.y);
      if (i !== null && pr !== null && i >= 0 && i < n) onDraw?.({ kind: "click", index: i, price: pr });
    } else if (tool === "level") {
      const pr = toPrice(p.y);
      if (pr !== null) {
        onDraw?.({ kind: "level", price: pr });
        onPriceClick?.(pr);
      }
    }
  };
  const onMove = (e: React.PointerEvent) => draft && setDraft({ ...draft, b: local(e) });
  const onUp = (e: React.PointerEvent) => {
    if (tapTool) return onTapUp(e);
    if (!draft) return;
    const { a, b } = draft;
    setDraft(null);
    const i1 = toIdx(a.x);
    const i2 = toIdx(b.x);
    const p1 = toPrice(a.y);
    const p2 = toPrice(b.y);
    if (i1 === null || i2 === null || p1 === null || p2 === null) return;
    if (Math.abs(a.x - b.x) < 4 && Math.abs(a.y - b.y) < 4) return;
    if (tool === "rect") onDraw?.({ kind: "rect", zone: { from: Math.min(i1, i2), to: Math.max(i1, i2), top: Math.max(p1, p2), bottom: Math.min(p1, p2) } });
    if (tool === "line") onDraw?.({ kind: "line", a: { i: i1, p: p1 }, b: { i: i2, p: p2 } });
  };

  void tick; // re-render trigger for overlay geometry
  const bw = bar();
  const W = host.current?.clientWidth ?? 800;
  const visibleAnn = showAnnotations ? annotations : [];

  const toolDefs: { id: Tool; icon: typeof MousePointer2; label: string }[] = [
    { id: "pan", icon: MousePointer2, label: "Pan / zoom" },
    { id: "click", icon: CrossIcon, label: "Select candle" },
    { id: "rect", icon: Square, label: "Rectangle zone" },
    { id: "level", icon: Minus, label: "Horizontal level" },
    { id: "line", icon: TrendingUp, label: "Trendline" },
  ];
  const last = shown[shown.length - 1];
  const info = hover ?? last;

  return (
    <div ref={wrap} className={cn("relative flex flex-col overflow-hidden rounded-xl border border-line bg-panel", full && "fixed inset-0 z-[90] rounded-none")}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-3 text-xs">
          {label}
          {info && (
            <span className="hidden gap-2 font-mono text-[11px] text-muted md:flex">
              <span>O {info.open.toFixed(decimals)}</span>
              <span>H {info.high.toFixed(decimals)}</span>
              <span>L {info.low.toFixed(decimals)}</span>
              <span className={info.close >= info.open ? "text-bull" : "text-bear"}>C {info.close.toFixed(decimals)}</span>
            </span>
          )}
        </div>
        {tools.length > 0 && (
          <div className="flex items-center gap-0.5 rounded-lg border border-line bg-panel-2 p-0.5">
            {toolDefs
              .filter((t) => t.id === "pan" || tools.includes(t.id))
              .map((t) => (
                <button key={t.id} onClick={() => onToolChange?.(t.id)} title={t.label} aria-label={t.label} aria-pressed={tool === t.id} className={cn("rounded-md p-1.5 transition", tool === t.id ? "bg-electric text-white" : "text-muted hover:text-ink")}>
                  <t.icon className="h-3.5 w-3.5" />
                </button>
              ))}
            {onClearDrawings && (
              <button onClick={onClearDrawings} title="Clear drawings" aria-label="Clear drawings" className="rounded-md p-1.5 text-muted hover:text-bear">
                <Eraser className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
        <button onClick={() => zoom(0.6)} className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-ink" title="Zoom in" aria-label="Zoom in">
          <ZoomIn className="h-4 w-4" />
        </button>
        <button onClick={() => zoom(1 / 0.6)} className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-ink" title="Zoom out" aria-label="Zoom out">
          <ZoomOut className="h-4 w-4" />
        </button>
        <button onClick={() => chartRef.current?.timeScale().setVisibleLogicalRange({ from: Math.max(-2, n - 90), to: n + rightOffset })} className="rounded-md p-1.5 text-muted hover:bg-panel-2 hover:text-ink" title="Reset view" aria-label="Reset view">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button onClick={toggleFull} className="rounded-md p-1.5 text-muted hover:bg-panel-2 hover:text-ink" title="Full screen" aria-label="Toggle full screen">
          {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
      <div className={cn("relative", full && "flex-1")} style={{ height: full ? undefined : height, minHeight: full ? "calc(100vh - 44px)" : undefined }}>
        <div ref={host} className="absolute inset-0" />
        {(watermark || synthetic) && (
          <div className="pointer-events-none absolute left-3 top-2 z-[1] select-none text-[10px] font-semibold uppercase tracking-[0.14em] text-faint/80">
            {watermark ?? "Simulated educational data"}
          </div>
        )}
        <svg
          className={cn("absolute inset-0 z-[2] h-full w-full", interactive ? "cursor-crosshair" : "pointer-events-none")}
          style={{ width: "calc(100% - 64px)", touchAction: interactive && !tapTool ? "none" : "pan-y pinch-zoom" }}
          onPointerCancel={() => {
            tapStart.current = null;
            setDraft(null);
          }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        >
          <AnimatePresence>
            {visibleAnn.map((a, k) => (
              <motion.g key={`${a.type}-${k}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: k * 0.08, duration: 0.35 }}>
                {renderAnn(a)}
              </motion.g>
            ))}
          </AnimatePresence>
          {highlight && renderZone(highlight, "emerald", "Correct answer", true)}
          {drawings.map((d, k) => (
            <g key={`d${k}`}>{renderDrawing(d)}</g>
          ))}
          {tradeMarkers.map((m, k) => {
            const x = X(m.index);
            const y = Y(m.price);
            if (x === null || y === null) return null;
            const above = m.position === "above";
            return (
              <g key={`m${k}`}>
                <path d={above ? `M${x - 5},${y - 14} L${x + 5},${y - 14} L${x},${y - 6} Z` : `M${x - 5},${y + 14} L${x + 5},${y + 14} L${x},${y + 6} Z`} fill={cssColor(m.color)} />
                <text x={x} y={above ? y - 18 : y + 26} textAnchor="middle" fontSize={10} fontWeight={600} fill={cssColor(m.color)}>
                  {m.text}
                </text>
              </g>
            );
          })}
          {draft && (tool === "rect" ? <rect x={Math.min(draft.a.x, draft.b.x)} y={Math.min(draft.a.y, draft.b.y)} width={Math.abs(draft.b.x - draft.a.x)} height={Math.abs(draft.b.y - draft.a.y)} fill={cssColor("electric", 0.15)} stroke={cssColor("electric")} strokeDasharray="4 3" /> : <line x1={draft.a.x} y1={draft.a.y} x2={draft.b.x} y2={draft.b.y} stroke={cssColor("electric")} strokeWidth={2} />)}
        </svg>
      </div>
    </div>
  );

  /* ---------- renderers ---------- */
  function renderZone(z: TargetZone, color: AnnColor, text?: string, pulse?: boolean) {
    const x1 = X(z.from);
    const x2 = X(z.to);
    const y1 = Y(z.top);
    const y2 = Y(z.bottom);
    if (x1 === null || x2 === null || y1 === null || y2 === null) return null;
    const left = x1 - bw / 2;
    const w = Math.max(bw, x2 - x1 + bw);
    return (
      <g>
        <rect x={left} y={Math.min(y1, y2)} width={w} height={Math.max(2, Math.abs(y2 - y1))} rx={3} fill={cssColor(color, pulse ? 0.22 : 0.13)} stroke={cssColor(color, 0.85)} strokeWidth={pulse ? 2 : 1} strokeDasharray={pulse ? "6 3" : undefined}>
          {pulse && <animate attributeName="stroke-opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />}
        </rect>
        {text && (
          <text x={left + 6} y={pulse ? Math.max(y1, y2) - 6 : Math.min(y1, y2) + 13} fontSize={10.5} fontWeight={600} fill={cssColor(color)}>
            {text}
          </text>
        )}
      </g>
    );
  }

  function renderAnn(a: Annotation) {
    switch (a.type) {
      case "zone":
        return renderZone({ from: a.from, to: a.to, top: a.top, bottom: a.bottom }, a.color, a.label);
      case "level": {
        const x1 = X(a.from);
        const x2 = X(a.to);
        const y = Y(a.price);
        if (x1 === null || x2 === null || y === null) return null;
        return (
          <g>
            <line x1={x1} x2={Math.min(W, x2 + bw)} y1={y} y2={y} stroke={cssColor(a.color)} strokeWidth={1.5} strokeDasharray={a.dashed ? "5 4" : undefined} />
            {a.label && (
              <text x={Math.min(W - 70, x2 + bw) - 4} y={y - 5} textAnchor="end" fontSize={10.5} fontWeight={600} fill={cssColor(a.color)}>
                {a.label}
              </text>
            )}
          </g>
        );
      }
      case "marker": {
        const x = X(a.index);
        const y = Y(a.price);
        if (x === null || y === null) return null;
        const above = a.position === "above";
        const ty = above ? y - 12 : y + 20;
        return (
          <g>
            <circle cx={x} cy={above ? y - 4 : y + 4} r={2.5} fill={cssColor(a.color)} />
            <text x={x} y={ty} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={cssColor(a.color)} paintOrder="stroke" stroke={cssColor("panel")} strokeWidth={3}>
              {a.text}
            </text>
          </g>
        );
      }
      case "segment": {
        const x1 = X(a.a.i);
        const x2 = X(a.b.i);
        const y1 = Y(a.a.p);
        const y2 = Y(a.b.p);
        if (x1 === null || x2 === null || y1 === null || y2 === null) return null;
        return (
          <g>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cssColor(a.color)} strokeWidth={1.6} strokeDasharray={a.dashed ? "5 4" : undefined} />
            {a.label && (
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={cssColor(a.color)} paintOrder="stroke" stroke={cssColor("panel")} strokeWidth={3}>
                {a.label}
              </text>
            )}
          </g>
        );
      }
    }
  }

  function renderDrawing(d: Drawing) {
    const c = cssColor("electric");
    if (d.kind === "click") {
      const x = X(d.index);
      if (x === null) return null;
      return <rect x={x - bw / 2 - 2} y={0} width={bw + 4} height="100%" fill={cssColor("electric", 0.12)} stroke={c} strokeDasharray="3 3" />;
    }
    if (d.kind === "rect") return renderZone(d.zone, "electric", "Your zone");
    if (d.kind === "level") {
      const y = Y(d.price);
      if (y === null) return null;
      return (
        <g>
          <line x1={0} x2={W} y1={y} y2={y} stroke={c} strokeWidth={2} strokeDasharray="6 4" />
          <text x={8} y={y - 5} fontSize={10.5} fontWeight={600} fill={c}>
            Your level {d.price.toFixed(decimals)}
          </text>
        </g>
      );
    }
    const x1 = X(d.a.i);
    const x2 = X(d.b.i);
    const y1 = Y(d.a.p);
    const y2 = Y(d.b.p);
    if (x1 === null || x2 === null || y1 === null || y2 === null) return null;
    return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={2} />;
  }
}
