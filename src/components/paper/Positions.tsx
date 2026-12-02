"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Clock, Crosshair, Hourglass, Pencil, Layers, X } from "lucide-react";
import { Badge, Button, Card, cn, Empty, fmtMoney } from "@/components/ui";
import type { Currency } from "@/store/types";
import { useStore } from "@/store";
import { LiveDot, num, NumField, pnlTone, signed } from "./bits";
import { fmtQty, initialRisk, netOpenPnl, type OrderX, type PosX } from "./engine";
import { decimalsFor, fmtPrice } from "./symbols";

const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export function PositionsPanel({
  positions,
  orders,
  prices,
  liveOk,
  marks,
  currency,
  onClose,
  onCheckManual,
}: {
  positions: PosX[];
  orders: OrderX[];
  prices: Record<string, number>;
  liveOk: boolean;
  marks: Record<string, number>;
  currency: Currency;
  onClose: (id: string, price: number, reason: "manual") => void;
  onCheckManual: (symbol: string, price: number) => string;
}) {
  const manualSymbols = useMemo(() => [...new Set([...positions, ...orders].filter((x) => x.mode === "manual").map((x) => x.symbol))], [positions, orders]);
  const [checkMsg, setCheckMsg] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-electric" /> Open positions
            <Badge tone={positions.length ? "electric" : "muted"}>{positions.length}</Badge>
          </span>
        }
        subtitle="Live positions update every couple of seconds; stops and targets trigger automatically while this page is open."
      >
        {manualSymbols.length > 0 && <ManualCheck symbols={manualSymbols} marks={marks} onCheck={(sym, px) => setCheckMsg(onCheckManual(sym, px))} onError={setCheckMsg} />}
        {checkMsg && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-line bg-panel-2/60 px-3 py-2.5 text-xs text-muted" role="status">
            <span>{checkMsg}</span>
            <button type="button" onClick={() => setCheckMsg(null)} className="-m-1 rounded-md p-1 text-faint hover:text-ink" aria-label="Dismiss message">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {positions.length === 0 ? (
          <Empty icon={<Crosshair className="h-7 w-7" />} title="No open positions" body="Use the order ticket to open a simulated trade. Decide your stop before you decide your size." />
        ) : (
          <ul className="space-y-3">
            {positions.map((p) => (
              <PositionRow key={p.id} p={p} price={p.mode === "live" ? (liveOk ? prices[p.symbol] ?? null : null) : marks[p.symbol] ?? null} liveOk={liveOk} currency={currency} onClose={onClose} />
            ))}
          </ul>
        )}
      </Card>

      <Card
        title={
          <span className="flex items-center gap-2">
            <Hourglass className="h-4 w-4 text-violet" /> Pending orders
            <Badge tone={orders.length ? "violet" : "muted"}>{orders.length}</Badge>
          </span>
        }
        subtitle="Limit and stop orders fill when price crosses their level."
      >
        {orders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs text-muted">No pending orders. Choose Limit or Stop in the ticket to wait for your price instead of chasing.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {orders.map((o) => (
              <OrderRow key={o.id} o={o} price={o.mode === "live" ? (liveOk ? prices[o.symbol] ?? null : null) : marks[o.symbol] ?? null} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function ManualCheck({ symbols, marks, onCheck, onError }: { symbols: string[]; marks: Record<string, number>; onCheck: (symbol: string, price: number) => void; onError: (msg: string) => void }) {
  const [sym, setSym] = useState(symbols[0]);
  const [val, setVal] = useState("");
  const active = symbols.includes(sym) ? sym : symbols[0];
  const price = num(val);
  return (
    <div className="mb-4 rounded-xl border border-amber/25 bg-amber/[.05] p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber">
        <Crosshair className="h-3.5 w-3.5" /> Check stops at price… <span className="font-normal text-muted">(manual-price markets)</span>
      </div>
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (price === null || price <= 0) return onError("Enter the current price from the chart.");
          onCheck(active, price);
          setVal("");
        }}
      >
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2">
          <select aria-label="Manual-price instrument" className="input h-11" value={active} onChange={(e) => setSym(e.target.value)}>
            {symbols.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input aria-label={`Current ${active} price`} inputMode="decimal" className="input h-11 tabular-nums" placeholder={marks[active] ? `Last: ${fmtPrice(marks[active], decimalsFor(active)).replace(/,/g, "")}` : "Price on chart"} value={val} onChange={(e) => setVal(e.target.value)} />
        </div>
        <Button type="submit" variant="secondary" className="h-11">
          Update &amp; check
        </Button>
      </form>
    </div>
  );
}

function PositionRow({ p, price, liveOk, currency, onClose }: { p: PosX; price: number | null; liveOk: boolean; currency: Currency; onClose: (id: string, price: number, reason: "manual") => void }) {
  const update = useStore((s) => s.paperUpdatePosition);
  const [edit, setEdit] = useState(false);
  const [closing, setClosing] = useState(false);
  const [stopS, setStopS] = useState(p.stop?.toString() ?? "");
  const [targetS, setTargetS] = useState(p.target?.toString() ?? "");
  const [exitS, setExitS] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const d = decimalsFor(p.symbol);
  const pnl = price !== null ? netOpenPnl(p, price) : null;
  const risk = initialRisk(p);
  const r = pnl !== null && risk ? pnl / risk : null;
  const long = p.direction === "long";
  const canLiveClose = p.mode === "live" && liveOk && price !== null;

  const save = () => {
    const st = stopS.trim() ? num(stopS) : null;
    const tg = targetS.trim() ? num(targetS) : null;
    if ((stopS.trim() && (st === null || st <= 0)) || (targetS.trim() && (tg === null || tg <= 0))) return setErr("Enter valid prices, or leave blank for none.");
    if (tg !== null && (long ? tg <= p.entry : tg >= p.entry)) return setErr(`Target must be ${long ? "above" : "below"} the entry.`);
    update(p.id, { stop: st, target: tg });
    setErr(null);
    setEdit(false);
  };

  return (
    <li className="rounded-xl border border-line bg-panel-2/40 p-3 sm:p-4" data-testid="position-row">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", long ? "bg-bull/15 text-bull" : "bg-bear/15 text-bear")}>{long ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}</span>
          <span className="font-semibold">{p.symbol}</span>
          <Badge tone={long ? "emerald" : "bear"}>{long ? "Long" : "Short"}</Badge>
          {p.mode === "live" ? (
            <Badge tone="electric">
              <LiveDot ok={liveOk} /> Live
            </Badge>
          ) : (
            <Badge tone="amber">Manual prices</Badge>
          )}
          {p.riskPct !== null && <Badge tone="muted">{p.riskPct}% risk</Badge>}
        </div>
        <div className="shrink-0 text-right">
          <div className={cn("font-display text-lg font-semibold leading-tight tabular-nums", pnl !== null ? pnlTone(pnl) : "text-faint")} data-testid="position-pnl">
            {pnl !== null ? signed(fmtMoney(pnl, currency), pnl) : "—"}
          </div>
          <div className="flex items-center justify-end gap-1.5 text-[11px] tabular-nums text-faint">
            <span className={r !== null ? pnlTone(r) : ""}>{r !== null ? `${r > 0 ? "+" : ""}${r.toFixed(2)}R` : "no stop"}</span>
            <span aria-hidden>·</span>
            <Clock className="h-3 w-3" /> {ago(p.openedAt)}
          </div>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2 rounded-lg border border-line bg-panel/60 px-3 py-2.5 text-xs sm:grid-cols-5">
        <Cell k="Size" v={`${fmtQty(p.qty)}${p.pointValue !== 1 ? ` × ${p.pointValue}` : ""}`} />
        <Cell k="Entry" v={fmtPrice(p.entry, d)} />
        <Cell k={p.mode === "live" ? "Last" : "Your mark"} v={price !== null ? fmtPrice(price, d) : p.mode === "live" ? "Unavailable" : "Not set"} muted={price === null} />
        <Cell k="Stop" v={p.stop !== null ? fmtPrice(p.stop, d) : "None"} cls={p.stop !== null ? "text-bear" : ""} muted={p.stop === null} />
        <Cell k="Target" v={p.target !== null ? fmtPrice(p.target, d) : "None"} cls={p.target !== null ? "text-bull" : ""} muted={p.target === null} />
      </dl>
      {p.feeRate ? <p className="mt-1.5 text-[11px] text-faint">P&L shown after {(p.feeRate * 100).toFixed(2)}% fees on entry and exit.</p> : null}
      {p.note && <p className="mt-2 line-clamp-2 text-xs italic text-muted">“{p.note}”</p>}

      {edit && (
        <div className="mt-3 rounded-lg border border-line bg-panel p-3">
          <div className="grid grid-cols-2 gap-3">
            <NumField label="Stop-loss" value={stopS} onChange={setStopS} placeholder="None" />
            <NumField label="Take-profit" value={targetS} onChange={setTargetS} placeholder="None" />
          </div>
          {err && <p className="mt-2 text-xs text-bear">{err}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" className="h-10" onClick={() => setEdit(false)}>
              Cancel
            </Button>
            <Button variant="primary" className="h-10" onClick={save}>
              Save
            </Button>
          </div>
        </div>
      )}

      {closing && (
        <form
          className="mt-3 flex flex-col gap-2 rounded-lg border border-line bg-panel p-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const x = num(exitS);
            if (x === null || x <= 0) return setErr("Enter the exit price you see on the chart.");
            onClose(p.id, x, "manual");
          }}
        >
          <NumField className="flex-1" label={`Exit price for ${p.symbol} (from your chart)`} value={exitS} onChange={setExitS} placeholder={price !== null ? String(price) : "0.00"} />
          <div className="flex gap-2">
            <Button variant="ghost" className="h-11" type="button" onClick={() => setClosing(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="h-11" type="submit">
              Close at this price
            </Button>
          </div>
          {err && <p className="text-xs text-bear sm:hidden">{err}</p>}
        </form>
      )}

      {!edit && !closing && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" className="h-10 flex-1 sm:flex-none" onClick={() => setEdit(true)} aria-label={`Edit stop and target for ${p.symbol}`}>
            <Pencil className="h-3.5 w-3.5" /> <span className="whitespace-nowrap">Edit<span className="hidden sm:inline"> stop / target</span><span className="sm:hidden"> SL / TP</span></span>
          </Button>
          {canLiveClose ? (
            <Button variant="danger" className="h-10 flex-1 sm:flex-none" onClick={() => onClose(p.id, price as number, "manual")} aria-label={`Close ${p.symbol} at market`}>
              <X className="h-3.5 w-3.5" /> <span className="whitespace-nowrap">Close<span className="hidden sm:inline"> at market</span></span>
            </Button>
          ) : (
            <Button variant="danger" className="h-10 flex-1 sm:flex-none" onClick={() => setClosing(true)} aria-label={`Close ${p.symbol}`}>
              <X className="h-3.5 w-3.5" /> {p.mode === "live" ? "Close at price…" : "Close"}
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

function Cell({ k, v, cls, muted }: { k: string; v: string; cls?: string; muted?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-faint">{k}</dt>
      <dd className={cn("mt-0.5 truncate font-medium tabular-nums", muted && "text-faint", cls)}>
        {v}
      </dd>
    </div>
  );
}

function OrderRow({ o, price }: { o: OrderX; price: number | null }) {
  const cancel = useStore((s) => s.paperCancelOrder);
  const d = decimalsFor(o.symbol);
  const long = o.direction === "long";
  const dist = price !== null ? ((o.price - price) / price) * 100 : null;
  return (
    <li className="flex flex-col gap-3 bg-panel-2/30 p-3 sm:flex-row sm:items-center sm:justify-between" data-testid="order-row">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">{o.symbol}</span>
          <Badge tone={long ? "emerald" : "bear"}>
            {o.type === "limit" ? "Limit" : "Stop"} {long ? "buy" : "sell"}
          </Badge>
          {o.mode === "manual" && <Badge tone="amber">Manual prices</Badge>}
        </div>
        <div className="mt-1 text-xs tabular-nums text-muted">
          {fmtQty(o.qty)} @ {fmtPrice(o.price, d)}
          {dist !== null && <span className="text-faint"> · {Math.abs(dist).toFixed(2)}% {dist > 0 ? "above" : "below"} {o.mode === "live" ? "last" : "your mark"}</span>}
          {" · "}SL {o.stop !== null ? fmtPrice(o.stop, d) : "none"} · TP {o.target !== null ? fmtPrice(o.target, d) : "none"}
        </div>
      </div>
      <Button variant="outline" className="h-10 shrink-0" onClick={() => cancel(o.id)} aria-label={`Cancel ${o.symbol} ${o.type} order`}>
        Cancel
      </Button>
    </li>
  );
}
