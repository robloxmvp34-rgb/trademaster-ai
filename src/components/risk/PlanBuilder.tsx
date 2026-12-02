"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Ban, Check, ClipboardList, Plus, RotateCcw, Save, X } from "lucide-react";
import { useStore } from "@/store";
import type { TradingPlan } from "@/store/types";
import { Badge, Button, Card, cn, Notice } from "@/components/ui";
import { STRATEGIES } from "@/lib/content";
import { money, NumInput } from "./shared";

const SESSIONS = ["Asian", "London", "New York", "London/NY overlap"];

function ListEditor({ label, items, onChange, placeholder, icon }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder: string; icon: React.ReactNode }) {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim();
    if (!t || items.includes(t)) return;
    onChange([...items, t]);
    setText("");
  };
  return (
    <div>
      <div className="mb-1.5 text-xs font-medium text-muted">{label}</div>
      {items.length > 0 ? (
        <ul className="mb-2 space-y-1">
          {items.map((r, i) => (
            <li key={r} className="group flex items-start gap-2 rounded-lg border border-line bg-panel-2/50 px-2.5 py-1.5 text-sm">
              <span className="mt-0.5 shrink-0">{icon}</span>
              <span className="min-w-0 flex-1 break-words">{r}</span>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="shrink-0 rounded p-0.5 text-faint hover:bg-panel hover:text-bear" aria-label={`Remove “${r}”`}>
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-xs text-faint">None yet.</p>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input className="input min-w-0 flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={`New item for ${label}`} maxLength={200} />
        <Button type="submit" size="icon" variant="secondary" aria-label={`Add to ${label}`} disabled={!text.trim()}>
          <Plus className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

export function PlanBuilder({ cur }: { cur: string }) {
  const plan = useStore((s) => s.plan);
  const setPlan = useStore((s) => s.setPlan);
  const [d, setD] = useState<TradingPlan>(plan);
  const [saved, setSaved] = useState(false);
  useEffect(() => setD(plan), [plan]);

  const upd = (p: Partial<TradingPlan>) => {
    setD((x) => ({ ...x, ...p }));
    setSaved(false);
  };
  const nums: (keyof TradingPlan)[] = ["accountSize", "riskPerTradePct", "maxDailyLossPct", "maxWeeklyLossPct", "maxTradesPerDay", "minRR"];
  const invalid = nums.some((k) => !Number.isFinite(d[k] as number) || (d[k] as number) < 0) || d.riskPerTradePct > 100 || d.maxDailyLossPct > 100 || d.maxWeeklyLossPct > 100;
  const dirty = JSON.stringify({ ...d, updatedAt: "" }) !== JSON.stringify({ ...plan, updatedAt: "" });

  const warnings: { tone: "bear" | "amber"; text: string }[] = [];
  if (d.riskPerTradePct > 2) warnings.push({ tone: "bear", text: `Risk per trade of ${d.riskPerTradePct}% is above 2%. A normal losing streak can cause a deep drawdown; most professional guidance is 0.25–1% while learning.` });
  if (d.maxDailyLossPct > 5) warnings.push({ tone: "bear", text: `A daily loss limit of ${d.maxDailyLossPct}% is above 5%. A daily limit exists to stop one bad day from becoming a disaster; keep it tight.` });
  if (d.maxWeeklyLossPct < d.maxDailyLossPct) warnings.push({ tone: "amber", text: "Your weekly loss limit is smaller than your daily limit; one bad day would breach the week." });
  if (d.riskPerTradePct > 0 && d.maxDailyLossPct > 0 && d.maxDailyLossPct < d.riskPerTradePct) warnings.push({ tone: "amber", text: "Your daily loss limit is smaller than a single trade's risk." });
  if (d.riskPerTradePct > 0 && d.maxTradesPerDay * d.riskPerTradePct > d.maxDailyLossPct * 2) warnings.push({ tone: "amber", text: `Taking all ${d.maxTradesPerDay} trades at full risk could lose ${(d.maxTradesPerDay * d.riskPerTradePct).toFixed(1)}%, well beyond your daily limit. The daily limit must stop you first.` });
  if (d.minRR > 0 && d.minRR < 1) warnings.push({ tone: "amber", text: "A minimum R:R below 1 needs a win rate above 50% just to break even." });
  if (d.focusStrategies.length > 2) warnings.push({ tone: "amber", text: `You have chosen ${d.focusStrategies.length} focus strategies. Mastery comes from depth: pick one or two and collect a meaningful sample on each.` });

  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-emerald" /> Trading plan builder
        </span>
      }
      subtitle={`Your written rules. Used across the app to check journal trades and practice decisions. Last saved ${new Date(plan.updatedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`}
      glow="emerald"
      action={dirty ? <Badge tone="amber">Unsaved changes</Badge> : saved ? <Badge tone="emerald">Saved</Badge> : null}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <NumInput label="Account size" value={d.accountSize} onChange={(v) => upd({ accountSize: v })} prefix={cur} min={0} className="col-span-2 sm:col-span-1" />
            <NumInput label="Risk per trade" value={d.riskPerTradePct} onChange={(v) => upd({ riskPerTradePct: v })} suffix="%" min={0} max={100} step={0.05} hint={Number.isFinite(d.riskPerTradePct * d.accountSize) ? `= ${money((d.accountSize * d.riskPerTradePct) / 100, cur)}` : undefined} />
            <NumInput label="Min R:R" value={d.minRR} onChange={(v) => upd({ minRR: v })} suffix=": 1" min={0} step={0.1} />
            <NumInput label="Max daily loss" value={d.maxDailyLossPct} onChange={(v) => upd({ maxDailyLossPct: v })} suffix="%" min={0} max={100} step={0.5} hint={Number.isFinite(d.maxDailyLossPct * d.accountSize) ? `= ${money((d.accountSize * d.maxDailyLossPct) / 100, cur)}` : undefined} />
            <NumInput label="Max weekly loss" value={d.maxWeeklyLossPct} onChange={(v) => upd({ maxWeeklyLossPct: v })} suffix="%" min={0} max={100} step={0.5} hint={Number.isFinite(d.maxWeeklyLossPct * d.accountSize) ? `= ${money((d.accountSize * d.maxWeeklyLossPct) / 100, cur)}` : undefined} />
            <NumInput label="Max trades/day" value={d.maxTradesPerDay} onChange={(v) => upd({ maxTradesPerDay: Number.isFinite(v) ? Math.round(v) : v })} min={0} step={1} />
          </div>

          <div>
            <div className="mb-1.5 text-xs font-medium text-muted">Allowed sessions</div>
            <div className="flex flex-wrap gap-1.5">
              {SESSIONS.map((s) => {
                const on = d.allowedSessions.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => upd({ allowedSessions: toggle(d.allowedSessions, s) })} className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", on ? "border-electric/40 bg-electric/10 text-electric" : "border-line bg-panel-2 text-muted hover:text-ink")}>
                    {on && <Check className="h-3 w-3" />}
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted">
              <span>Focus strategies</span>
              <span className={cn("tabular-nums", d.focusStrategies.length > 2 ? "text-amber" : "text-faint")}>{d.focusStrategies.length} selected · aim for 1–2</span>
            </div>
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1 scrollbar-thin">
              {STRATEGIES.map((s) => {
                const on = d.focusStrategies.includes(s.id);
                return (
                  <button key={s.id} type="button" aria-pressed={on} onClick={() => upd({ focusStrategies: toggle(d.focusStrategies, s.id) })} className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", on ? "border-emerald/40 bg-emerald/10 text-emerald" : "border-line bg-panel-2 text-muted hover:text-ink")}>
                    {on && <Check className="h-3 w-3" />}
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <ListEditor label="My rules" items={d.rules} onChange={(rules) => upd({ rules })} placeholder="e.g. Only trade with the higher-timeframe trend" icon={<Check className="h-3.5 w-3.5 text-emerald" />} />
          <ListEditor label="I do not trade when…" items={d.noTradeConditions} onChange={(noTradeConditions) => upd({ noTradeConditions })} placeholder="e.g. Spreads are wider than normal" icon={<Ban className="h-3.5 w-3.5 text-bear" />} />
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="mt-5 space-y-2">
          {warnings.map((w) => (
            <Notice key={w.text} tone={w.tone} icon={<AlertTriangle className="h-4 w-4" />}>
              {w.text}
            </Notice>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-4">
        {invalid && <span className="mr-auto text-xs text-amber">Fix the highlighted numbers before saving.</span>}
        <Button
          variant="ghost"
          size="sm"
          disabled={!dirty}
          onClick={() => {
            setD(plan);
            setSaved(false);
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Discard
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={!dirty || invalid}
          onClick={() => {
            const { updatedAt: _u, ...rest } = d;
            void _u;
            setPlan(rest);
            setSaved(true);
          }}
        >
          <Save className="h-3.5 w-3.5" /> Save plan
        </Button>
      </div>
    </Card>
  );
}
