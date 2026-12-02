import { CONCEPTS, CONCEPT_MAP, STRATEGIES } from "@/lib/content";
import type { AppState } from "@/store/types";
import { computeStats } from "./stats";
import { conceptStatus, knowledgeLevel, masteryOf, quizAccuracy, chartAccuracy, predictionAccuracy, recommendation, weakConcepts, streak } from "./learning";

/** Compact, factual learner summary sent to the AI mentor (server-side) so it can personalise. */
export function learnerContext(s: AppState): string {
  const kl = knowledgeLevel(s);
  const weak = weakConcepts(s).slice(0, 6);
  const mastered = CONCEPTS.filter((c) => conceptStatus(s.concepts[c.id]) === "mastered").map((c) => c.title);
  const open = s.mistakes.filter((m) => !m.resolved).sort((a, b) => b.count - a.count).slice(0, 8);
  const paper = computeStats(s.journal.filter((t) => t.simulated && t.result !== "open").map((t) => ({ date: t.date, pnl: t.pnl, r: t.rMultiple, followedPlan: t.followedPlan })));
  const real = computeStats(s.journal.filter((t) => !t.simulated && t.result !== "open").map((t) => ({ date: t.date, pnl: t.pnl, r: t.rMultiple, followedPlan: t.followedPlan })));
  const recent = s.journal.slice(0, 5).map((t) => `${t.date.slice(0, 10)} ${t.simulated ? "paper" : "REAL"} ${t.instrument} ${t.direction} ${t.result} R=${t.rMultiple ?? "?"} risk=${t.riskPct}% plan=${t.followedPlan ? "followed" : "BROKEN"} emotion=${t.emotion || "-"} reason="${t.reason.slice(0, 80)}" mistakes=[${t.mistakes.join(", ")}]`);
  const q = quizAccuracy(s);
  const ch = chartAccuracy(s);
  const pr = predictionAccuracy(s);
  const pct = (x: number | null) => (x === null ? "n/a" : `${Math.round(x * 100)}%`);
  return [
    `Name: ${s.profile.name || "(not given)"}; currency ${s.profile.currency}; daily study plan ${s.profile.dailyMinutes} min; streak ${streak(s).current} days.`,
    `Knowledge level: ${kl.level} (${kl.title}). Concepts read: ${CONCEPTS.filter((c) => s.concepts[c.id]?.read).length}/${CONCEPTS.length}. Mastered: ${mastered.length ? mastered.join(", ") : "none yet"}.`,
    `Accuracy: quizzes ${pct(q.acc)} (${q.n}), chart identification ${pct(ch.acc)} (${ch.n}), direction predictions ${pct(pr.acc)} (${pr.n}).`,
    `Weak concepts (id, recent accuracy): ${weak.length ? weak.map((w) => `${w.concept.id} ${Math.round(w.stat.ewma * 100)}%`).join("; ") : "none flagged"}.`,
    `Recommended next: ${recommendation(s).concept.id} (${recommendation(s).reason}).`,
    `Open mistakes (most repeated first): ${open.length ? open.map((m) => `[${m.category}] ${m.title} ×${m.count}`).join(" | ") : "none"}.`,
    `Trading plan: account ${s.plan.accountSize}, risk/trade ${s.plan.riskPerTradePct}%, max daily loss ${s.plan.maxDailyLossPct}%, max trades/day ${s.plan.maxTradesPerDay}, min R:R ${s.plan.minRR}, focus strategies: ${s.plan.focusStrategies.map((id) => STRATEGIES.find((x) => x.id === id)?.name).join(", ") || "none chosen"}. Rules: ${s.plan.rules.join("; ") || "none written"}.`,
    `Paper trading: ${paper.count} closed trades, win rate ${pct(paper.count ? paper.winRate : null)}, expectancy ${paper.expectancyR?.toFixed(2) ?? "n/a"}R, rule adherence ${pct(paper.ruleAdherence)}. Real (manually logged): ${real.count} trades, expectancy ${real.expectancyR?.toFixed(2) ?? "n/a"}R, rule adherence ${pct(real.ruleAdherence)}.`,
    recent.length ? `Most recent journal entries:\n${recent.join("\n")}` : "No journal entries yet.",
    `Backtests: ${s.backtests.map((b) => `${b.name} (${b.split}, ${b.trades.length} trades)`).join("; ") || "none"}.`,
  ].join("\n");
}

