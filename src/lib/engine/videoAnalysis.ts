import { CONCEPTS } from "@/lib/content";
import type { VideoItem } from "@/store/types";

/**
 * Offline, transparent keyword analysis of a user-supplied transcript.
 * It does NOT summarise: it only reports which academy concepts and terms the transcript mentions,
 * and how often, plus any timestamps literally present in the text.
 */
const ALIASES: Record<string, string[]> = {
  "l3-fvg": ["fair value gap", "fvg", "imbalance"],
  "l3-order-blocks": ["order block", "orderblock"],
  "l3-breaker-blocks": ["breaker"],
  "l3-liquidity-sweeps": ["liquidity sweep", "swept", "stop hunt", "stop run"],
  "l3-bsl": ["buy-side liquidity", "buy side liquidity", "buyside liquidity", "bsl"],
  "l3-ssl": ["sell-side liquidity", "sell side liquidity", "sellside liquidity", "ssl"],
  "l2-bos": ["break of structure", "bos"],
  "l2-choch": ["change of character", "choch", "choc"],
  "l2-mss": ["market structure shift", "mss"],
  "l3-ote": ["optimal trade entry", "ote"],
  "l3-premium-discount": ["premium", "discount", "equilibrium"],
  "l3-kill-zones": ["kill zone", "killzone"],
  "l3-power-of-three": ["power of three", "po3", "judas swing"],
  "l3-amd": ["accumulation", "manipulation", "distribution"],
  "l3-smt": ["smt", "smart money technique", "divergence between"],
  "l3-displacement": ["displacement"],
  "l3-inducement": ["inducement", "idm"],
  "l3-pdh-pdl": ["previous day high", "previous day low", "pdh", "pdl"],
  "l2-fibonacci": ["fibonacci", "fib", "retracement"],
  "l2-vwap": ["vwap"],
  "l2-rsi": ["rsi", "relative strength"],
  "l2-moving-averages": ["moving average", "ema", "sma"],
  "l2-supply-demand": ["supply zone", "demand zone", "supply and demand"],
  "l1-support-resistance": ["support", "resistance"],
  "l4-backtesting": ["backtest"],
  "l4-expectancy": ["expectancy"],
  "l4-position-sizing": ["position size", "position sizing", "lot size"],
  "l4-drawdown": ["drawdown"],
  "l5-fomo": ["fomo", "fear of missing out"],
  "l5-revenge": ["revenge"],
  "l5-overtrading": ["overtrading", "over trading", "overtrade"],
  "l5-discipline": ["discipline"],
  "l5-patience": ["patience", "patient"],
};

export function keywordAnalysis(transcript: string): NonNullable<VideoItem["material"]> & { conceptIds: string[] } {
  const t = ` ${transcript.toLowerCase().replace(/\s+/g, " ")} `;
  const count = (term: string) => {
    const re = new RegExp(`[^a-z0-9]${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^a-z0-9]`, "g");
    return (t.match(re) ?? []).length;
  };
  const hits = CONCEPTS.map((c) => {
    const terms = [c.title.toLowerCase(), ...(ALIASES[c.id] ?? []), ...c.keyTerms.map((k) => k.term.toLowerCase()).filter((x) => x.length > 4)];
    const n = [...new Set(terms)].reduce((a, term) => a + count(term), 0);
    return { c, n };
  })
    .filter((h) => h.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);
  const ts = [...transcript.matchAll(/(?:^|\s|\[|\()((?:\d{1,2}:)?\d{1,2}:\d{2})(?:\]|\))?\s*[-–:]?\s*([^\n]{4,80})/g)].slice(0, 15).map((m) => ({ t: m[1], label: m[2].trim() }));
  const terms = hits.flatMap((h) => h.c.keyTerms.slice(0, 2));
  return {
    generatedBy: "keyword-analysis",
    generatedAt: new Date().toISOString(),
    keyLessons: hits.map((h) => `Mentions “${h.c.title}” about ${h.n} time${h.n === 1 ? "" : "s"}`),
    terms,
    timestamps: ts,
    conceptIds: hits.map((h) => h.c.id),
    caveat:
      "Keyword analysis only: this lists academy concepts the transcript mentions and how often. It is not a summary of what the speaker said, and the definitions shown are the academy's, not the creator's. Configure the AI mentor to generate a transcript-grounded summary.",
  };
}
