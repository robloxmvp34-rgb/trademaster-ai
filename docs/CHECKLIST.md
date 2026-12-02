# Development checklist

Status key: ✅ done and tested · 🟡 implemented, not testable here (needs credentials/network) · ⬜ not done

## Phase 1: Dashboard, navigation, progress, academy, roadmap, quizzes
- ✅ Design system (dark/light tokens, Geist, motion), sidebar + mobile drawer, ⌘K global search, toasts
- ✅ Persistent store (localStorage) with export/import/delete
- ✅ Dashboard: all requested KPIs, skill radar, auto checklist, activity charts, recommendations, motivational message
- ✅ 79 concepts × full lesson structure, 430 questions, mastery gating
- ✅ 90-day adaptive roadmap with 15/30/60/120-minute plans
- ✅ Adaptive quizzes, SRS, weekly/monthly exams, generated risk-maths drills, drag-and-drop labels

## Phase 2: Chart practice, annotations, replay, simulated trades
- ✅ Lightweight Charts with zoom/pan/crosshair, fullscreen, SVG annotation + drawing layer (candle, rectangle, level, trendline)
- ✅ 25 scenario types × bull/bear × success/failure, verified by tests
- ✅ Modes A–D with exact grading, playback controls and process-first evaluation
- ✅ Mode E blind replay (simulated tested; real data path 🟡)

## Phase 3: Strategy library, YouTube, video learning
- ✅ 19 strategies, filters, favourites, compare, focus (1–2), detail pages with charts, checklists and practice links
- ✅ YouTube hub: library, filters, educators, daily recommendation, study pages, notes, statuses
- 🟡 oEmbed/Data API metadata, YouTube search, AI material from transcripts (offline keyword analysis ✅)

## Phase 4: Journal, backtesting, risk, analytics
- ✅ Journal with paper/real separation, all statistics, weekly review, screenshots
- ✅ Backtesting with IS/OOS, costs, sample-size tracking, intervals, verdicts, comparison
- ✅ Risk calculators (GBP/USD/EUR) + plan builder + leverage consequences
- ✅ Economic calendar: session clocks with DST-correct conversion (tested); Finnhub feed 🟡
- ✅ Performance analytics, daily and weekly reports

## Phase 5: AI mentor, adaptive learning, reports, polish
- ✅ Offline mentor (concept explanations, weak spots, journal review, plan, strategy comparison, signal refusal)
- 🟡 AI mentor streaming + screenshot analysis (implemented against the current Anthropic SDK; not called live here)
- ✅ Mobile pass: all 19 routes at 390 px with no horizontal overflow and no console errors (production build)
- 🟡 Supabase magic-link auth + cloud sync

## Ideas for next iterations
- ⬜ Licensed FX/futures/index historical data provider adapter
- ⬜ Multi-timeframe view in Replay (aggregate 15m → 1h/4h on the fly)
- ⬜ SMT divergence scenario with two correlated charts
- ⬜ Server-side content delivery to cut first-load size
- ⬜ PWA/offline install