const STOP = new Set("the a an and or of to in on for with is are what how why when does do i my me you it this that explain about can be vs versus".split(" "));

/** Offline mentor: transparent, rule-based replies from the academy content and the learner's data. */
export function offlineReply(s: AppState, input: string): string {
  const t = input.toLowerCase();
  if (/\b(should i (buy|sell|long|short)|signal|entry for|where will|price target|tomorrow|predict (btc|eur|gold|nas|price))/.test(t))
    return "I'm an educational mentor, not a signal service, so I won't tell you to buy or sell a live market or predict prices.\n\nWhat I *can* do is help you analyse it yourself:\n\n1. What is the higher-timeframe structure and where is the obvious liquidity?\n2. Which of your focus strategies applies, and does the setup meet **every** checklist item?\n3. Where is the idea invalidated, and what size keeps the loss within your plan?\n\nPractise exactly this process in [Find the trade](/practice?mode=trade).";
  if (/weak|improve|struggl|what should i (study|work)|focus on/.test(t)) {
    const w = weakConcepts(s).slice(0, 4);
    const rep = s.mistakes.filter((m) => !m.resolved && m.count >= 2).sort((a, b) => b.count - a.count).slice(0, 3);
    if (!w.length && !rep.length) {
      const r = recommendation(s);
      return `There isn't enough graded data yet to identify weaknesses reliably. Weak spots are flagged after at least 3 graded attempts on a concept.\n\nNext step: study **[${r.concept.title}](/academy/${r.concept.id})**, then take the [daily quiz](/challenges).`;
    }
    return [
      "**Your current weak spots**",
      ...w.map((x) => `- [${x.concept.title}](/academy/${x.concept.id}): ${Math.round(x.stat.ewma * 100)}% recent accuracy over ${x.stat.attempts} attempts`),
      rep.length ? "\n**Repeating mistakes: these need targeted practice**" : "",
      ...rep.map((m) => `- ${m.title} (×${m.count})`),
      "\n**Assignment:** run a [revision session](/mistakes), then 5 identification drills on your weakest concept in the [Chart Lab](/practice?mode=identify). Don't move on until you get two consecutive correct reviews.",
    ].join("\n");
  }
  if (/journal|my trades|review my|performance/.test(t)) {
    const paper = computeStats(s.journal.filter((x) => x.simulated && x.result !== "open").map((x) => ({ date: x.date, pnl: x.pnl, r: x.rMultiple, followedPlan: x.followedPlan })));
    if (!paper.count && !s.journal.length) return "Your journal is empty. Log simulated trades from the [Chart Lab](/practice?mode=trade) or [Market Replay](/replay), with honest reasons and emotions. Then I can look for patterns.";
    const emotions = new Map<string, number>();
    s.journal.forEach((x) => x.emotion && emotions.set(x.emotion, (emotions.get(x.emotion) ?? 0) + 1));
    const broken = s.journal.filter((x) => !x.followedPlan).length;
    return [
      `**Simulated trades:** ${paper.count} closed · win rate ${Math.round(paper.winRate * 100)}% · expectancy ${paper.expectancyR?.toFixed(2) ?? "n/a"}R · rule adherence ${paper.ruleAdherence === null ? "n/a" : Math.round(paper.ruleAdherence * 100) + "%"}`,
      paper.count < 30 ? `\n${paper.count} trades is too small a sample to judge your edge. Focus on process quality, not results.` : "",
      broken ? `\n**${broken} trade${broken > 1 ? "s" : ""} broke your plan.** That's the first thing to fix: profitable rule-breaking is still a problem.` : "",
      emotions.size ? `\nEmotions logged: ${[...emotions.entries()].map(([e, n]) => `${e} ×${n}`).join(", ")}. If FOMO, revenge or boredom appear, revisit [Fear of missing out](/academy/l5-fomo) and [Revenge trading](/academy/l5-revenge).` : "",
      "\nThe [Trading Journal](/journal) weekly review ranks your recurring mistakes.",
    ].join("\n");
  }
  if (/plan|rules|risk per trade|how much (should|to) risk/.test(t))
    return `Your plan currently risks **${s.plan.riskPerTradePct}%** per trade with a **${s.plan.maxDailyLossPct}%** daily loss limit and a minimum R:R of **${s.plan.minRR}**. Focus strategies: ${s.plan.focusStrategies.length ? s.plan.focusStrategies.map((id) => STRATEGIES.find((x) => x.id === id)?.name).join(", ") : "**none yet**. Pick one or two in the [Strategy Library](/strategies)"}.\n\nA solid plan also has written entry rules, explicit no-trade conditions and a review routine. Build it in the [plan builder](/risk). Never raise risk to recover losses.`;
  const strat = STRATEGIES.filter((x) => t.includes(x.name.toLowerCase()) || t.includes(x.id.replace(/-/g, " ")));
  if (strat.length >= 2 && /compare|vs|versus|difference/.test(t)) {
    const [a, b] = strat;
    const row = (k: keyof typeof a.traits) => `| ${k} | ${a.traits[k]} | ${b.traits[k]} |`;
    return `**${a.name} vs ${b.name}** (qualitative 1–5 traits, not performance):\n\n| Trait | ${a.name} | ${b.name} |\n|---|---|---|\n${row("complexity")}\n${row("frequency")}\n${row("screenTime")}\n${row("discretion")}\n${row("newsSensitivity")}\n\n**${a.name}** suits ${a.conditions.slice(0, 2).join("; ")}. **${b.name}** suits ${b.conditions.slice(0, 2).join("; ")}.\n\nNeither has verified win-rate statistics. Choose the one whose conditions match your schedule, then [backtest it](/backtesting).`;
  }
  // concept lookup
  const words = t.split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));
  const scored = CONCEPTS.map((c) => {
    const hay = `${c.title} ${c.keyTerms.map((k) => k.term).join(" ")} ${c.short}`.toLowerCase();
    const title = c.title.toLowerCase();
    let sc = 0;
    for (const w of words) {
      if (title.includes(w)) sc += 3;
      else if (hay.includes(w)) sc += 1;
    }
    if (t.includes(title)) sc += 6;
    return { c, sc };
  })
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc);
  const hit = scored[0];
  if (hit && hit.sc >= 2) {
    const c = hit.c;
    const deep = /advanced|deeper|more detail|nuance/.test(t);
    const m = masteryOf(s.concepts[c.id]);
    return [
      `## ${c.title}`,
      (deep ? c.advanced : c.beginner).join("\n\n"),
      `\n**How to identify it**\n${c.identify.slice(0, 3).map((x) => `- ${x}`).join("\n")}`,
      `\n**When it may fail**\n${c.fails.slice(0, 3).map((x) => `- ${x}`).join("\n")}`,
      c.frameworkNote ? "\n_SMC/ICT terminology varies between educators. Treat this as a framework, not a guarantee._" : "",
      `\nYour mastery: **${m}%**. Next: read the [full lesson](/academy/${c.id}) with annotated charts, then test yourself with the lesson quiz.`,
      scored[1] && scored[1].sc >= 2 ? `\nRelated: [${scored[1].c.title}](/academy/${scored[1].c.id})` : "",
    ].join("\n");
  }
  if (/quiz|test me/.test(t)) {
    const r = recommendation(s);
    return `Start an adaptive quiz in [Daily Challenges](/challenges): it prioritises spaced-repetition reviews and your weakest concepts. Or take the lesson quiz for **[${r.concept.title}](/academy/${r.concept.id})**.`;
  }
  return `I couldn't match that to a specific topic. In offline mode I can:\n\n- explain any academy concept (e.g. *"explain fair value gaps"*)\n- show your weak spots (*"what should I work on?"*)\n- review your journal (*"review my trades"*)\n- summarise your trading plan\n- compare two strategies (*"compare London breakout vs opening range breakout"*)\n\nFor open-ended questions, chart-screenshot analysis and personalised quizzes, configure the AI mentor (set \`ANTHROPIC_API_KEY\` on the server).`;
}

export const conceptTitle = (id: string) => CONCEPT_MAP.get(id)?.title ?? id;
