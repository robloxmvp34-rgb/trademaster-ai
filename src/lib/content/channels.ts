import type { Channel } from "@/store/types";

export const ytSearch = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

/**
 * Educational sources to explore. These are listed as potential sources ONLY, not endorsements of
 * profitability or credibility. Links open a YouTube search for the educator, never a guessed
 * channel URL, so nothing here is fabricated.
 */
const seed: [string, string][] = [
  ["The Inner Circle Trader (ICT)", "Original ICT concepts: liquidity, FVGs, order blocks, kill zones, 2022 mentorship"],
  ["TTrades", "ICT-derived models, daily bias, fractal market structure"],
  ["Casper SMC", "Smart-money concepts explained for beginners"],
  ["Trader Tom", "UK index trading, price action and execution"],
  ["SMB Capital", "Proprietary-desk education: process, review, intraday stocks"],
  ["Rayner Teo", "Beginner-friendly price action, trend following, risk"],
  ["The Trading Channel", "Price-action fundamentals and structure"],
  ["Tradeciety", "Trading psychology, journaling, systematic price action"],
  ["Al Brooks", "Bar-by-bar price action reading"],
  ["Trader Dante", "Auction market theory, volume profile, swing trading"],
  ["UKspreadbetting", "UK-focused spread betting, risk and market context"],
];

export const DEFAULT_CHANNELS: Channel[] = seed.map(([name, focus], i) => ({ id: `default-${i}`, name, focus, url: ytSearch(name + " trading"), custom: false }));
