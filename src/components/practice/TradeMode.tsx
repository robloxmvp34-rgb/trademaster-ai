"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, XCircle, NotebookPen, Info } from "lucide-react";
import type { Scenario } from "@/lib/market/types";
import { CandleChart, type Drawing, type Tool } from "@/components/charts/CandleChart";
import { Badge, Button, Card, cn, Field, fmtMoney, Notice, Tabs } from "@/components/ui";
import { useStore, uid } from "@/store";
import { costsFor, simulateTrade, type SimResult } from "@/lib/market/simulate";
import { PlaybackBar, usePlayback } from "./shared";

type Pick = "entry" | "stop" | "target";

export function TradeMode({ sc, onNext }: { sc: Scenario; onNext: () => void }) {
  const s = useStore();
  const d = sc.instrument.decimals;
  const last = sc.candles[sc.cut].close;
  const [dir, setDir] = useState<"long" | "short">("long");
  const [type, setType] = useState<"market" | "limit">("market");
  const [entry, setEntry] = useState(last.toFixed(d));
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");
  const [risk, setRisk] = useState(String(s.plan.riskPerTradePct));
  const [reason, setReason] = useState("");
  const [followed, setFollowed] = useState(true);
  const [pick, setPick] = useState<Pick>("stop");
  const [tool, setTool] = useState<Tool>("level");
  const [res, setRes] = useState<SimResult | null>(null);
  const [eval_, setEval] = useState<{ score: number; items: { ok: boolean; label: string }[] } | null>(null);
  const [logged, setLogged] = useState(false);
  const pb = usePlayback(sc.cut + 1, sc.candles.length);

  useEffect(() => {
    setEntry(sc.candles[sc.cut].close.toFixed(d));
    setStop("");
    setTarget("");
    setRes(null);
    setEval(null);
    setReason("");
    setLogged(false);
    setPick("stop");
  }, [sc.id, d, sc.candles, sc.cut]);

  const e = type === "market" ? last : Number(entry);
  const sl = Number(stop);
  const tp = Number(target);
  const valid = Number.isFinite(e) && Number.isFinite(sl) && Number.isFinite(tp) && sl > 0 && tp > 0 && (dir === "long" ? sl < e && tp > e : sl > e && tp < e);
  const riskAmt = (s.plan.accountSize * Number(risk || 0)) / 100;
  const size = valid ? riskAmt / Math.abs(e - sl) : 0;
  const rr = valid ? Math.abs(tp - e) / Math.abs(e - sl) : 0;
  const pipsStop = valid ? Math.abs(e - sl) / sc.instrument.pip : 0;

  const onDraw = (dr: Drawing) => {
    if (res || dr.kind !== "level") return;
    const v = dr.price.toFixed(d);
    if (pick === "entry") {
      setType("limit");
      setEntry(v);
      setPick("stop");
    } else if (pick === "stop") {
      setStop(v);
      setPick("target");
    } else setTarget(v);
  };

  const priceLines = useMemo(() => {
    const out: { price: number; color: "electric" | "bear" | "emerald"; label: string; dashed?: boolean }[] = [];
    if (Number.isFinite(e) && e > 0) out.push({ price: e, color: "electric", label: type === "market" ? "Entry (mkt)" : "Entry" });
    if (sl > 0) out.push({ price: sl, color: "bear", label: "Stop", dashed: true });
    if (tp > 0) out.push({ price: tp, color: "emerald", label: "Target", dashed: true });
    return out;
  }, [e, sl, tp, type]);

  const submit = () => {
    if (!valid) return;
    const r = simulateTrade(sc.candles, sc.cut + 1, { direction: dir, type, entry: e, stop: sl, target: tp, size }, sc.instrument, costsFor(sc.instrument));
    setRes(r);
    pb.play();
    // process evaluation: independent of P&L
    const inv = sc.plan.invalidation;
    const beyondStructure = dir === "long" ? sl < inv : sl > inv;
    const aligned = (dir === "long") === (sc.plan.bias === "bull");
    const items = [
      { ok: Number(risk) <= s.plan.riskPerTradePct, w: 25, label: `Risk ${risk}% vs plan max ${s.plan.riskPerTradePct}%` },
      { ok: rr >= s.plan.minRR, w: 15, label: `Reward-to-risk ${rr.toFixed(2)} (plan minimum ${s.plan.minRR})` },
      { ok: beyondStructure, w: 20, label: beyondStructure ? "Stop placed beyond the structural invalidation level" : "Stop placed inside structure, where it can be hit without the idea being wrong" },
      { ok: aligned, w: 20, label: aligned ? "Direction aligned with the setup's evidence" : "Direction against the setup's evidence" },
      { ok: reason.trim().length >= 20, w: 10, label: "Entry reason documented" },
      { ok: followed, w: 10, label: followed ? "Within your trading plan" : "Outside your trading plan" },
    ];
    const score = items.reduce((a, i) => a + (i.ok ? i.w : 0), 0);
    setEval({ score, items });
    const mistakes: { category: "Risk management" | "Trade planning" | "Psychology"; title: string; detail: string; conceptId: string }[] = [];
    if (!items[0].ok) mistakes.push({ category: "Risk management", title: "Risked more than the plan allows in a simulated trade", detail: `Risked ${risk}% vs a maximum of ${s.plan.riskPerTradePct}%.`, conceptId: "l4-position-sizing" });
    if (!items[1].ok) mistakes.push({ category: "Trade planning", title: "Took a trade below the minimum reward-to-risk", detail: `R:R ${rr.toFixed(2)} vs plan ${s.plan.minRR}.`, conceptId: "l1-basic-risk" });
    if (!beyondStructure) mistakes.push({ category: "Trade planning", title: "Stop-loss placed inside structure", detail: `On a ${sc.title} setup the idea is invalidated at ${inv.toFixed(d)}; your stop was ${sl.toFixed(d)}.`, conceptId: sc.conceptIds[0] });
    if (!aligned) mistakes.push({ category: "Trade planning", title: "Traded against the evidence on the chart", detail: `The ${sc.title} setup favoured a ${sc.plan.bias === "bull" ? "long" : "short"}.`, conceptId: "l4-bias" });
    s.recordPractice({ mode: "trade", scenario: sc.kind, conceptIds: sc.conceptIds, correct: score >= 70, score, summary: `${dir} ${sc.instrument.symbol}: ${r.status}, ${r.rMultiple.toFixed(2)}R` }, { mistakes, strategy: true });
  };

  const logToJournal = () => {
    if (!res || !eval_) return;
    s.upsertTrade({
      id: uid(),
      simulated: true,
      date: new Date().toISOString(),
      instrument: sc.instrument.symbol,
      session: "Other",
      strategy: sc.title,
      direction: dir,
      entry: res.fillPrice ?? e,
      stop: sl,
      target: tp,
      exit: res.exitPrice,
      riskPct: Number(risk),
      rr,
      result: res.status === "target" ? "win" : res.status === "stopped" ? "loss" : res.netPnl > 0 ? "win" : res.netPnl < 0 ? "loss" : "breakeven",
      pnl: Math.round(res.netPnl * 100) / 100,
      rMultiple: Math.round(res.rMultiple * 100) / 100,
      reason,
      emotion: "calm",
      mistakes: [],
      lessons: eval_.items.filter((i) => !i.ok).map((i) => i.label).join("; "),
      followedPlan: followed,
      source: "practice",
    });
    setLogged(true);
  };

  const exitVisible = res && res.exitIndex !== null && pb.pos > res.exitIndex;
  const markers = [
    ...(res?.entryIndex != null && pb.pos > res.entryIndex ? [{ index: res.entryIndex, price: res.fillPrice!, text: dir === "long" ? "Buy" : "Sell", color: "electric" as const, position: dir === "long" ? ("below" as const) : ("above" as const) }] : []),
    ...(exitVisible ? [{ index: res!.exitIndex!, price: res!.exitPrice!, text: res!.status === "target" ? "Target" : res!.status === "stopped" ? "Stopped" : "Exit", color: res!.netPnl >= 0 ? ("emerald" as const) : ("bear" as const), position: "above" as const }] : []),
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <CandleChart
          candles={sc.candles}
          visible={res ? pb.pos : sc.cut + 1}
          annotations={res && pb.done ? sc.annotations : []}
          overlays={sc.overlays}
          rsi={sc.rsi}
          height={500}
          tools={res ? [] : ["level"]}
          tool={res ? "pan" : tool}
          onToolChange={setTool}
          onDraw={onDraw}
          priceLines={priceLines}
          tradeMarkers={markers}
          decimals={d}
          label={
            <span className="flex items-center gap-2">
              <span className="font-semibold">{sc.instrument.symbol}</span>
              <span className="text-faint">{sc.timeframe}</span>
              {!res && <Badge tone="electric">Click chart to set {pick}</Badge>}
            </span>
          }
        />
        {res && <PlaybackBar pb={pb} total={sc.candles.length} />}
        {!res && <p className="text-xs text-muted">{sc.narrative.before}</p>}
      </div>
      <div className="space-y-4">
        {!res ? (
          <Card title="Trade ticket" subtitle={`Paper account ${fmtMoney(s.plan.accountSize, s.profile.currency)} · costs: ${sc.instrument.spreadPips} ${sc.instrument.pipLabel} spread + slippage`}>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(["long", "short"] as const).map((x) => (
                  <button key={x} onClick={() => setDir(x)} className={cn("rounded-lg border py-2 text-sm font-semibold capitalize", dir === x ? (x === "long" ? "border-bull bg-bull/10 text-bull" : "border-bear bg-bear/10 text-bear") : "border-line text-muted")}>
                    {x}
                  </button>
                ))}
              </div>
              <Tabs size="sm" value={type} onChange={setType} tabs={[{ id: "market", label: "Market (next open)" }, { id: "limit", label: "Limit" }]} className="w-full" />
              <div className="grid grid-cols-3 gap-2">
                {(["entry", "stop", "target"] as Pick[]).map((k) => (
                  <Field key={k} label={<button onClick={() => setPick(k)} className={cn("capitalize", pick === k && "text-electric")}>{k} {pick === k ? "•" : ""}</button>}>
                    <input
                      className="input px-2 font-mono text-xs"
                      inputMode="decimal"
                      value={k === "entry" ? (type === "market" ? last.toFixed(d) : entry) : k === "stop" ? stop : target}
                      disabled={k === "entry" && type === "market"}
                      onFocus={() => setPick(k)}
                      onChange={(ev) => (k === "entry" ? setEntry(ev.target.value) : k === "stop" ? setStop(ev.target.value) : setTarget(ev.target.value))}
                      aria-label={k}
                    />
                  </Field>
                ))}
              </div>
              <Field label="Risk per trade (%)" hint={Number(risk) > s.plan.riskPerTradePct ? `Above your plan maximum of ${s.plan.riskPerTradePct}%` : undefined}>
                <input className={cn("input", Number(risk) > s.plan.riskPerTradePct && "border-amber")} inputMode="decimal" value={risk} onChange={(ev) => setRisk(ev.target.value)} />
              </Field>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-panel-2/70 p-3 text-center text-xs">
                <div>
                  <div className="text-faint">R:R</div>
                  <div className={cn("font-semibold tabular-nums", valid && rr < s.plan.minRR && "text-amber")}>{valid ? rr.toFixed(2) : "—"}</div>
                </div>
                <div>
                  <div className="text-faint">Stop</div>
                  <div className="font-semibold tabular-nums">{valid ? `${pipsStop.toFixed(1)} ${sc.instrument.pipLabel}s` : "—"}</div>
                </div>
                <div>
                  <div className="text-faint">Size</div>
                  <div className="font-semibold tabular-nums">{valid ? size.toLocaleString("en-GB", { maximumFractionDigits: size < 10 ? 3 : 0 }) : "—"}</div>
                </div>
              </div>
              {valid && pipsStop < sc.instrument.spreadPips * 4 && (
                <p className="text-xs text-amber">
                  Your stop is only {(pipsStop / sc.instrument.spreadPips).toFixed(1)}× the spread. Costs and normal noise will dominate this trade; consider a stop beyond structure with a smaller size.
                </p>
              )}
              <p className="text-[11px] text-faint">Size ={fmtMoney(riskAmt, s.profile.currency)} risk ÷ stop distance (units). Simplified: no FX conversion.</p>
              <textarea className="input min-h-[70px]" placeholder="Why this trade? Which confluences? Where is it invalidated?" value={reason} onChange={(ev) => setReason(ev.target.value)} />
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" checked={followed} onChange={(ev) => setFollowed(ev.target.checked)} className="accent-[rgb(var(--emerald))]" /> This trade follows my trading plan
              </label>
              {!valid && (stop || target) && <p className="text-xs text-amber">{dir === "long" ? "For a long, the stop must be below entry and the target above it." : "For a short, the stop must be above entry and the target below it."}</p>}
              <Button variant="primary" className="w-full" onClick={submit} disabled={!valid}>
                Place simulated trade &amp; replay
              </Button>
            </div>
          </Card>
        ) : (
          <>
            <Card className={cn(eval_ && eval_.score >= 70 ? "border-emerald/40" : "border-amber/40")}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="label">Process score</div>
                  <div className="kpi mt-1">{eval_?.score}/100</div>
                </div>
                <div className="text-right">
                  <div className="label">Simulated result</div>
                  {pb.done || (res.exitIndex !== null && pb.pos > res.exitIndex) ? (
                    <div className={cn("kpi mt-1", res.netPnl >= 0 ? "text-emerald" : "text-bear")}>{res.status === "unfilled" ? "No fill" : `${res.rMultiple >= 0 ? "+" : ""}${res.rMultiple.toFixed(2)}R`}</div>
                  ) : (
                    <div className="kpi mt-1 text-faint">…</div>
                  )}
                </div>
              </div>
              <div className="mt-4 space-y-1.5">
                {eval_?.items.map((i) => (
                  <div key={i.label} className="flex items-start gap-2 text-xs">
                    {i.ok ? <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0 text-emerald" /> : <XCircle className="mt-px h-3.5 w-3.5 shrink-0 text-bear" />}
                    <span className="text-muted">{i.label}</span>
                  </div>
                ))}
              </div>
              {(pb.done || (res.exitIndex !== null && pb.pos > res.exitIndex)) && (
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-panel-2/70 p-3 text-xs">
                  <span className="text-faint">Outcome</span>
                  <span className="text-right capitalize">{res.status}</span>
                  <span className="text-faint">Net P&amp;L</span>
                  <span className={cn("text-right tabular-nums", res.netPnl >= 0 ? "text-emerald" : "text-bear")}>{fmtMoney(res.netPnl, s.profile.currency)}</span>
                  <span className="text-faint">Costs (spread)</span>
                  <span className="text-right tabular-nums">{fmtMoney(res.costs, s.profile.currency)}</span>
                  <span className="text-faint">Fill / exit</span>
                  <span className="text-right font-mono tabular-nums">
                    {res.fillPrice?.toFixed(d) ?? "—"} / {res.exitPrice?.toFixed(d) ?? "—"}
                  </span>
                </div>
              )}
              {res.notes.map((n) => (
                <p key={n} className="mt-2 flex gap-1.5 text-[11px] text-faint">
                  <Info className="mt-px h-3 w-3 shrink-0" />
                  {n}
                </p>
              ))}
              {eval_ && eval_.score >= 70 && res.netPnl < 0 && pb.done && <div className="mt-3"><Notice tone="electric" title="Good trade, losing outcome">Your process was sound. Over many trades, process is what you control. One loss says nothing about the quality of the decision.</Notice></div>}
              {eval_ && eval_.score < 60 && res.netPnl > 0 && pb.done && <div className="mt-3"><Notice tone="amber" title="Profitable, but poorly planned">This made money despite breaking rules. Rewarding bad process with profit is how bad habits form.</Notice></div>}
            </Card>
            {pb.done && (
              <Card title="Debrief">
                <p className="text-sm leading-relaxed text-muted">{sc.narrative.after}</p>
                <p className="mt-2 text-xs text-faint">Reference idea: {sc.plan.bias === "bull" ? "long" : "short"}, invalidated beyond {sc.plan.invalidation.toFixed(d)}.</p>
              </Card>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={logToJournal} disabled={logged || !pb.done || res.status === "unfilled"}>
                <NotebookPen className="h-4 w-4" /> {logged ? "Logged" : "Log to journal"}
              </Button>
              <Button variant="primary" onClick={onNext}>
                Next setup <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
