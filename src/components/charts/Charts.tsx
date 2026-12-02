"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";

const c = (v: string, a = 1) => `rgb(var(--${v}) / ${a})`;

const tooltipStyle = {
  contentStyle: { background: "rgb(var(--panel))", border: "1px solid rgb(var(--line))", borderRadius: 10, fontSize: 12, color: "rgb(var(--ink))" },
  itemStyle: { color: "rgb(var(--ink))" },
  labelStyle: { color: "rgb(var(--muted))" },
};

export function SkillRadar({ data, height = 280 }: { data: { skill: string; value: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={c("line")} />
        <PolarAngleAxis dataKey="skill" tick={{ fill: c("muted"), fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar dataKey="value" stroke={c("emerald")} fill={c("emerald")} fillOpacity={0.22} strokeWidth={2} isAnimationActive />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v}/100`, "Mastery"]} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function ActivityBars({ data, height = 180, dataKey = "xp", color = "electric", label = "XP" }: { data: Record<string, number | string>[]; height?: number; dataKey?: string; color?: string; label?: string }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={c("line", 0.5)} />
        <XAxis dataKey="label" tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={14} />
        <YAxis tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip {...tooltipStyle} cursor={{ fill: c("line", 0.3) }} formatter={(v: number) => [v, label]} />
        <Bar dataKey={dataKey} radius={[4, 4, 0, 0]} fill={c(color)} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EquityCurve({ data, height = 240, baseline, currency = "" }: { data: { i: number; equity: number; label?: string }[]; height?: number; baseline?: number; currency?: string }) {
  const up = data.length > 1 && data[data.length - 1].equity >= data[0].equity;
  const col = up ? "emerald" : "bear";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`eq-${col}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c(col)} stopOpacity={0.35} />
            <stop offset="100%" stopColor={c(col)} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={c("line", 0.5)} />
        <XAxis dataKey="i" tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} width={60} domain={["auto", "auto"]} />
        {baseline !== undefined && <ReferenceLine y={baseline} stroke={c("faint")} strokeDasharray="4 4" />}
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`${currency}${v.toFixed(2)}`, "Equity"]} labelFormatter={(l) => `Trade #${l}`} />
        <Area type="monotone" dataKey="equity" stroke={c(col)} strokeWidth={2} fill={`url(#eq-${col})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarList({ data, valueKey, height = 220, format = (v: number) => v.toFixed(2) }: { data: { key: string; [k: string]: number | string | null }[]; valueKey: string; height?: number; format?: (v: number) => string }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid horizontal={false} stroke={c("line", 0.5)} />
        <XAxis type="number" tick={{ fill: c("faint"), fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="key" tick={{ fill: c("muted"), fontSize: 11 }} tickLine={false} axisLine={false} width={110} />
        <ReferenceLine x={0} stroke={c("faint")} />
        <Tooltip {...tooltipStyle} cursor={{ fill: c("line", 0.3) }} formatter={(v: number) => [format(v), valueKey]} />
        <Bar dataKey={valueKey} radius={[0, 4, 4, 0]} maxBarSize={18}>
          {data.map((d, i) => (
            <Cell key={i} fill={Number(d[valueKey]) >= 0 ? c("emerald") : c("bear")} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
