"use client";

import type { JournalTrade } from "@/store/types";
import { STRATEGY_MAP } from "@/lib/content";
import { cn } from "@/components/ui";

export const SESSIONS = ["Asian", "London", "New York", "Other"] as const;

export const EMOTIONS = ["calm", "confident", "anxious", "FOMO", "revenge", "bored", "tired", "euphoric"] as const;
/** Emotional states that tend to degrade decision quality. */
export const RISKY_EMOTIONS = new Set(["anxious", "FOMO", "revenge", "bored", "tired", "euphoric"]);

export const MISTAKES = [
  "entered too early",
  "chased price",
  "ignored liquidity",
  "against structure",
  "poor stop placement",
  "excessive risk",
  "traded during news",
  "forced trade",
  "moved stop",
  "closed early",
] as const;

type Practice = { href: string; label: string };
const TRADE: Practice = { href: "/practice?mode=trade", label: "Trade-planning drill" };
const MISTAKE: Practice = { href: "/practice?mode=mistake", label: "Mistake-spotting drill" };
const RISK: Practice = { href: "/risk", label: "Position-size calculator" };

/** Each recurring problem maps to a lesson that exists in the syllabus and a practical exercise. */
export const REMEDY: Record<string, { conceptId: string; practice: Practice; why: string }> = {
  "entered too early": { conceptId: "l4-execution-models", practice: TRADE, why: "Define the exact trigger before price reaches your zone." },
  "chased price": { conceptId: "l5-fomo", practice: MISTAKE, why: "If the entry has gone, the trade has gone. Wait for the next one." },
  "ignored liquidity": { conceptId: "l3-liquidity-sweeps", practice: TRADE, why: "Mark the obvious highs and lows before you plan an entry." },
  "against structure": { conceptId: "l2-market-structure", practice: TRADE, why: "Write the higher-timeframe bias down before looking for entries." },
  "poor stop placement": { conceptId: "l1-basic-risk", practice: RISK, why: "Place the stop where the idea is invalid, then size the position from it." },
  "excessive risk": { conceptId: "l4-position-sizing", practice: RISK, why: "Calculate size from your plan's risk % before every order." },
  "traded during news": { conceptId: "l4-news-fundamentals", practice: MISTAKE, why: "Check the calendar at the start of each session." },
  "forced trade": { conceptId: "l5-patience", practice: MISTAKE, why: "No valid setup is a valid outcome. Log a no-trade day instead." },
  "moved stop": { conceptId: "l5-discipline", practice: MISTAKE, why: "Once placed, the stop only moves to reduce risk, never to add it." },
  "closed early": { conceptId: "l5-fear-of-losing", practice: TRADE, why: "Pre-commit to management rules and let the plan play out." },
  "outside plan": { conceptId: "l5-discipline", practice: MISTAKE, why: "Re-read your plan before the session and tick the checklist." },
  "emotion: FOMO": { conceptId: "l5-fomo", practice: MISTAKE, why: "Name the feeling, step away for five minutes, then re-check the rules." },
  "emotion: revenge": { conceptId: "l5-revenge", practice: MISTAKE, why: "After a loss, stop for the session or until the cool-down ends." },
  "emotion: anxious": { conceptId: "l5-fear-of-losing", practice: RISK, why: "Anxiety often means the size is too big. Reduce risk until it feels boring." },
  "emotion: bored": { conceptId: "l5-overtrading", practice: MISTAKE, why: "Boredom trades rarely meet the checklist. Cap trades per day." },
  "emotion: tired": { conceptId: "l5-routine", practice: MISTAKE, why: "Add a fatigue check to your pre-session routine." },
  "emotion: euphoric": { conceptId: "l5-greed", practice: RISK, why: "After a big win, keep the next trade at normal size." },
};

export const strategyLabel = (id: string) => STRATEGY_MAP.get(id)?.name ?? (id || "Unspecified");

/** Signed risk per unit, target reward and realised R-multiple. */
export function tradeMaths(direction: "long" | "short", entry: number, stop: number, target: number, exit: number | null) {
  const risk = Math.abs(entry - stop);
  const valid = Number.isFinite(entry) && Number.isFinite(stop) && risk > 0;
  const dir = direction === "long" ? 1 : -1;
  const stopOnCorrectSide = valid && (stop - entry) * dir < 0;
  const rr = valid && Number.isFinite(target) && target !== 0 ? Math.abs(target - entry) / risk : null;
  const rMultiple = valid && exit !== null && Number.isFinite(exit) ? ((exit - entry) * dir) / risk : null;
  return { risk, valid, stopOnCorrectSide, rr, rMultiple };
}

export function resultFromR(r: number | null): JournalTrade["result"] {
  if (r === null) return "open";
  if (r > 0.05) return "win";
  if (r < -0.05) return "loss";
  return "breakeven";
}

export const RESULT_TONE: Record<JournalTrade["result"], "emerald" | "bear" | "muted" | "electric"> = { win: "emerald", loss: "bear", breakeven: "muted", open: "electric" };

/** Resize an image file on a canvas to max 1280px and re-encode as JPEG (quality 0.7). */
export function compressImage(file: File, max = 1280, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error("Canvas is not available in this browser."));
      }
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That image could not be read."));
    };
    img.src = url;
  });
}

/** Approximate size of a data URL in kilobytes. */
export const dataUrlKb = (d?: string) => (d ? Math.round((d.length * 0.75) / 1024) : 0);

export function Chip({ active, onClick, children, tone = "emerald", className }: { active: boolean; onClick: () => void; children: React.ReactNode; tone?: "emerald" | "bear" | "electric" | "amber"; className?: string }) {
  const on = { emerald: "border-emerald/50 bg-emerald/10 text-emerald", bear: "border-bear/50 bg-bear/10 text-bear", electric: "border-electric/50 bg-electric/10 text-electric", amber: "border-amber/50 bg-amber/10 text-amber" }[tone];
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn("rounded-full border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", active ? on : "border-line bg-panel-2 text-muted hover:border-faint/60 hover:text-ink", className)}>
      {children}
    </button>
  );
}

export const fmtR = (r: number | null | undefined, d = 2) => (r === null || r === undefined || !Number.isFinite(r) ? "—" : `${r > 0 ? "+" : ""}${r.toFixed(d)}R`);
export const fmtNum = (x: number) => (Number.isFinite(x) ? (Math.abs(x) >= 1000 ? x.toLocaleString("en-GB", { maximumFractionDigits: 2 }) : String(+x.toPrecision(8))) : "—");
