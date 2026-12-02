"use client";

import { useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp } from "lucide-react";
import { Badge, Card, cn, Notice, Select } from "@/components/ui";
import { Explain, Formula, FUTURES, FX_PAIRS, money, num, NumInput, pct, pipValue, rateLabel, Result, Seg } from "./shared";

type Instr = "fx" | "jpy" | "index" | "futures";

export function PositionSize({ cur, defaults }: { cur: string; defaults: { account: number; riskPct: number } }) {
  const [account, setAccount] = useState(defaults.account);
  const [riskPct, setRiskPct] = useState(defaults.riskPct);
  const [type, setType] = useState<Instr>("fx");
  const [stop, setStop] = useState(20);
  const [pair, setPair] = useState<string>(cur === "GBP" ? "EUR/GBP" : "EUR/USD");
  const [jpyPair, setJpyPair] = useState<string>("USD/JPY");
  const [rate, setRate] = useState(NaN);
  const [vpp, setVpp] = useState(1);
  const [fut, setFut] = useState("MES");
  const [customTick, setCustomTick] = useState(12.5);
  const [usdRate, setUsdRate] = useState(NaN);

  const risk = (account * riskPct) / 100;
  const activePair = type === "jpy" ? jpyPair : pair;
  const rl = rateLabel(activePair, cur);
  const unit = type === "index" ? "points" : type === "futures" ? "ticks" : "pips";
  const spec = FUTURES.find((f) => f.id === fut);
  const tickUsd = spec ? spec.tickValue : customTick;
  const tickAcc = cur === "USD" ? tickUsd : usdRate > 0 ? tickUsd / usdRate : NaN;

  let out: { size: string; sizeSub: string; actual: number; perUnit: string; warn?: string } | null = null;
  if (risk > 0 && stop > 0) {
    if (type === "fx" || type === "jpy") {
      const pvUnit = pipValue(activePair, 1, cur, rate);
      if (Number.isFinite(pvUnit)) {
        const units = risk / (stop * pvUnit);
        const lots = Math.floor((units / 100000) * 100) / 100;
        const actual = lots * 100000 * stop * pvUnit;
        out = {
          size: `${num(lots, 2)} lots`,
          sizeSub: `${Math.floor(units).toLocaleString("en-GB")} units exact · ${num(units / 10000, 1)} mini · ${num(units / 1000, 0)} micro`,
          actual,
          perUnit: `${money(pvUnit * 100000, cur)} per pip per standard lot`,
          warn: lots === 0 ? "Your risk is too small for even 0.01 lots at this stop. Widen nothing to 'make it fit'; skip the trade or use a broker that offers smaller units." : undefined,
        };
      }
    } else if (type === "index") {
      if (vpp > 0) {
        const stake = Math.floor((risk / (stop * vpp)) * 100) / 100;
        out = { size: `${num(stake, 2)} contracts`, sizeSub: `= ${money(stake * vpp, cur)} per point`, actual: stake * stop * vpp, perUnit: `${money(vpp, cur)} per point per contract` };
      }
    } else if (Number.isFinite(tickAcc) && tickAcc > 0) {
      const exact = risk / (stop * tickAcc);
      const n = Math.floor(exact);
      out = {
        size: `${n} contract${n === 1 ? "" : "s"}`,
        sizeSub: `${num(exact, 2)} exact (futures trade in whole contracts)`,
        actual: n * stop * tickAcc,
        perUnit: `${money(tickAcc, cur)} per tick per contract${cur !== "USD" ? ` (${money(tickUsd, "USD")})` : ""}`,
        warn: n === 0 ? `One contract would risk ${money(stop * tickAcc, cur)}, more than your ${money(risk, cur)} limit. Consider a micro contract or no trade.` : undefined,
      };
    }
  }

  return (
    <Card title="Position size" subtitle="How big a position keeps the loss at your stop equal to your planned risk" glow="emerald">
      <div className="grid grid-cols-2 gap-3">
        <NumInput label="Account balance" value={account} onChange={setAccount} prefix={cur} min={0} />
        <NumInput label="Risk per trade" value={riskPct} onChange={setRiskPct} suffix="%" min={0} max={100} step={0.1} />
      </div>
      <div className="mt-3">
        <Seg
          label="Instrument type"
          value={type}
          onChange={(t) => {
            setType(t);
            setStop(t === "futures" ? 8 : t === "index" ? 15 : 20);
          }}
          options={[
            { id: "fx", label: "Forex pair" },
            { id: "jpy", label: "JPY pair" },
            { id: "index", label: "Index CFD" },
            { id: "futures", label: "Futures" },
          ]}
        />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumInput label={`Stop distance`} value={stop} onChange={setStop} suffix={unit} min={0} tip={type === "fx" ? "1 pip = 0.0001 on most pairs." : type === "jpy" ? "1 pip = 0.01 on JPY pairs." : type === "index" ? "Distance in index points from entry to stop." : "Ticks = price distance ÷ tick size."} />
        {(type === "fx" || type === "jpy") && (
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-muted">Pair</span>
            <Select
              ariaLabel="Currency pair"
              value={activePair}
              onChange={(v) => {
                if (type === "jpy") setJpyPair(v);
                else setPair(v);
                setRate(NaN);
              }}
              options={FX_PAIRS.filter((p) => (type === "jpy" ? p.endsWith("JPY") : !p.endsWith("JPY"))).map((p) => ({ value: p, label: p }))}
            />
          </label>
        )}
        {type === "index" && <NumInput label="Value per point, 1 contract" value={vpp} onChange={setVpp} prefix={cur} min={0} hint="From your broker's contract spec." />}
        {type === "futures" && (
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-muted">Contract</span>
            <Select ariaLabel="Futures contract" value={fut} onChange={setFut} options={[...FUTURES.map((f) => ({ value: f.id, label: `${f.id} · $${f.tickValue}/tick` })), { value: "custom", label: "Custom tick value" }]} />
          </label>
        )}
      </div>
      {(type === "fx" || type === "jpy") && rl && (
        <div className="mt-3">
          <NumInput label={rl.title} value={rate} onChange={setRate} min={0} placeholder="Enter rate" hint={rl.hint} />
        </div>
      )}
      {type === "futures" && (fut === "custom" || cur !== "USD") && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {fut === "custom" && <NumInput label="Tick value (USD)" value={customTick} onChange={setCustomTick} prefix="$" min={0} />}
          {cur !== "USD" && <NumInput label={`Exchange rate: 1 ${cur} = ? USD`} value={usdRate} onChange={setUsdRate} min={0} placeholder="Enter rate" hint="You enter this; nothing is fetched." className={fut === "custom" ? "" : "col-span-2"} />}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Result label="Money at risk" value={money(risk, cur)} sub={`${num(riskPct, 2)}% of ${money(account, cur, 0)}`} tone="muted" />
        <Result big label="Position size" value={out ? out.size : "—"} sub={out ? out.sizeSub : rl && !(rate > 0) ? "Enter the exchange rate above" : type === "futures" && cur !== "USD" && !(usdRate > 0) ? "Enter the USD exchange rate" : "Check inputs"} />
      </div>
      {out && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
          <span>{out.perUnit}</span>
          <span>
            Risk at rounded size: <span className="text-ink">{money(out.actual, cur)}</span>
          </span>
        </div>
      )}
      {out?.warn && (
        <div className="mt-3">
          <Notice tone="amber" icon={<AlertTriangle className="h-4 w-4" />}>
            {out.warn}
          </Notice>
        </div>
      )}
      {riskPct > 2 && (
        <div className="mt-3">
          <Notice tone="bear" icon={<AlertTriangle className="h-4 w-4" />}>
            {num(riskPct, 1)}% per trade is aggressive. Ten losses in a row, which happens to every strategy eventually, would cost about {pct(1 - Math.pow(1 - riskPct / 100, 10), 0)} of the account.
          </Notice>
        </div>
      )}
      <Explain>
        <Formula>size = money at risk ÷ (stop distance × value per {unit.replace(/s$/, "")})</Formula>. Sizes are rounded <em>down</em> so you never exceed your risk. The stop is set by the chart first; the position size is then calculated from it, never the other way round. Spread, commission and slippage are not included.
      </Explain>
    </Card>
  );
}

