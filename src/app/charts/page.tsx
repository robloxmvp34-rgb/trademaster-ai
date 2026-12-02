"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, LineChart, Search, Wallet } from "lucide-react";
import { useStore } from "@/store";
import { Badge, cn, Notice, PageHeader } from "@/components/ui";
import { TradingViewChart, tvChartUrl } from "@/components/paper/TradingViewChart";
import { CHART_PICKS, cleanTvSymbol, INTERVALS, readLS, symbolInfo, writeLS, type IntervalId } from "@/components/paper/symbols";
import { toLiveSymbol } from "@/lib/market/livePrices";

const LS_KEY = "tm-charts-last";

export default function ChartsPage() {
  const theme = useStore((s) => s.profile.theme);
  const tz = useStore((s) => s.profile.timezone) || "Europe/London";
  const [symbol, setSymbol] = useState("FX:EURUSD");
  const [interval, setTf] = useState<IntervalId>("60");
  const [custom, setCustom] = useState("");
  const [customErr, setCustomErr] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const last = readLS<{ symbol?: string; interval?: string }>(LS_KEY, {});
    const s = cleanTvSymbol(last.symbol);
    if (s) setSymbol(s);
    if (INTERVALS.some((i) => i.id === last.interval)) setTf(last.interval as IntervalId);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) writeLS(LS_KEY, { symbol, interval });
  }, [symbol, interval, loaded]);

  const info = symbolInfo(symbol);
  const live = toLiveSymbol(symbol);

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const s = cleanTvSymbol(custom);
    if (!s) return setCustomErr(true);
    setCustomErr(false);
    setSymbol(s);
    setCustom("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practise"
        title="Live Charts"
        subtitle="Real-time TradingView charts for forex, indices, crypto and stocks, with drawing tools. Study price, then rehearse the idea with simulated money."
        actions={
          <Link prefetch={false} href={`/paper?symbol=${encodeURIComponent(symbol)}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald px-5 text-sm font-medium text-black shadow-[0_0_0_1px_rgb(var(--emerald)/.4),0_6px_20px_-8px_rgb(var(--emerald)/.7)] transition hover:brightness-110 active:scale-[.98]">
            <Wallet className="h-4 w-4" /> Paper trade this
          </Link>
        }
      />

      {/* Pickers */}
      <section className="card relative overflow-hidden p-4 sm:p-5">
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-electric/10 blur-3xl" />
        <div className="relative grid gap-4 lg:grid-cols-[1fr_auto]">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {CHART_PICKS.map((g) => (
              <div key={g.group} className="min-w-0">
                <div className="label mb-1.5">{g.group}</div>
                <div className="flex flex-wrap gap-1.5">
                  {g.items.map((s) => (
                    <button
                      key={s.tv}
                      type="button"
                      onClick={() => setSymbol(s.tv)}
                      aria-pressed={symbol === s.tv}
                      title={s.name}
                      className={cn(
                        "h-9 rounded-lg border px-3 text-xs font-medium tabular-nums transition",
                        symbol === s.tv ? "border-emerald/50 bg-emerald/10 text-emerald shadow-[0_0_0_1px_rgb(var(--emerald)/.25)]" : "border-line bg-panel-2 text-muted hover:border-faint/60 hover:text-ink",
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={submitCustom} className="min-w-0 lg:w-64">
            <label htmlFor="tv-custom" className="label mb-1.5 block">
              Any TradingView symbol
            </label>
            <div className="flex gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                <input id="tv-custom" className={cn("input h-9 pl-8 uppercase", customErr && "border-bear/60")} placeholder="e.g. NYSE:JPM" value={custom} onChange={(e) => setCustom(e.target.value)} aria-invalid={customErr} />
              </div>
              <button type="submit" className="h-9 shrink-0 rounded-lg border border-line bg-panel-2 px-3 text-xs font-medium hover:border-faint/60">
                Load
              </button>
            </div>
            {customErr && <p className="mt-1 text-[11px] text-bear">Use the EXCHANGE:SYMBOL format, e.g. NASDAQ:MSFT.</p>}
          </form>
        </div>
      </section>

      <TradingViewChart
        symbol={symbol}
        interval={interval}
        theme={theme}
        timezone={tz}
        toolbar={
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden min-w-0 items-center gap-2 sm:flex">
              <LineChart className="h-4 w-4 shrink-0 text-electric" />
              <span className="truncate text-sm font-semibold">{info.label}</span>
              <Badge tone={live ? "emerald" : "muted"}>{info.group}</Badge>
            </div>
            <div className="flex min-w-0 overflow-x-auto rounded-lg border border-line bg-panel-2 p-0.5 scrollbar-thin sm:ml-2" role="group" aria-label="Chart interval">
              {INTERVALS.map((i) => (
                <button key={i.id} type="button" onClick={() => setTf(i.id)} aria-pressed={interval === i.id} className={cn("h-8 min-w-[40px] rounded-md px-2 text-xs font-medium tabular-nums transition", interval === i.id ? "bg-panel text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink")}>
                  {i.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Notice title="What this page does, and doesn't do">
          <ul className="mt-1 list-disc space-y-1 pl-4">
            <li>These are TradingView's live charts, embedded in the site through their free official widget. Prices, drawing tools and indicators come from TradingView.</li>
            <li>Your own TradingView account, alerts and saved layouts aren't connected, because TradingView doesn't offer that to other websites. Drawings here aren't saved.</li>
            <li>Education only. Nothing here is a signal or financial advice.</li>
          </ul>
        </Notice>
        <div className="card flex flex-col justify-between gap-3 p-4">
          <div>
            <div className="label">Next step</div>
            <p className="mt-1 text-sm text-muted">Spotted a setup? Rehearse it with simulated money: plan the stop first, size by risk, then let the trade play out.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link prefetch={false} href={`/paper?symbol=${encodeURIComponent(symbol)}`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-panel-2 px-4 text-sm font-medium ring-1 ring-line transition hover:ring-faint/60">
              <Wallet className="h-4 w-4 text-emerald" /> Paper trade {info.label}
            </Link>
            <a href={tvChartUrl(symbol)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:text-ink">
              Open on TradingView <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
