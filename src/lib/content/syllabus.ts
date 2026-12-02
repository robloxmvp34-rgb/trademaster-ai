import type { LevelId } from "@/types/content";

export interface SyllabusEntry {
  id: string;
  level: LevelId;
  module: string;
  title: string;
}

export const LEVELS: { id: LevelId; name: string; tagline: string; color: string }[] = [
  { id: 1, name: "Trading Foundations", tagline: "Markets, candles, orders and the language of trading", color: "emerald" },
  { id: 2, name: "Technical Analysis", tagline: "Structure, levels, indicators and multi-timeframe reading", color: "electric" },
  { id: 3, name: "Smart Money Concepts & ICT", tagline: "Liquidity, imbalances, order blocks and session models", color: "violet" },
  { id: 4, name: "Advanced Trading", tagline: "Bias, confluence, statistics, testing and building a system", color: "amber" },
  { id: 5, name: "Trading Psychology", tagline: "Discipline, patience and a professional routine", color: "bear" },
];

const e = (level: LevelId, module: string, list: [string, string][]): SyllabusEntry[] =>
  list.map(([id, title]) => ({ id, level, module, title }));

export const SYLLABUS: SyllabusEntry[] = [
  ...e(1, "Markets & Mechanics", [
    ["l1-what-is-trading", "What trading is"],
    ["l1-markets", "Forex, stocks, indices, futures and crypto"],
    ["l1-order-types", "Market, limit and stop orders"],
    ["l1-bid-ask-spread", "Bid, ask and spread"],
    ["l1-sessions", "Trading sessions"],
  ]),
  ...e(1, "Reading Candles", [
    ["l1-candlestick-anatomy", "Candlestick anatomy"],
    ["l1-bull-bear-candles", "Bullish and bearish candles"],
    ["l1-timeframes", "Timeframes"],
  ]),
  ...e(1, "Units & Leverage", [
    ["l1-pips-points-ticks", "Pips, points and ticks"],
    ["l1-lot-sizes", "Lot sizes"],
    ["l1-leverage-margin", "Leverage and margin"],
  ]),
  ...e(1, "First Price Action", [
    ["l1-support-resistance", "Support and resistance"],
    ["l1-trends-consolidation", "Trends and consolidation"],
    ["l1-basic-risk", "Basic risk management"],
  ]),
  ...e(2, "Market Structure", [
    ["l2-market-structure", "Market structure"],
    ["l2-hh-hl", "Higher highs and higher lows"],
    ["l2-lh-ll", "Lower highs and lower lows"],
    ["l2-bos", "Break of structure (BOS)"],
    ["l2-choch", "Change of character (CHoCH)"],
    ["l2-mss", "Market structure shift (MSS)"],
  ]),
  ...e(2, "Levels & Zones", [
    ["l2-trendlines", "Trendlines"],
    ["l2-supply-demand", "Supply and demand"],
    ["l2-fibonacci", "Fibonacci retracements"],
    ["l2-chart-patterns", "Chart patterns"],
  ]),
  ...e(2, "Indicators & Context", [
    ["l2-volume", "Volume"],
    ["l2-moving-averages", "Moving averages"],
    ["l2-rsi", "RSI"],
    ["l2-vwap", "VWAP"],
    ["l2-mtf", "Multi-timeframe analysis"],
  ]),
  ...e(3, "Liquidity", [
    ["l3-bsl", "Buy-side liquidity"],
    ["l3-ssl", "Sell-side liquidity"],
    ["l3-equal-highs-lows", "Equal highs and equal lows"],
    ["l3-liquidity-sweeps", "Liquidity sweeps"],
    ["l3-liquidity-grabs", "Liquidity grabs"],
    ["l3-internal-external", "Internal and external liquidity"],
    ["l3-inducement", "Inducement"],
    ["l3-pdh-pdl", "Previous day highs and lows"],
    ["l3-pwh-pwl", "Previous week highs and lows"],
  ]),
  ...e(3, "Imbalances & Blocks", [
    ["l3-displacement", "Displacement"],
    ["l3-fvg", "Fair value gaps (FVG)"],
    ["l3-ifvg", "Inverse fair value gaps"],
    ["l3-imbalance", "Imbalances"],
    ["l3-liquidity-voids", "Liquidity voids"],
    ["l3-inefficiencies", "Market inefficiencies"],
    ["l3-order-blocks", "Order blocks"],
    ["l3-breaker-blocks", "Breaker blocks"],
    ["l3-mitigation-blocks", "Mitigation blocks"],
  ]),
  ...e(3, "Ranges, Time & Models", [
    ["l3-premium-discount", "Premium and discount zones"],
    ["l3-ote", "Optimal trade entry (OTE)"],
    ["l3-power-of-three", "Power of Three"],
    ["l3-amd", "Accumulation, manipulation and distribution"],
    ["l3-kill-zones", "ICT Kill Zones"],
    ["l3-london-ny", "London and New York sessions"],
    ["l3-smt", "SMT divergence"],
  ]),
  ...e(4, "Building a View", [
    ["l4-advanced-structure", "Advanced market structure"],
    ["l4-bias", "Developing directional bias"],
    ["l4-confluence", "Building trading confluence"],
    ["l4-execution-models", "Trade execution models"],
    ["l4-news-fundamentals", "Economic news and fundamentals"],
    ["l4-regimes", "Market regimes"],
    ["l4-volatility", "Volatility"],
  ]),
  ...e(4, "Evidence & Statistics", [
    ["l4-backtesting", "Backtesting"],
    ["l4-forward-testing", "Forward testing"],
    ["l4-expectancy", "Trading expectancy"],
    ["l4-probability", "Probability and statistics"],
    ["l4-drawdown", "Drawdown management"],
    ["l4-position-sizing", "Position sizing"],
    ["l4-trading-system", "Developing a personal trading system"],
  ]),
  ...e(5, "Emotions", [
    ["l5-fomo", "Fear of missing out"],
    ["l5-revenge", "Revenge trading"],
    ["l5-overtrading", "Overtrading"],
    ["l5-emotional", "Emotional decision-making"],
    ["l5-fear-of-losing", "Fear of losing"],
    ["l5-greed", "Greed"],
  ]),
  ...e(5, "The Professional Mindset", [
    ["l5-patience", "Patience"],
    ["l5-discipline", "Discipline"],
    ["l5-accepting-losses", "Accepting losses"],
    ["l5-consistency", "Maintaining consistency"],
    ["l5-routine", "Building a professional trading routine"],
  ]),
];

export const STRATEGY_IDS = [
  ["ict-silver-bullet", "ICT Silver Bullet"],
  ["ict-2022-model", "ICT 2022 Mentorship Model"],
  ["liquidity-sweep-reversal", "Liquidity sweep reversal"],
  ["order-block-retest", "Order block retest"],
  ["fvg-entry", "Fair value gap entry"],
  ["break-and-retest", "Break and retest"],
  ["supply-demand", "Supply and demand"],
  ["trend-continuation", "Trend continuation"],
  ["opening-range-breakout", "Opening range breakout"],
  ["london-breakout", "London breakout"],
  ["new-york-session", "New York session setups"],
  ["vwap-strategies", "VWAP strategies"],
  ["ma-pullback", "Moving average pullbacks"],
  ["fibonacci-retracement", "Fibonacci retracement"],
  ["support-resistance", "Support and resistance"],
  ["price-action", "Price action"],
  ["range-trading", "Range trading"],
  ["swing-trading", "Swing trading"],
  ["mean-reversion", "Mean reversion"],
] as const;