export function RiskPerTrade({ cur, defaults }: { cur: string; defaults: { account: number; riskPct: number } }) {
  const [account, setAccount] = useState(defaults.account);
  const [p, setP] = useState(defaults.riskPct);
  const m = (account * p) / 100;
  const tone = p > 2 ? "bear" : p > 1 ? "amber" : "emerald";
  return (
    <Card title="Risk per trade" subtitle="Convert between money and percentage of your account">
      <NumInput label="Account balance" value={account} onChange={setAccount} prefix={cur} min={0} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumInput label="Risk %" value={p} onChange={setP} suffix="%" step={0.1} min={0} max={100} />
        <NumInput label="Risk amount" value={Number.isFinite(m) ? Math.round(m * 100) / 100 : NaN} onChange={(v) => setP(account > 0 ? (v / account) * 100 : NaN)} prefix={cur} min={0} />
      </div>
      <div className="mt-4 space-y-1.5">
        {[5, 10, 20].map((n) => {
          const dd = 1 - Math.pow(1 - p / 100, n);
          return (
            <div key={n} className="flex items-center gap-3 text-xs">
              <span className="w-28 shrink-0 text-muted">{n} losses in a row</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-2">
                <div className={cn("h-full rounded-full", tone === "bear" ? "bg-bear" : tone === "amber" ? "bg-amber" : "bg-emerald")} style={{ width: `${Math.min(100, dd * 100)}%` }} />
              </div>
              <span className="w-12 text-right font-mono tabular-nums">−{pct(dd, 1)}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Badge tone={tone}>{p > 2 ? "Above 2%: high risk" : p > 1 ? "1–2%: upper end of common guidance" : "≤1%: conservative"}</Badge>
      </div>
      <Explain>
        <Formula>amount = balance × risk%</Formula>. Most professional guidance keeps risk at 0.25–1% per trade while learning. The bars show the account drawdown from a losing streak, compounded on the shrinking balance.
      </Explain>
    </Card>
  );
}

export function RiskReward() {
  const [entry, setEntry] = useState(1.265);
  const [stop, setStop] = useState(1.262);
  const [target, setTarget] = useState(1.2725);
  const long = stop < entry;
  const riskD = Math.abs(entry - stop);
  const rewD = long ? target - entry : entry - target;
  const valid = riskD > 0 && rewD > 0 && (long ? target > entry : target < entry);
  const rr = valid ? rewD / riskD : NaN;
  const be = valid ? 1 / (1 + rr) : NaN;
  const total = riskD + Math.max(0, rewD);
  return (
    <Card title="Risk-to-reward" subtitle="Reward distance divided by risk distance">
      <div className="grid grid-cols-3 gap-2">
        <NumInput label="Entry" value={entry} onChange={setEntry} />
        <NumInput label="Stop" value={stop} onChange={setStop} />
        <NumInput label="Target" value={target} onChange={setTarget} />
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted">
        {long ? <ArrowUp className="h-3.5 w-3.5 text-bull" /> : <ArrowDown className="h-3.5 w-3.5 text-bear" />}
        Detected direction: <span className="font-medium text-ink">{long ? "Long" : "Short"}</span> (stop {long ? "below" : "above"} entry)
      </div>
      {valid ? (
        <>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full" role="img" aria-label={`Risk ${num(riskD, 5)} versus reward ${num(rewD, 5)}`}>
            <div className="bg-bear/80" style={{ width: `${(riskD / total) * 100}%` }} />
            <div className="w-0.5 bg-ink" />
            <div className="bg-emerald/80" style={{ width: `${(rewD / total) * 100}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-faint">
            <span>Risk {riskD.toPrecision(4)}</span>
            <span>Reward {rewD.toPrecision(4)}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Result big label="Risk : reward" value={`1 : ${num(rr, 2)}`} tone={rr >= 2 ? "emerald" : rr >= 1 ? "amber" : "bear"} />
            <Result label="Break-even win rate" value={pct(be, 1)} sub="Before costs" tone="electric" />
          </div>
        </>
      ) : (
        <div className="mt-3">
          <Notice tone="amber" icon={<AlertTriangle className="h-4 w-4" />}>
            The target must be on the opposite side of the entry to the stop, and the stop cannot equal the entry.
          </Notice>
        </div>
      )}
      <Explain>
        <Formula>R:R = |target − entry| ÷ |entry − stop|</Formula>. A higher R:R needs a lower win rate to break even, but distant targets are hit less often. R:R alone says nothing about whether a trade is good.
      </Explain>
    </Card>
  );
}

