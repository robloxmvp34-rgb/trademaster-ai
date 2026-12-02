# TradeMaster AI: Personal Trading Academy

A premium, interactive trading-education platform that takes a learner from complete beginner to a knowledgeable, independent and disciplined trader. It uses structured lessons, graded chart practice, adaptive quizzes, journaling, backtesting and an AI mentor.

> **Education only.** Nothing in this app is financial advice or a trading signal. Trading involves significant risk of loss. The platform measures **educational progress and discipline**, never profit, and never promises profitability.

---

## What's inside

| Area | What it does |
|---|---|
| **Dashboard** | Knowledge level, course completion, streak, study hours, mastered / weak concepts, quiz, chart and prediction accuracy, paper-trading expectancy, risk and discipline scores, skill radar (8 axes), an auto-completing daily checklist, activity charts, recent mistakes and recommended next lesson. |
| **Trading Academy** | 79 concepts across 5 levels (Foundations → Technical Analysis → SMC/ICT → Advanced → Psychology). Each has simple and advanced explanations, key terms, how to identify it, when it's useful, when it fails, common mistakes, **interactive annotated charts** (bull/bear × works/fails), exercises linked to the chart lab, a quiz, YouTube search links and a mastery score. 430 quiz questions in total. |
| **Chart Practice** | Mode A *Identify* (click a candle, draw a zone or mark a level, graded exactly) · Mode B *Predict* (future hidden; direction + confluences + reasoning; candle-by-candle reveal with play/pause/step/speed) · Mode C *Find the trade* (entry/stop/target/size; replay with spread, slippage and conservative fills; process score independent of P&L) · Mode D *Spot the mistake* (8 mistake types built so the flaw is structurally true). |
| **SMT divergence** | Two correlated markets side by side: spot which one took its prior extreme and read the divergence, then watch the outcome. |
| **Market Replay** | Mode E: blind replay of a random **real historical** crypto market, date and timeframe (public market data, no key), or a labelled simulated series. Future candles are never rendered early. Switch between the base timeframe, 2× and 4× (built only from revealed candles) and toggle EMA 20/50, VWAP and RSI. Full session breakdown. |
| **Live Charts** | TradingView's official live chart widget (forex, indices, gold, crypto, stocks) with drawing tools. Your own TradingView account isn't connected, because TradingView doesn't offer that to other sites. |
| **Paper Trading** | Simulated-money account. Live crypto prices (Binance public data) fill orders, stops and targets automatically, even catching up on fills while the app was closed. Manual-price mode for forex, indices and stocks. Risk checks, daily-loss gate; closed trades go to the journal. |
| **Trader Tracker** | Follow traders you choose: log their trades and see win rate, P&L per unit, equity curves, history and side-by-side comparison, with evidence levels (verified / screenshot / claimed) and CSV import/export. |
| **Strategy Library** | 19 strategies with rules, entry/stop/target, risk, mistakes, "when NOT to trade", checklists, 4 chart examples each (winning and losing), practice links and backtest exercises. Search, filters, favourites, side-by-side comparison and a 1–2 strategy **focus** mechanism. **No invented win rates.** |
| **YouTube Hub** | Import any video by link (YouTube oEmbed, or the Data API if configured), study pages with an embedded player, notes, watched/mastered/saved, concept tagging, a daily recommendation based on weak spots, educator list (yours + suggested sources, not endorsements). Study material is generated **only from a transcript you supply**. |
| **AI Mentor** | Streaming chat that knows your progress, mistakes, journal and plan. Explains, quizzes, challenges assumptions, reviews trades, analyses chart screenshots. Refuses to act as a signal service. Falls back to a transparent offline mentor without an API key. |
| **Daily Challenges** | Adaptive daily quiz, spaced-repetition review, weekly assessment, monthly mastery exam (80% pass), freshly generated risk-maths drills, drag-and-drop chart labelling, daily/weekly challenges. |
| **Backtesting** | Bar-by-bar replay sessions per strategy with in-sample / out-of-sample splits, costs, notes and screenshots. Shows sample-size tracking, Wilson win-rate intervals, an expectancy confidence interval and an honest evidence verdict. |
| **Trading Journal** | Paper and real books with fully separate statistics (win rate, average win/loss, profit factor, expectancy, max drawdown, rule adherence, equity curve, by strategy/session/instrument/weekday) and an automatic weekly review. |
| **My Mistakes** | Auto-collected from quizzes, charts, trade planning, risk breaches, journal and psychology; ranked by frequency, with revision sessions. A mistake resolves after 2 consecutive correct reviews. |
| **Risk Calculators** | Position size, risk, R:R, expectancy, break-even win rate, drawdown recovery, compounding, pip value, futures ticks (GBP/USD/EUR), leverage consequences and a trading-plan builder. |
| **Economic Calendar** | Finnhub calendar if configured; otherwise a clearly labelled illustrative guide. Live UK/NY/Tokyo session clocks with correct DST handling, ICT kill zones and Silver Bullet windows in UK time. |
| **Achievements & Skills** | XP level, personal records, a badge wall with progress, a skill tree of all 79 concepts, and confetti celebrations for achievements, level-ups and mastery. |
| **Roadmap, Analytics, Notes, Settings** | Adaptive 90-day programme (15/30/60/120-minute plans), concept tables, daily and weekly reports, markdown notes, data export/import/delete and Supabase sync. |

