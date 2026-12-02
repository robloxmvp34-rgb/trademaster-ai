"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useStore } from "@/store";
import type { Currency } from "@/store/types";
import { Badge, PageHeader } from "@/components/ui";
import { CURRENCIES, money, Seg } from "@/components/risk/shared";
import { PositionSize, RiskPerTrade, RiskReward } from "@/components/risk/Sizing";
import { BreakEven, Compounding, DrawdownRecovery, Expectancy } from "@/components/risk/Probability";
import { FuturesTicks, Leverage, MartingaleWarning, PipValue } from "@/components/risk/Instruments";
import { PlanBuilder } from "@/components/risk/PlanBuilder";

const SECTIONS = [
  { id: "sizing", label: "Sizing" },
  { id: "probability", label: "Probability" },
  { id: "growth", label: "Drawdown & growth" },
  { id: "instruments", label: "Instruments & leverage" },
  { id: "plan", label: "Trading plan" },
];

function Section({ id, title, desc, children }: { id: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h2 id={`${id}-h`} className="font-display text-base font-semibold tracking-tight">
          {title}
        </h2>
        <p className="text-xs text-muted">{desc}</p>
      </div>
      {children}
    </section>
  );
}

export default function RiskPage() {
  const profileCur = useStore((s) => s.profile.currency);
  const plan = useStore((s) => s.plan);
  const [cur, setCur] = useState<Currency>(profileCur ?? "GBP");
  const defaults = { account: plan.accountSize, riskPct: plan.riskPerTradePct };

  return (
    <div className="space-y-8">
      <div>
        <PageHeader
          eyebrow="Tools"
          title="Risk calculators"
          subtitle="Size every position from your stop, understand the maths of win rate, R:R and drawdown, and write the plan that keeps you in the game. Every number updates as you type."
          actions={
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Account currency</span>
              <Seg label="Account currency" value={cur} onChange={setCur} options={CURRENCIES.map((c) => ({ id: c, label: c }))} />
            </div>
          }
        />
        <div className="card flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <ShieldCheck className="h-4 w-4 text-emerald" />
            <span className="text-muted">Your plan:</span>
            <span className="font-medium tabular-nums">{plan.riskPerTradePct}% per trade</span>
            <span className="text-faint">·</span>
            <span className="tabular-nums text-muted">{money((plan.accountSize * plan.riskPerTradePct) / 100, cur)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={plan.maxDailyLossPct > 5 ? "bear" : "muted"}>Daily stop {plan.maxDailyLossPct}%</Badge>
            <Badge tone="muted">Weekly stop {plan.maxWeeklyLossPct}%</Badge>
            <Badge tone="muted">Min 1:{plan.minRR}</Badge>
          </div>
          <nav aria-label="Calculator sections" className="flex w-full flex-wrap gap-1.5 lg:ml-auto lg:w-auto">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="chip hover:border-faint/60 hover:text-ink">
                {s.label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <Section id="sizing" title="Position sizing" desc="Start from the stop, then size the trade.">
        <div className="grid gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <PositionSize key={`ps-${cur}`} cur={cur} defaults={defaults} />
          </div>
          <div className="space-y-5">
            <RiskPerTrade key={`rpt-${cur}`} cur={cur} defaults={defaults} />
          </div>
        </div>
      </Section>

      <Section id="probability" title="Probability & edge" desc="Win rate only means something alongside reward and risk.">
        <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
          <RiskReward />
          <BreakEven />
          <div className="lg:col-span-2 xl:col-span-1">
            <Expectancy />
          </div>
        </div>
      </Section>

      <Section id="growth" title="Drawdown & growth" desc="Why small, consistent risk wins over time.">
        <div className="grid gap-5 xl:grid-cols-[2fr_3fr]">
          <DrawdownRecovery />
          <Compounding key={`cmp-${cur}`} cur={cur} defaults={defaults} />
        </div>
        <div className="mt-5">
          <MartingaleWarning />
        </div>
      </Section>

      <Section id="instruments" title="Instruments & leverage" desc="Contract maths and what leverage really does.">
        <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
          <PipValue key={`pv-${cur}`} cur={cur} />
          <FuturesTicks cur={cur} />
          <div className="lg:col-span-2 xl:col-span-1">
            <Leverage key={`lev-${cur}`} cur={cur} defaultAccount={plan.accountSize} />
          </div>
        </div>
      </Section>

      <Section id="plan" title="Trading plan" desc="Write the rules down before the market tests them.">
        <PlanBuilder cur={cur} />
      </Section>
    </div>
  );
}
