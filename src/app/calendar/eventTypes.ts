/**
 * Educational descriptions of recurring high-impact release TYPES.
 * These are NOT scheduled events: no dates here are real. Typical cadences are given
 * only as orientation and must be verified on the official source before relying on them.
 */
export interface EventType {
  id: string;
  name: string;
  region: "US" | "UK" | "EU" | "Global";
  /** Typical release clock time in its home zone, if one applies. */
  typical?: { tz: string; h: number; m: number; label: string };
  cadence: string;
  source: string;
  why: string;
  surprise: string;
  effects: string[];
}

export const EVENT_TYPES: EventType[] = [
  {
    id: "us-cpi",
    name: "US CPI (inflation)",
    region: "US",
    typical: { tz: "America/New_York", h: 8, m: 30, label: "08:30 New York" },
    cadence: "Monthly, typically around the middle of the month.",
    source: "U.S. Bureau of Labor Statistics (bls.gov) release schedule",
    why: "Inflation drives Federal Reserve policy. A hotter-than-expected print raises the odds of higher-for-longer rates, which moves the US dollar, Treasury yields and equity indices.",
    surprise: "Markets react to headline and core CPI versus the consensus forecast, month-on-month and year-on-year. Core (excluding food and energy) often matters more.",
    effects: ["USD pairs, gold and US index futures can move several average ranges in seconds", "Spreads widen sharply around the release", "Initial spike often reverses once the detail is digested (whipsaw)"],
  },
  {
    id: "nfp",
    name: "US Non-Farm Payrolls",
    region: "US",
    typical: { tz: "America/New_York", h: 8, m: 30, label: "08:30 New York" },
    cadence: "Monthly, usually the first Friday of the month (it can shift around holidays).",
    source: "U.S. Bureau of Labor Statistics Employment Situation schedule",
    why: "Jobs growth, the unemployment rate and average hourly earnings feed directly into the Fed's view of the economy and wage-driven inflation.",
    surprise: "Traders compare the headline jobs number with the forecast, but revisions to prior months and wage growth can override the headline.",
    effects: ["Very high volatility in USD, gold and indices for the first minutes", "Liquidity thins just before the release; slippage on stops is common", "Conflicting components (strong jobs, weak wages) produce fast two-way moves"],
  },
  {
    id: "fomc",
    name: "FOMC rate decision",
    region: "US",
    typical: { tz: "America/New_York", h: 14, m: 0, label: "14:00 New York (press conference 14:30)" },
    cadence: "Eight scheduled meetings a year; some include updated economic projections (the 'dot plot').",
    source: "federalreserve.gov FOMC meeting calendar",
    why: "Sets the federal funds rate, the anchor for global borrowing costs and the US dollar.",
    surprise: "The decision is usually priced in; the market reacts to the statement wording, the projections and the tone of the press conference.",
    effects: ["Two or more volatility bursts: statement, then press conference", "Moves can extend into the following Asian session", "Trading the first reaction is notoriously unreliable"],
  },
  {
    id: "boe",
    name: "Bank of England rate decision",
    region: "UK",
    typical: { tz: "Europe/London", h: 12, m: 0, label: "12:00 London" },
    cadence: "Eight scheduled Monetary Policy Committee announcements a year, usually on a Thursday.",
    source: "bankofengland.co.uk MPC dates",
    why: "Sets Bank Rate, which drives sterling, gilt yields and UK mortgage pricing.",
    surprise: "The vote split (how many members voted for each option) and guidance in the minutes can matter more than the decision itself.",
    effects: ["GBP pairs and FTSE futures react; GBP/USD and EUR/GBP most directly", "Spreads widen at 12:00 UK", "Repricing of future rate expectations can trend for hours"],
  },
  {
    id: "ecb",
    name: "ECB rate decision",
    region: "EU",
    typical: { tz: "Europe/Berlin", h: 14, m: 15, label: "14:15 Frankfurt (press conference 14:45)" },
    cadence: "Roughly every six weeks, eight monetary policy meetings a year.",
    source: "ecb.europa.eu meeting calendar",
    why: "Sets euro-area policy rates; drives the euro, Bund yields and European indices.",
    surprise: "Markets focus on the statement, staff projections and the President's answers at the press conference.",
    effects: ["EUR pairs move at the decision and again during the press conference", "Liquidity in DAX/Euro Stoxx futures can thin around the release", "Headlines during the Q&A can trigger sudden spikes"],
  },
  {
    id: "uk-cpi",
    name: "UK CPI (inflation)",
    region: "UK",
    typical: { tz: "Europe/London", h: 7, m: 0, label: "07:00 London" },
    cadence: "Monthly, usually mid-month on a Wednesday.",
    source: "Office for National Statistics (ons.gov.uk) release calendar",
    why: "UK inflation drives expectations for Bank of England policy and therefore sterling.",
    surprise: "Headline, core and services inflation versus forecast. Services CPI is watched closely by the MPC.",
    effects: ["Released before the London open, so the reaction happens in thin pre-market liquidity", "GBP gaps are possible", "Often sets the tone for sterling for the day"],
  },
  {
    id: "us-gdp",
    name: "US GDP",
    region: "US",
    typical: { tz: "America/New_York", h: 8, m: 30, label: "08:30 New York" },
    cadence: "Quarterly advance estimate, followed by second and third estimates in later months.",
    source: "U.S. Bureau of Economic Analysis (bea.gov) release schedule",
    why: "The broadest measure of economic growth; affects recession and rate expectations.",
    surprise: "The advance estimate moves markets most; revisions usually matter less. The price index inside the report also matters for inflation.",
    effects: ["Usually smaller reactions than CPI or NFP", "Can coincide with other 08:30 releases, compounding volatility", "USD and index futures most affected"],
  },
  {
    id: "us-retail",
    name: "US Retail Sales",
    region: "US",
    typical: { tz: "America/New_York", h: 8, m: 30, label: "08:30 New York" },
    cadence: "Monthly, typically mid-month.",
    source: "U.S. Census Bureau economic indicator calendar",
    why: "Consumer spending is the largest component of US GDP, so retail sales are a timely read on growth.",
    surprise: "Headline and 'control group' figures versus forecast, plus revisions to the prior month.",
    effects: ["Moderate to high USD volatility", "Spreads widen at the release", "Can reverse quickly if revisions contradict the headline"],
  },
  {
    id: "pmi",
    name: "PMI surveys (flash and final)",
    region: "Global",
    cadence: "Monthly. Flash PMIs typically near the end of the month; final and ISM manufacturing typically on the first business days of the next month.",
    source: "S&P Global and ISM release calendars",
    why: "Purchasing Managers' Indices are timely business surveys; above 50 indicates expansion, below 50 contraction.",
    surprise: "Markets react to the reading versus forecast and to the 50 threshold; sub-indices such as prices paid can matter for inflation.",
    effects: ["European flash PMIs move EUR and GBP in the London morning", "ISM can move USD and US indices", "Reactions are usually smaller and shorter than tier-one releases"],
  },
];