Gamification rewards **studying, demonstrated understanding, honest journaling, risk discipline and well-judged "no trade" decisions**. It never rewards trading frequency or profit.

---

## Quick start

Requirements: **Node.js 20+** (tested on 22).

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. With no configuration at all, the app runs in **Demonstration Mode**:

- Progress is saved in your browser (localStorage).
- Charts in the academy and practice lab are **simulated educational data**, labelled on every chart.
- Market Replay tries real public crypto data, and falls back to a labelled simulated series if the server can't reach it.
- The AI mentor runs as a rule-based **offline mentor** and says so.
- Integrations that aren't configured are reported as such. Nothing pretends to work.

Other scripts:

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run build && npm start
```

---

## Hosting on GitHub Pages (no server, no extra accounts)

```bash
npm run build:pages
```

This writes a static site to `./out`, served from `/trademaster-ai/`. Publish it to the `gh-pages` branch and enable Pages (Settings → Pages → Deploy from a branch → `gh-pages` / root). Without a server, the AI mentor runs in offline mode and YouTube import needs manual titles; real market data and paper-trading prices come straight from Binance's public API in the browser. The site is installable as an app (manifest + service worker) and works offline for pages already visited.

## Configuration (all optional)

Copy `.env.example` to `.env.local` and fill in what you want. **All secrets are used server-side only**; none are exposed to the browser.

| Variable | Enables | Without it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Accounts (email magic link) and cloud sync of all progress | Browser-only storage |
| `ANTHROPIC_API_KEY` (optional `ANTHROPIC_MODEL`) | AI mentor (streaming, chart screenshots), AI study material from transcripts | Offline mentor; keyword-only transcript analysis |
| `YOUTUBE_API_KEY` | In-app YouTube search; durations and publish dates | Link import via public oEmbed; topic search links open YouTube |
| `ENABLE_PUBLIC_MARKET_DATA` (default `true`) | Real historical OHLC for Replay/Backtesting (Binance public market-data mirror, Coinbase fallback) | Set `false` to force simulated data |
| `FINNHUB_API_KEY` | Live economic calendar | Labelled illustrative event guide |

The integration status is shown in **Settings → Integrations** and as a badge in the sidebar.

### AI mentor details

- Model: `claude-opus-5-5` by default (override with `ANTHROPIC_MODEL`), adaptive thinking, `effort: medium`, streaming responses.
- Server-side refusal fallback is enabled (`server-side-fallback-2026-07-01`, `fallbacks: "default"`), so a declined request is retried on a suitable model automatically.
- The system prompt is cached; the learner's progress summary is generated client-side from their own data and sent with each request.
- The prompt forbids live signals, invented statistics and encouraging risk to recover losses, and requires stating uncertainty and alternative interpretations.

### Supabase setup

1. Create a project at supabase.com.
2. In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql). It creates `user_state` with Row Level Security (each user can only read and write their own row) plus optional normalised tables.
3. Under Authentication → URL configuration, add `https://<your-domain>/auth/callback` (and `http://localhost:3000/auth/callback` for development) to the redirect URLs.
4. Set the two `NEXT_PUBLIC_SUPABASE_*` variables and restart.
5. In the app, open **Settings → Cloud sync**, sign in with the magic link, then Push / Pull or enable Auto-sync.

