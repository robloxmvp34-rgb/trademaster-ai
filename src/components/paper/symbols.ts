import { toLiveSymbol } from "@/lib/market/livePrices";

export interface SymbolInfo {
  tv: string; // TradingView symbol
  label: string; // short display name
  name: string; // long display name
  group: "Forex" | "Indices" | "Crypto" | "Stocks" | "Custom";
  decimals: number;
}

export const SYMBOL_GROUPS: { group: SymbolInfo["group"]; items: SymbolInfo[] }[] = [
  {
    group: "Forex",
    items: [
      { tv: "FX:EURUSD", label: "EURUSD", name: "Euro / US Dollar", group: "Forex", decimals: 5 },
      { tv: "FX:GBPUSD", label: "GBPUSD", name: "Pound / US Dollar", group: "Forex", decimals: 5 },
      { tv: "FX:USDJPY", label: "USDJPY", name: "US Dollar / Yen", group: "Forex", decimals: 3 },
      { tv: "OANDA:XAUUSD", label: "XAUUSD", name: "Gold spot", group: "Forex", decimals: 2 },
    ],
  },
  {
    group: "Indices",
    items: [
      { tv: "CAPITALCOM:US100", label: "US100", name: "Nasdaq 100 (CFD)", group: "Indices", decimals: 1 },
      { tv: "CAPITALCOM:US500", label: "US500", name: "S&P 500 (CFD)", group: "Indices", decimals: 1 },
      { tv: "CAPITALCOM:UK100", label: "UK100", name: "FTSE 100 (CFD)", group: "Indices", decimals: 1 },
      { tv: "CAPITALCOM:DE40", label: "DE40", name: "DAX 40 (CFD)", group: "Indices", decimals: 1 },
    ],
  },
  {
    group: "Crypto",
    items: [
      { tv: "BINANCE:BTCUSDT", label: "BTCUSDT", name: "Bitcoin / Tether", group: "Crypto", decimals: 2 },
      { tv: "BINANCE:ETHUSDT", label: "ETHUSDT", name: "Ether / Tether", group: "Crypto", decimals: 2 },
      { tv: "BINANCE:SOLUSDT", label: "SOLUSDT", name: "Solana / Tether", group: "Crypto", decimals: 2 },
      { tv: "BINANCE:BNBUSDT", label: "BNBUSDT", name: "BNB / Tether", group: "Crypto", decimals: 2 },
      { tv: "BINANCE:XRPUSDT", label: "XRPUSDT", name: "XRP / Tether", group: "Crypto", decimals: 4 },
      { tv: "BINANCE:ADAUSDT", label: "ADAUSDT", name: "Cardano / Tether", group: "Crypto", decimals: 4 },
      { tv: "BINANCE:DOGEUSDT", label: "DOGEUSDT", name: "Dogecoin / Tether", group: "Crypto", decimals: 5 },
    ],
  },
  {
    group: "Stocks",
    items: [
      { tv: "NASDAQ:AAPL", label: "AAPL", name: "Apple", group: "Stocks", decimals: 2 },
      { tv: "NASDAQ:NVDA", label: "NVDA", name: "NVIDIA", group: "Stocks", decimals: 2 },
      { tv: "NASDAQ:TSLA", label: "TSLA", name: "Tesla", group: "Stocks", decimals: 2 },
    ],
  },
];

/** Quick-pick chips on /charts (a shorter list than the paper-trading picker). */
export const CHART_PICKS: { group: string; items: SymbolInfo[] }[] = SYMBOL_GROUPS.map((g) => ({ group: g.group, items: g.group === "Crypto" ? g.items.slice(0, 3) : g.items }));

export const ALL_SYMBOLS = SYMBOL_GROUPS.flatMap((g) => g.items);

const TV_RE = /^[A-Z0-9_.!-]{1,20}(:[A-Z0-9_.!-]{1,30})?$/;
/** Accept only well-formed TradingView symbols from URLs / user input. */
export function cleanTvSymbol(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim().toUpperCase();
  return TV_RE.test(s) ? s : null;
}

export function symbolInfo(tv: string): SymbolInfo {
  const known = ALL_SYMBOLS.find((s) => s.tv === tv);
  if (known) return known;
  const label = tv.split(":").pop() ?? tv;
  const live = toLiveSymbol(tv);
  return { tv, label, name: tv, group: live ? "Crypto" : "Custom", decimals: live ? 2 : 5 };
}

/** Sensible price formatting: up to the symbol's decimals, trimmed trailing zeros kept for alignment. */
export function fmtPrice(x: number | null | undefined, decimals = 5) {
  if (x === null || x === undefined || !Number.isFinite(x)) return "—";
  const d = Math.abs(x) >= 1000 ? Math.min(decimals, 2) : decimals;
  return x.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
}

/** Decimals to show for an arbitrary symbol label (positions store the bare label). */
export function decimalsFor(symbol: string) {
  const known = ALL_SYMBOLS.find((s) => s.label === symbol || s.tv === symbol);
  return known?.decimals ?? 5;
}

export const INTERVALS = [
  { id: "1", label: "1m" },
  { id: "5", label: "5m" },
  { id: "15", label: "15m" },
  { id: "60", label: "1H" },
  { id: "240", label: "4H" },
  { id: "D", label: "1D" },
] as const;
export type IntervalId = (typeof INTERVALS)[number]["id"];

export function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
export function writeLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / quota): ignore */
  }
}
