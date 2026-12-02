# Architecture

## Layout

```
src/
  app/                      Next.js App Router pages + API routes
    page.tsx                Dashboard
    academy/, practice/, replay/, strategies/, videos/, mentor/, challenges/,
    backtesting/, journal/, mistakes/, risk/, calendar/, analytics/, notes/,
    roadmap/, settings/, auth/callback/
    api/                    status · mentor · market · calendar · videos/{meta,search,generate}
  components/
    ui/                     design-system primitives (Button, Card, Tabs, Modal, Progress, …)
    layout/                 Shell (sidebar, header, ⌘K search, toasts, hydration gate, study timer)
    charts/                 CandleChart (lightweight-charts + SVG overlay), ScenarioExample, Recharts helpers
    practice/               Identify / Predict / Trade / Mistake modes, ReplayTerminal, LabelChallenge
    journal/, risk/, strategies/
  lib/
    content/                syllabus, 6 concept files, strategies, channels, index
    market/                 rng, builder, scenarios, indicators, simulate, series, types
    engine/                 learning (mastery, SRS, XP, checklist, roadmap, reports), stats, mentor, generated, videoAnalysis
    server/                 env status, AI client + mentor prompt (server-only)
    supabase/               lazy client + sync
  store/                    Zustand store + types
  types/content.ts          Concept / Strategy / Quiz / ChartExample types
supabase/schema.sql         RLS-protected schema
tests/                      node:test suites (run with tsx)
```

## Design system

- Tokens are CSS variables (`globals.css`) for dark and light themes, exposed to Tailwind as `bg`, `panel`, `panel-2`, `line`, `ink`, `muted`, `faint`, `emerald`, `electric`, `violet`, `bull`, `bear` and `amber`.
- Typography is Geist Sans / Geist Mono, self-hosted via the `geist` package, so there are no external font requests.
- Motion uses Framer Motion: page fades, layout-animated tab and nav indicators, animated progress rings, and staggered annotation reveals. `prefers-reduced-motion` is respected.

## Data model (client store, mirrored to `user_state.state` jsonb)

| Key | Purpose |
|---|---|
| `profile`, `plan` | Learner settings and trading plan (risk limits, focus strategies, rules) |
| `concepts[id]` | attempts, correct, recency-weighted accuracy (`ewma`), read, lesson-quiz best, last seen |
| `srs[questionId]` | Spaced-repetition card (due, interval, ease, reps, lapses) |
| `activity[]` | Event log (type, xp, concept, correct, mode): source of streaks, checklists, reports |
| `mistakes[]` | Category, concept/question link, repetition count, review streak, resolved flag |
| `practice[]`, `exams[]` | Graded practice and exam history |
| `journal[]` | Trades (`simulated` flag keeps paper and real separate), screenshots as compressed data URLs |
| `backtests[]` | Sessions with data spec (seed or real symbol/interval/start), split, cursor, trades in R |
| `notes[]`, `videos[]`, `channels[]`, `favouriteStrategies`, `achievements`, `mentor[]`, `studyLog` | … |

## Learning rules

- **Mastery = 100 × ewma × min(1, attempts/6).** Reading gives 0. *Mastered* requires ≥ 6 graded attempts, mastery ≥ 80 **and** a passed lesson quiz (≥ 80%). *Weak* means ≥ 3 attempts with ewma < 0.6.
- **Spaced repetition:** wrong → due in 10 min and ease −0.2; correct → 1 d, 3 d, then interval × ease.
- **Adaptive quiz:** due cards (40%) → weak concepts (30%) → questions linked to open mistakes (20%) → unseen questions from studied concepts → studied pool.
- **Mistakes** resolve after 2 consecutive correct reviews; 3+ repeats trigger a warning and targeted practice.
- **Roadmap** phase = min(calendar phase, first phase not yet "ready"), where ready = all lessons read and average mastery ≥ 60.
- **XP** comes only from study, demonstrated understanding, honest journaling, risk within plan and disciplined "no trade" calls.

## Market engine

- Scenarios are written in an abstract unit space in bullish orientation using a Brownian-bridge `walk` plus explicit bars, then mapped to prices (`base ± x·unit`). Bearish variants are an exact mirror: highs and lows swap, as do zones and marker positions.
- Each scenario returns its candles, a `cut` (decision point), annotations, gradeable `targets` (candle / level / zone), the confluences present and absent, a reference plan with a structural invalidation level, and narratives.
- The simulator is conservative: half-spread on entry and exit, slippage on stops and market orders, gap-through-stop fills at the open, and stop assumed first when stop and target fall in the same bar.
- Look-ahead prevention: charts receive `visible` and only those candles are sent to the chart library.

## Security

- All API keys live only in server routes (`server-only` modules). `/api/status` returns booleans.
- Supabase data is protected by RLS (`auth.uid() = user_id`).
- The markdown renderers build React elements (no `dangerouslySetInnerHTML`) and only allow http(s) and internal links.
- Security headers are set in `next.config.mjs`.
