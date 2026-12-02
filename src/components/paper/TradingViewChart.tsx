"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Hand, Lock, Maximize2, Minimize2, RefreshCw, WifiOff } from "lucide-react";
import { Button, cn, Skeleton } from "@/components/ui";

export const TV_SCRIPT = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";

export const tvChartUrl = (symbol: string) => `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`;

/**
 * TradingView's free "Advanced Real-Time Chart" widget. The widget is re-created whenever the
 * symbol, interval, theme or time zone change and fully removed on unmount. If the script cannot
 * load (offline / blocked), a friendly fallback links to the chart on tradingview.com.
 *
 * On touch devices the chart starts "locked" behind a transparent shield so a finger swipe scrolls
 * the page instead of panning the chart; one tap unlocks it.
 */
export function TradingViewChart({
  symbol,
  interval,
  theme,
  timezone = "Europe/London",
  className,
  heightClass = "h-[60vh] min-h-[360px] lg:h-[70vh]",
  toolbar,
}: {
  symbol: string;
  interval: string;
  theme: "dark" | "light";
  timezone?: string;
  className?: string;
  heightClass?: string;
  toolbar?: React.ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [retry, setRetry] = useState(0);
  const [full, setFull] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    try {
      setCoarse(window.matchMedia("(pointer: coarse)").matches);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    setState("loading");
    el.innerHTML = "";
    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    widget.style.height = "100%";
    widget.style.width = "100%";
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = TV_SCRIPT;
    script.async = true;
    script.text = JSON.stringify({
      autosize: true,
      symbol,
      interval,
      timezone,
      theme,
      style: "1",
      locale: "en",
      allow_symbol_change: true,
      withdateranges: true,
      hide_side_toolbar: false,
      details: false,
      calendar: false,
      support_host: "https://www.tradingview.com",
      backgroundColor: theme === "dark" ? "rgba(17, 19, 23, 1)" : "rgba(255, 255, 255, 1)",
      gridColor: theme === "dark" ? "rgba(38, 42, 50, 0.5)" : "rgba(223, 227, 233, 0.6)",
    });
    let done = false;
    script.onerror = () => {
      done = true;
      setState("failed");
    };
    el.appendChild(widget);
    el.appendChild(script);
    const started = Date.now();
    const poll = setInterval(() => {
      if (done) return clearInterval(poll);
      if (el.querySelector("iframe")) {
        done = true;
        clearInterval(poll);
        setState("ready");
      } else if (Date.now() - started > 12000) {
        done = true;
        clearInterval(poll);
        setState("failed");
      }
    }, 250);
    return () => {
      done = true;
      clearInterval(poll);
      el.innerHTML = "";
    };
  }, [symbol, interval, theme, timezone, retry]);

  // fullscreen: Escape exits, page behind does not scroll
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const h = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", h);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", h);
    };
  }, [full]);

  const shield = coarse && !unlocked && !full && state === "ready";

  return (
    <div className={cn(full ? "fixed inset-0 z-[75] flex flex-col bg-bg p-2 sm:p-4" : "relative", className)}>
      <div className={cn("card relative flex flex-col overflow-hidden", full ? "h-full" : heightClass)}>
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <div className="min-w-0 flex-1">{toolbar}</div>
          {coarse && unlocked && !full && (
            <Button size="sm" variant="ghost" onClick={() => setUnlocked(false)} aria-label="Lock chart so swiping scrolls the page">
              <Lock className="h-3.5 w-3.5" /> Lock
            </Button>
          )}
          <Button size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={() => setFull((f) => !f)} aria-label={full ? "Exit full screen" : "Full screen chart"} aria-pressed={full}>
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>

        <div className="relative min-h-0 flex-1">
          <div ref={host} className={cn("tradingview-widget-container absolute inset-0", state === "failed" && "invisible")} />
          {state === "loading" && (
            <div className="pointer-events-none absolute inset-0 p-3">
              <Skeleton className="h-full w-full" />
              <div className="absolute inset-0 flex items-center justify-center text-xs text-muted">Loading TradingView chart…</div>
            </div>
          )}
          {state === "failed" && (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl border border-line bg-panel-2/70 p-6 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber/10 text-amber">
                  <WifiOff className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold">The TradingView chart couldn't load</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">You may be offline, or a content blocker may be stopping TradingView's script. You can still open the same chart on tradingview.com.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <a href={tvChartUrl(symbol)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-electric px-4 text-sm font-medium text-white hover:brightness-110">
                    Open {symbol} on TradingView <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <Button variant="outline" className="h-10" onClick={() => setRetry((r) => r + 1)}>
                    <RefreshCw className="h-3.5 w-3.5" /> Try again
                  </Button>
                </div>
              </div>
            </div>
          )}
          {shield && (
            <button type="button" onClick={() => setUnlocked(true)} className="absolute inset-0 z-10 flex items-end justify-center bg-transparent pb-5" aria-label="Tap to interact with the chart">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/90 px-4 py-2 text-xs font-medium text-ink shadow-card backdrop-blur">
                <Hand className="h-3.5 w-3.5 text-electric" /> Tap to use chart · swipe to scroll
              </span>
            </button>
          )}
        </div>

        <div className="tradingview-widget-copyright flex items-center justify-between gap-2 border-t border-line px-3 py-1.5 text-[11px] text-faint">
          <a href="https://www.tradingview.com/" rel="noopener nofollow noreferrer" target="_blank" className="text-electric hover:underline">
            Track all markets on TradingView
          </a>
          <span className="truncate">Chart data by TradingView</span>
        </div>
      </div>
    </div>
  );
}