The anon key is designed to be public; RLS is what protects the data.

---

## Deployment (Vercel)

1. Push this folder to a GitHub repository.
2. Import it in Vercel (framework preset: Next.js, no build settings needed).
3. Add the environment variables you want under Project → Settings → Environment Variables.
4. Deploy. API routes run as serverless functions; the mentor route streams and allows up to 120 s.
5. If using Supabase, add the production `/auth/callback` URL to its redirect list.

Any Node host works too: run `npm run build && npm start` behind a reverse proxy.

---

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full design. In brief:

- **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind**, with Framer Motion, TradingView **Lightweight Charts** (with a custom SVG overlay for annotations and drawing tools) and **Recharts**. UI primitives are hand-built in a shadcn-style kit (`src/components/ui`).
- **State:** a single Zustand store persisted to localStorage (`src/store`), optionally mirrored to Supabase.
- **Content** (`src/lib/content`): typed data files for 79 concepts, 430 questions and 19 strategies.
- **Market engine** (`src/lib/market`): a seeded scenario generator (25 scenario types × bull/bear × success/failure) with exact annotations and gradeable answer zones; indicators (EMA, RSI with Wilder smoothing, session VWAP, ATR, FVG detection); a conservative trade simulator; and a synthetic long-series generator.
- **Learning engine** (`src/lib/engine`): mastery (evidence-based, recency-weighted), SM-2-style spaced repetition, adaptive quiz assembly, XP and levels, achievements, adaptive roadmap, daily checklist, reports, statistics (Wilson intervals, expectancy CI, drawdown) and the offline mentor.
- **Server routes** (`src/app/api`): `status`, `mentor`, `market`, `calendar`, `videos/meta`, `videos/search`, `videos/generate`.

## Testing

`npm test` runs:

- **Scenario tests:** every scenario × direction × outcome × 40 seeds produces valid OHLC; FVG, BOS/CHoCH and sweep answers are verified against the candles; RSI divergence holds; success and failure resolve in the right direction.
- **Content integrity:** all syllabus entries exist, quiz ids are unique and well-formed, every chart reference points at a real scenario, and there are no win-rate claims.
- **Session/DST tests:** March and October US/UK mismatch weeks, overlaps and round trips.

Browser flows (quiz, all five practice modes, labels, mentor, replay, backtest) were exercised with Playwright against the production build.

## Honest limitations

- Academy charts are **simulated** by design, so answers are known exactly. Real data is used in Replay and Backtesting when the server can reach the public endpoints. It covers **crypto spot only**, because licensed FX, futures or equity data needs a paid provider.
- The Supabase and live AI, YouTube, Finnhub and public market-data integrations are implemented but were not exercised against live services during development. The build environment had no credentials and its network blocked those hosts. Each route degrades to an explicit message.
- Screenshots and data live in browser storage (about 5–10 MB). Export regularly or enable cloud sync.
- All lesson content is bundled client-side (~400–600 kB first load per page). Fine for a personal app; content could move server-side if needed.
