"use client";

import { useId } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const c = (v: string, a = 1) => `rgb(var(--${v}) / ${a})`;

/** Tiny cumulative P&L sparkline (pure SVG, no axes). */
export function Sparkline({ values, width = 112, height = 32, label }: { values: number[]; width?: number; height?: number; label: string }) {
  const id = useId().replace(/:/g, "");
  if (values.length < 2) return <div style={{ width, height }} className="flex items-center justify-center rounded-md border border-dashed border-line text-[10px] text-faint" role="img" aria-label={`${label}: not enough closed trades`}>no curve yet</div>;
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const span = max - min || 1;
  const pad = 2;
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const up = values[values.length - 1] >= 0;
  const col = up ? "var(--bull)" : "var(--bear)";
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={`sp-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={`rgb(${col})`} stopOpacity={0.28} />
          <stop offset="100%" stopColor={`rgb(${col})`} stopOpacity={0} />
        </linearGradient>
      </defs>
      <line x1={pad} x2={width - pad} y1={y(0)} y2={y(0)} stroke="rgb(var(--line))" strokeDasharray="2 3" />
      <polygon points={`${x(0)},${y(0)} ${pts} ${x(values.length - 1)},${y(0)}`} fill={`url(#sp-${id})`} />
      <polyline points={pts} fill="none" stroke={`rgb(${col})`} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={2.25} fill={`rgb(${col})`} />
    </svg>
  );
}

export interface CompareSeries {
  id: string;
  name: string;
  colour: string; // CSS colour
  points: number[]; // cumulative, starting at 0
}

/** Overlaid cumulative curves, x = trade number. All series must share one unit. */
export function CompareLines({ series, height = 280, format }: { series: CompareSeries[]; height?: number; format: (v: number) => string }) {
  const len = Math.max(...series.map((s) => s.points.length), 0);
  const data = Array.from({ length: len }, (_, i) => {
    const row: Record<string, number | null> = { i };
    for (const s of series) row[s.id] = i < s.points.length ? s.points[i] : null;
    return row;
  });
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={c("line", 0.5)} />
        <XAxis dataKey="i" tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => format(v)} />
        <ReferenceLine y={0} stroke={c("faint")} strokeDasharray="4 4" />
        <Tooltip
          contentStyle={{ background: "rgb(var(--panel))", border: "1px solid rgb(var(--line))", borderRadius: 10, fontSize: 12, color: "rgb(var(--ink))" }}
          labelStyle={{ color: "rgb(var(--muted))" }}
          labelFormatter={(l) => (Number(l) === 0 ? "Start" : `After trade #${l}`)}
          formatter={(v: number, key: string) => [format(v), series.find((s) => s.id === key)?.name ?? key]}
        />
        <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} formatter={(key: string) => <span style={{ color: "rgb(var(--muted))" }}>{series.find((s) => s.id === key)?.name ?? key}</span>} />
        {series.map((s) => (
          <Line key={s.id} type="monotone" dataKey={s.id} stroke={s.colour} strokeWidth={2.25} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
