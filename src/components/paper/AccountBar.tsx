"use client";

import { useState } from "react";
import { RotateCcw, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";
import { Badge, Button, cn, fmtMoney, Modal, Progress, Tip } from "@/components/ui";
import type { Currency, TradingPlan } from "@/store/types";
import { useStore } from "@/store";
import { num, pnlTone, signed } from "./bits";
import type { DailyRisk } from "./engine";

export function AccountBar({ balance, startBalance, openPnl, daily, currency, plan, openCount, resets, unknownMarks }: { balance: number; startBalance: number; openPnl: number; daily: DailyRisk; currency: Currency; plan: TradingPlan; openCount: number; resets: number; unknownMarks: number }) {
  const [reset, setReset] = useState(false);
  const equity = balance + openPnl;
  const ret = startBalance > 0 ? ((equity - startBalance) / startBalance) * 100 : 0;
  const m = (x: number) => fmtMoney(x, currency);
  const meterTone = daily.over ? "bear" : daily.usedPct >= 60 ? "amber" : "emerald";

  return (
    <section className="card relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(60%_90%_at_0%_0%,black,transparent)]" />
      <div className="pointer-events-none absolute -left-24 -top-28 h-64 w-64 rounded-full bg-emerald/15 blur-3xl" />
      <div className="relative grid gap-5 p-4 sm:p-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2.4fr)_minmax(0,1.2fr)] xl:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-emerald" /> Equity
            </span>
            <Badge tone="violet">Simulated money</Badge>
          </div>
          <div className="mt-1.5 font-display text-3xl font-semibold tabular-nums tracking-tight sm:text-[34px]" data-testid="equity">
            {m(equity)}
          </div>
          <div className="mt-0.5 text-xs text-muted">
            Balance + open P&L{unknownMarks > 0 && <span className="text-amber"> · {unknownMarks} manual position{unknownMarks > 1 ? "s" : ""} not priced yet</span>}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
          {[
            { k: "Balance", v: m(balance), sub: "Realised", tone: "", tid: "balance" },
            { k: "Open P&L", v: signed(m(openPnl), openPnl), sub: `${openCount} open`, tone: pnlTone(openPnl), tid: "open-pnl" },
            { k: "Today's P&L", v: signed(m(daily.todayPnl), daily.todayPnl), sub: "Realised + open", tone: pnlTone(daily.todayPnl), tid: "today-pnl" },
            { k: "Return", v: `${ret > 0.004 ? "+" : ""}${ret.toFixed(2)}%`, sub: `from ${m(startBalance).replace(/\.00$/, "")}`, tone: pnlTone(ret), tid: "return" },
          ].map((x) => (
            <div key={x.k} className="min-w-0 bg-panel/95 px-3 py-2.5">
              <dt className="label">{x.k}</dt>
              <dd className={cn("mt-1 truncate font-display text-base font-semibold tabular-nums sm:text-lg", x.tone)} data-testid={x.tid}>
                {x.v}
              </dd>
              <dd className="truncate text-[11px] text-faint">{x.sub}</dd>
            </div>
          ))}
        </dl>

        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-muted">
              {daily.over ? <ShieldAlert className="h-3.5 w-3.5 text-bear" /> : <ShieldCheck className="h-3.5 w-3.5 text-emerald" />}
              Daily loss limit
              <Tip text={`Your plan allows a maximum daily loss of ${plan.maxDailyLossPct}% (${m(daily.limitMoney)} today). Counts today's realised losses plus open losses.`} />
            </span>
            <span className="tabular-nums text-faint">
              {m(Math.max(0, -daily.todayPnl))} / {m(daily.limitMoney)}
            </span>
          </div>
          <Progress value={daily.usedPct} tone={meterTone} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-faint">
              {currency} · {resets > 0 ? `reset ${resets}×` : "since first use"}
            </span>
            <Button size="sm" variant="outline" className="h-9" onClick={() => setReset(true)}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset account
            </Button>
          </div>
        </div>
      </div>
      <ResetModal open={reset} onClose={() => setReset(false)} currency={currency} planSize={plan.accountSize} />
    </section>
  );
}

function ResetModal({ open, onClose, currency, planSize }: { open: boolean; onClose: () => void; currency: Currency; planSize: number }) {
  const paperReset = useStore((s) => s.paperReset);
  const presets = [...new Set([1000, 5000, 10000, 25000, 100000, planSize].filter((x) => x > 0))].sort((a, b) => a - b);
  const [val, setVal] = useState(String(planSize || 10000));
  const amount = num(val);
  const ok = amount !== null && amount >= 100 && amount <= 10_000_000;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reset paper account"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={!ok}
            onClick={() => {
              if (!ok || amount === null) return;
              paperReset(amount);
              onClose();
            }}
          >
            Reset to {ok && amount !== null ? fmtMoney(amount, currency) : "…"}
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted">Closes the simulated account: open positions, pending orders and paper history are cleared. Trades already logged in your Trading Journal stay there.</p>
      <div className="mt-4">
        <div className="label mb-2">Start balance</div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button key={p} type="button" onClick={() => setVal(String(p))} aria-pressed={amount === p} className={cn("h-10 rounded-lg border px-3 text-sm tabular-nums transition", amount === p ? "border-emerald/50 bg-emerald/10 text-emerald" : "border-line bg-panel-2 text-muted hover:text-ink")}>
              {fmtMoney(p, currency).replace(/\.00$/, "")}
              {p === planSize && <span className="ml-1 text-[10px] text-faint">plan</span>}
            </button>
          ))}
        </div>
        <label htmlFor="reset-custom" className="mb-1.5 mt-4 block text-xs font-medium text-muted">
          Or enter an amount ({currency})
        </label>
        <input id="reset-custom" inputMode="decimal" className="input h-11 tabular-nums" value={val} onChange={(e) => setVal(e.target.value)} aria-invalid={!ok} />
        {!ok && <p className="mt-1 text-[11px] text-bear">Choose between 100 and 10,000,000.</p>}
        <p className="mt-3 text-[11px] text-faint">Tip: practise with the account size you would really trade, so the money at risk feels meaningful.</p>
      </div>
    </Modal>
  );
}
