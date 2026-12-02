import type { QuizQuestion } from "@/types/content";

/**
 * Freshly generated numeric risk-management questions, so calculation practice never runs out
 * and answers can't be memorised. Each one carries its full working.
 */
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const r2 = (x: number) => Math.round(x * 100) / 100;

export function generateRiskQuestion(): QuizQuestion {
  const kind = pick(["position", "breakeven", "recovery", "expectancy", "rr", "pipvalue"]);
  const id = `gen-${kind}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const base = { id, type: "calc" as const, options: [], answer: -1, difficulty: 2 as const };
  switch (kind) {
    case "position": {
      const acct = pick([2000, 5000, 10000, 25000]);
      const risk = pick([0.5, 1, 1.5]);
      const stop = pick([10, 15, 20, 25, 30, 40]);
      const lots = (acct * (risk / 100)) / (stop * 10);
      return { ...base, conceptId: "l4-position-sizing", prompt: `Account £${acct.toLocaleString()}, risk ${risk}% per trade, stop ${stop} pips on a pair where 1 standard lot = £10 per pip (assume a GBP-denominated value). What position size in standard lots?`, numericAnswer: r2(lots), tolerance: 0.01, unit: "lots", explanation: `Risk amount = £${acct} × ${risk}% = £${r2(acct * risk / 100)}. Risk per lot = ${stop} pips × £10 = £${stop * 10}. Size = £${r2(acct * risk / 100)} ÷ £${stop * 10} = ${r2(lots)} lots. Sizing from the stop distance keeps the money at risk constant whatever the setup.` };
    }
    case "breakeven": {
      const rr = pick([1, 1.5, 2, 2.5, 3, 4]);
      const be = 100 / (1 + rr);
      return { ...base, conceptId: "l4-expectancy", prompt: `With a fixed reward-to-risk of 1:${rr} (and no costs), what win rate is needed just to break even?`, numericAnswer: r2(be), tolerance: 0.5, unit: "%", explanation: `Break-even win rate = 1 ÷ (1 + R) = 1 ÷ (1 + ${rr}) = ${r2(be)}%. Costs push the real break-even higher, and a higher R:R usually means a lower hit rate.` };
    }
    case "recovery": {
      const dd = pick([5, 10, 15, 20, 25, 30, 40, 50]);
      const rec = (dd / (100 - dd)) * 100;
      return { ...base, conceptId: "l4-drawdown", prompt: `An account falls ${dd}% from its peak. What percentage gain is needed to get back to the peak?`, numericAnswer: r2(rec), tolerance: 0.5, unit: "%", explanation: `Required gain = d ÷ (1 − d) = ${dd / 100} ÷ ${r2(1 - dd / 100)} = ${r2(rec)}%. Losses compound against you, which is why capital preservation comes first. Never increase risk to "win it back".` };
    }
    case "expectancy": {
      const p = pick([35, 40, 45, 50, 55]);
      const w = pick([1.5, 2, 2.5, 3]);
      const e = (p / 100) * w - (1 - p / 100) * 1;
      return { ...base, conceptId: "l4-expectancy", prompt: `A strategy wins ${p}% of trades with an average win of ${w}R and an average loss of 1R. What is the expectancy per trade, in R?`, numericAnswer: r2(e), tolerance: 0.02, unit: "R", explanation: `E = p × avgWin − (1 − p) × avgLoss = ${p / 100} × ${w} − ${r2(1 - p / 100)} × 1 = ${r2(e)}R. Remember: an estimate like this from a small sample is very uncertain.` };
    }
    case "rr": {
      const entry = pick([1.085, 1.2645, 1.3])
      const stopP = pick([15, 20, 25]);
      const tpP = pick([30, 40, 50, 60]);
      return { ...base, conceptId: "l1-basic-risk", prompt: `Long at ${entry.toFixed(4)}, stop at ${(entry - stopP / 10000).toFixed(4)}, target at ${(entry + tpP / 10000).toFixed(4)}. What is the reward-to-risk ratio (reward ÷ risk)?`, numericAnswer: r2(tpP / stopP), tolerance: 0.05, unit: ":1", explanation: `Risk = ${stopP} pips, reward = ${tpP} pips. R:R = ${tpP} ÷ ${stopP} = ${r2(tpP / stopP)}.` };
    }
    default: {
      const lots = pick([0.1, 0.25, 0.5, 1, 2]);
      return { ...base, conceptId: "l1-lot-sizes", prompt: `On EURUSD (USD account), one standard lot is worth about $10 per pip. What is the pip value of ${lots} lots?`, numericAnswer: r2(lots * 10), tolerance: 0.01, unit: "$/pip", explanation: `Pip value scales linearly with size: ${lots} × $10 = $${r2(lots * 10)} per pip.` };
    }
  }
}
