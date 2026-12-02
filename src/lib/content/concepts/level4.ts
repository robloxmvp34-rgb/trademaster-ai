import type { Concept } from "../../../types/content";

// Level 4 — Advanced Trading: "Building a View" and "Evidence & Statistics".
// All numbers in worked examples are hypothetical and for illustration only.

export const LEVEL4: Concept[] = [
  // ---------------------------------------------------------------------------
  // BUILDING A VIEW
  // ---------------------------------------------------------------------------
  {
    id: "l4-advanced-structure",
    level: 4,
    module: "Building a View",
    title: "Advanced market structure",
    short: "Read structure across timeframes, separate internal from external swings and judge which breaks actually matter.",
    skills: ["structure", "reading"],
    minutes: 22,
    beginner: [
      "Basic market structure says an uptrend makes higher highs and higher lows, and a downtrend makes lower highs and lower lows. Advanced structure asks a harder question: which of those swings actually matter? On a 15-minute chart of EUR/USD you might see a dozen small swings in a day, yet the 4-hour chart may show just one clean leg from 1.0800 to 1.0900. The small swings are internal structure; the large swing points that define the leg are external structure.",
      "A break of structure (BOS) is when price closes beyond a previous swing in the direction of the trend — for example, breaking above the last high at 1.0900 in an uptrend. A change of character (CHoCH) is the first break against the trend — for example, price in that uptrend falling below the most recent higher low at 1.0860. A CHoCH on the 15-minute chart may simply be a pullback inside a 4-hour uptrend, so you always need to say which timeframe you are describing.",
      "A practical habit: mark the external high and low of the higher-timeframe leg first, then zoom in. If price is still inside that leg, internal breaks are usually just noise or pullbacks. Only when the external low (in an uptrend) is taken out with a close does the bigger picture genuinely change."
    ],
    advanced: [
      "Structure is fractal but not symmetrical in importance. A useful hierarchy is: higher-timeframe external swings define the dealing range, internal swings inside that range describe pullbacks, and lower-timeframe CHoCH events signal possible turns within the pullback. Analysts disagree on whether a wick through a swing counts as a break; many require a candle body close beyond the level, while others treat a wick-only excursion as a liquidity sweep rather than a break. Whatever rule you choose, define it in writing and apply it identically in backtests and live trading, otherwise your statistics measure a moving target.",
      "Displacement matters. A break made by a single large-range candle that closes near its extreme carries different information from a slow drift that pokes one tick beyond a swing and stalls. You can make this objective by requiring the breaking candle's range to exceed, say, 1.5 × the 14-period ATR — an illustrative threshold you should test rather than assume. Without an objective filter, hindsight bias makes every successful break look 'obvious' and every failed one look like it 'clearly lacked displacement'.",
      "Finally, structure is a description, not a forecast. A bullish BOS tells you buyers were in control over the window you measured; it does not guarantee continuation. Treat structure as a filter that narrows where and in which direction you look for setups, and judge its value by the expectancy of the complete rule set over a properly sized sample, not by how convincing individual charts look."
    ],
    keyTerms: [
      { term: "External structure", def: "The major swing high and low that define the current higher-timeframe leg or dealing range." },
      { term: "Internal structure", def: "The smaller swings that form inside an external leg, often representing pullbacks." },
      { term: "Break of structure (BOS)", def: "A close beyond a prior swing in the direction of the prevailing trend, suggesting continuation." },
      { term: "Change of character (CHoCH)", def: "The first break of structure against the prevailing trend, hinting at a possible reversal or deeper pullback." },
      { term: "Displacement", def: "A strong, fast move with large-range candles that shows urgency from one side of the market." }
    ],
    identify: [
      "Mark the higher-timeframe (e.g. 4-hour) external swing high and low before looking at lower timeframes.",
      "Label each lower-timeframe swing as internal or external relative to that range.",
      "Note whether each break closed beyond the swing with a body or only wicked through it.",
      "Look for displacement on the breaking candle (range clearly larger than recent candles or ATR).",
      "Check whether a lower-timeframe CHoCH aligns with, or opposes, the higher-timeframe direction."
    ],
    useful: [
      "Filtering trades so you only take lower-timeframe entries in the direction of the higher-timeframe leg.",
      "Locating the point that would invalidate your bias, such as the external higher low in an uptrend.",
      "Separating genuine trend changes from ordinary pullbacks.",
      "Providing a consistent, written definition of a break so that backtests and live trades can be compared."
    ],
    fails: [
      "In choppy ranges, where swings break in both directions repeatedly and labels flip every few candles.",
      "When a break is made by a wick or a news spike that immediately reverses.",
      "When the trader uses different timeframe pairs from day to day, so 'structure' means something new each time.",
      "During regime changes, when the old external range stops being relevant."
    ],
    mistakes: [
      "Treating every lower-timeframe CHoCH as a reversal of the higher-timeframe trend.",
      "Redrawing swing points after the fact so that the chart fits the trade.",
      "Not specifying whether wicks or closes count, then judging breaks inconsistently.",
      "Ignoring displacement and treating a one-tick poke beyond a swing as a meaningful break.",
      "Assuming a BOS guarantees continuation rather than simply describing recent control."
    ],
    examples: [
      { scenario: "bos", direction: "bull", outcome: "success", seed: 4101, caption: "A bullish break of an external high with displacement, followed by continuation." },
      { scenario: "choch", direction: "bear", outcome: "success", seed: 4102, caption: "The first lower low after an uptrend signals a change of character that develops into a downtrend." },
      { scenario: "choch", direction: "bull", outcome: "failure", seed: 4103, caption: "An apparent bullish CHoCH fails because the higher-timeframe downtrend reasserts itself." }
    ],
    exercises: [
      {
        title: "Internal versus external labelling",
        steps: [
          "Open a structure chart in the practice area.",
          "Mark the external swing high and low first, then label every internal swing.",
          "Identify which break was a BOS and which, if any, was a CHoCH.",
          "Write one sentence explaining which timeframe each label refers to."
        ],
        practice: { mode: "identify", scenario: "bos" }
      },
      {
        title: "Pullback or reversal?",
        steps: [
          "Load a change-of-character scenario.",
          "Before revealing the outcome, decide whether the CHoCH is a pullback or a genuine reversal and record why.",
          "Note whether the breaking candle showed displacement.",
          "Reveal the outcome and record whether your written rule would have been right."
        ],
        practice: { mode: "predict", scenario: "choch" }
      }
    ],
    quiz: [
      {
        id: "l4-advanced-structure-q1",
        conceptId: "l4-advanced-structure",
        type: "mcq",
        prompt: "In a 4-hour uptrend, price on the 15-minute chart breaks below its most recent 15-minute higher low but stays above the 4-hour higher low. What is the most accurate description?",
        options: [
          "The 4-hour trend has reversed to bearish",
          "A bullish break of structure",
          "Nothing has happened because only the 4-hour chart matters",
          "A lower-timeframe CHoCH that may be a pullback within the higher-timeframe uptrend"
        ],
        answer: 3,
        explanation: "The 15-minute break is a change of character on that timeframe only. Because the 4-hour external higher low is intact, the larger uptrend has not been invalidated, so calling it a 4-hour reversal is premature. It is not a bullish BOS (that would break a high), and lower timeframes do carry information — they just need context.",
        difficulty: 2
      },
      {
        id: "l4-advanced-structure-q2",
        conceptId: "l4-advanced-structure",
        type: "truefalse",
        prompt: "A bullish break of structure guarantees that price will continue higher.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. A BOS describes what has happened — buyers pushed beyond a prior high — but it is not a guarantee. Breaks fail regularly, especially in ranges or around news. Its value can only be judged by testing a complete rule set over a meaningful sample.",
        difficulty: 1
      },
      {
        id: "l4-advanced-structure-q3",
        conceptId: "l4-advanced-structure",
        type: "scenario",
        prompt: "Price pokes two pips above a swing high with a long upper wick, closes back below the high, and the next candle falls sharply. Your written rule says breaks require a body close. How should you classify this?",
        options: [
          "A valid bullish BOS, because price traded above the high",
          "A bearish BOS",
          "Not a break under your rule; it looks more like a sweep of the high",
          "A change of character to bullish"
        ],
        answer: 2,
        explanation: "Under a body-close rule, a wick-only excursion is not a break. The behaviour — trading above the high then closing back below — is more consistent with a liquidity sweep. Calling it a bullish BOS would break your own rule, and it is not a bearish BOS or bullish CHoCH because no relevant swing was closed through.",
        difficulty: 2
      },
      {
        id: "l4-advanced-structure-q4",
        conceptId: "l4-advanced-structure",
        type: "mcq",
        prompt: "Why should you define in writing whether wicks or closes count as breaks?",
        options: [
          "So that your backtest and live trading measure the same thing",
          "Because closes are always more profitable than wicks",
          "Because brokers require it",
          "So that you can change the rule after each trade"
        ],
        answer: 0,
        explanation: "A written rule makes results comparable and reduces hindsight bias. There is no general evidence that one definition is always more profitable; it must be tested. Changing the rule after each trade is exactly what a written definition is meant to prevent.",
        difficulty: 1
      },
      {
        id: "l4-advanced-structure-q5",
        conceptId: "l4-advanced-structure",
        type: "truefalse",
        prompt: "Internal structure describes the smaller swings that form inside a larger external leg.",
        options: ["True", "False"],
        answer: 0,
        explanation: "True. External swings define the larger leg or dealing range; internal swings are the pullbacks and minor moves inside it. Confusing the two is a common cause of calling reversals too early.",
        difficulty: 1
      },
      {
        id: "l4-advanced-structure-q6",
        conceptId: "l4-advanced-structure",
        type: "scenario",
        prompt: "Over the last two days EUR/USD has broken highs and lows alternately within a 40-pip band, and your structure labels flip every few hours. What is the most sensible conclusion?",
        options: [
          "Trade every break, because more trades means more profit",
          "The trend is strongly bullish",
          "The market is likely ranging, so structure breaks are less informative and you may need a range approach or to stand aside",
          "Switch to a 1-minute chart to find clearer structure"
        ],
        answer: 2,
        explanation: "Alternating breaks in a tight band are typical of a range, where break signals carry little directional information. Trading every break increases costs and losses rather than profit, there is no evidence of a strong trend, and dropping to a lower timeframe usually adds noise rather than clarity.",
        difficulty: 2
      }
    ],
    videoQueries: [
      "internal vs external market structure explained",
      "break of structure vs change of character multiple timeframes",
      "market structure swing points body close vs wick"
    ]
  },
  {
    id: "l4-bias",
    level: 4,
    module: "Building a View",
    title: "Developing directional bias",
    short: "Form a written, testable view of likely direction from higher-timeframe structure, location and context — and know what would prove it wrong.",
    skills: ["structure", "technical"],
    minutes: 20,
    beginner: [
      "Directional bias is your current opinion about which way price is more likely to travel over a chosen period — for example, 'bullish on GBP/USD for this week'. It does not mean you know the future. It means you have a reason to favour buying setups over selling setups, and you will ignore trades that fight that view.",
      "A simple bias process uses three checks. First, structure: is the daily chart making higher highs and higher lows? Second, location: is price near the bottom (discount) or top (premium) of its recent range? If the daily range is 1.2500 to 1.2700, the midpoint is 1.2600, so price at 1.2540 is in discount. Third, invalidation: what price would make you abandon the view? If the last daily higher low is 1.2480, a daily close below it would cancel your bullish bias.",
      "Writing your bias down before the session — with the invalidation level — stops you flipping your opinion every time a 5-minute candle moves against you. If invalidation is hit, you drop the bias calmly; you do not 'hold and hope'."
    ],
    advanced: [
      "Bias is best treated as a prior probability rather than a conviction. If your higher-timeframe filter is useful, trades aligned with it should show better expectancy than trades against it; that is an empirical question you can answer with your own journal. Split your recorded trades into 'with bias' and 'against bias' and compare average R and win rate — but be honest about sample size. With 25 trades in each bucket, the standard error of a win rate near 50% is about √(0.25/25) = 10 percentage points, so a 6-point difference between the buckets is well within noise.",
      "Good bias frameworks are layered and falsifiable: weekly or daily structure sets direction, a dealing range sets premium and discount, and a specific level sets invalidation. Inputs such as scheduled news, interest-rate expectations or correlated markets can raise or lower confidence, but each extra input should earn its place by improving tested results. Adding many soft inputs often produces a narrative that can justify any direction after the fact.",
      "Bias also has a time horizon. A daily bullish bias can coexist with a valid short on the 5-minute chart, but your rules should state whether such counter-bias trades are allowed and at what reduced size. Mixing horizons without rules is a common route to over-trading: every move becomes 'confirmation' of something."
    ],
    keyTerms: [
      { term: "Directional bias", def: "A stated preference for long or short setups over a defined period, based on rules rather than feelings." },
      { term: "Invalidation level", def: "A predefined price at which the bias is considered wrong and is abandoned." },
      { term: "Premium / discount", def: "The upper and lower halves of a dealing range, measured from its midpoint (equilibrium)." },
      { term: "Dealing range", def: "The range between a significant swing high and swing low used to judge relative location." }
    ],
    identify: [
      "Check daily or 4-hour structure: sequence of highs and lows and the latest BOS or CHoCH.",
      "Measure the current dealing range and its 50% equilibrium.",
      "Note whether price sits in premium or discount relative to that range.",
      "Write the invalidation level that would cancel the bias.",
      "List any scheduled high-impact news that could override technical context."
    ],
    useful: [
      "Reducing the number of setups you consider, which cuts impulsive trades.",
      "Aligning lower-timeframe entries with the higher-timeframe flow.",
      "Giving a clear, pre-committed reason to stand aside when invalidation is hit.",
      "Creating a measurable variable ('with' versus 'against' bias) for your journal."
    ],
    fails: [
      "In ranging markets where the higher-timeframe direction is genuinely unclear.",
      "Around major news, when fundamentals can reverse price regardless of structure.",
      "When the trader treats bias as certainty and ignores the invalidation level.",
      "When the dealing range is chosen after the fact to fit the desired answer."
    ],
    mistakes: [
      "Flipping bias every time a lower-timeframe candle moves against you.",
      "Not writing an invalidation level, so the bias can never be proven wrong.",
      "Stacking so many inputs that any direction can be justified.",
      "Judging a bias process on a handful of trades instead of a meaningful sample.",
      "Confusing a strong opinion with a high-probability edge."
    ],
    examples: [
      { scenario: "trend", direction: "bull", outcome: "success", seed: 4201, caption: "A daily uptrend provides a bullish bias, and pullbacks into higher lows offer aligned entries." },
      { scenario: "premium-discount", direction: "bear", outcome: "success", seed: 4202, caption: "A bearish bias is expressed by selling from premium within the dealing range." },
      { scenario: "trend", direction: "bear", outcome: "failure", seed: 4203, caption: "A bearish bias is invalidated when price closes above the last lower high — the right response is to drop the view." }
    ],
    exercises: [
      {
        title: "Write a bias card",
        steps: [
          "Open a trend scenario and look only at the left two-thirds of the chart.",
          "Write your bias (bullish, bearish or neutral), the dealing range, equilibrium and invalidation level.",
          "Predict which way the next leg is likely to go.",
          "Reveal the rest of the chart and record whether invalidation was hit."
        ],
        practice: { mode: "predict", scenario: "trend" }
      },
      {
        title: "With-bias versus against-bias journal split",
        steps: [
          "In the Trading Journal, tag each of your last trades as 'with bias' or 'against bias'.",
          "Compare the average R and win rate of each group.",
          "Calculate the standard error of each win rate (√(p(1−p)/n)) and decide whether the difference is meaningful or just noise.",
          "Write down whether you need more trades before drawing a conclusion."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-bias-q1",
        conceptId: "l4-bias",
        type: "mcq",
        prompt: "Which statement best describes a directional bias?",
        options: [
          "A guarantee of where price will go",
          "A rule-based preference for long or short setups over a defined period, with an invalidation level",
          "A feeling about the market that should never change",
          "An indicator setting"
        ],
        answer: 1,
        explanation: "Bias is a structured preference with a time horizon and a level that proves it wrong. It is never a guarantee, it should change when invalidation is hit, and it is a process rather than an indicator setting.",
        difficulty: 1
      },
      {
        id: "l4-bias-q2",
        conceptId: "l4-bias",
        type: "calc",
        prompt: "A daily dealing range runs from a low of 1.2500 to a high of 1.2700. What is the equilibrium (50%) price?",
        options: [],
        answer: -1,
        numericAnswer: 1.26,
        tolerance: 0.0005,
        unit: "price",
        explanation: "Equilibrium = (high + low) / 2 = (1.2700 + 1.2500) / 2 = 1.2600. Prices below 1.2600 are in discount, prices above are in premium. A tempting error is to take 50% of the range size (0.0100) and forget to add it to the low.",
        difficulty: 1
      },
      {
        id: "l4-bias-q3",
        conceptId: "l4-bias",
        type: "scenario",
        prompt: "Your written bias is bullish with invalidation at a daily close below 1.2480. Today price closes at 1.2465. A friend says the bullish case is 'still obviously right'. What should you do?",
        options: [
          "Keep the bullish bias and add to longs at a better price",
          "Double your position size to recover faster",
          "Ignore the close because it was only 15 pips",
          "Drop the bullish bias as your rule says and reassess with fresh analysis"
        ],
        answer: 3,
        explanation: "The invalidation level exists precisely for this moment. Holding or adding because of an opinion defeats the point of pre-commitment, and increasing size to recover is a capital-preservation red flag. 'Only 15 pips' is still a close beyond your own rule.",
        difficulty: 2
      },
      {
        id: "l4-bias-q4",
        conceptId: "l4-bias",
        type: "truefalse",
        prompt: "Adding more and more inputs to your bias always makes it more reliable.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. Extra inputs can create a story that justifies any direction and make the process hard to test. Each input should earn its place by improving tested results; otherwise it just adds noise and false confidence.",
        difficulty: 1
      },
      {
        id: "l4-bias-q5",
        conceptId: "l4-bias",
        type: "calc",
        prompt: "In your journal, 25 trades taken with your bias won 52% of the time. What is the standard error of that win rate, in percentage points? (Use SE = √(p(1−p)/n).)",
        options: [],
        answer: -1,
        numericAnswer: 9.99,
        tolerance: 0.15,
        unit: "percentage points",
        explanation: "SE = √(0.52 × 0.48 / 25) = √(0.2496 / 25) = √0.009984 ≈ 0.0999, i.e. about 10 percentage points. So the 'true' rate could plausibly sit anywhere from roughly 42% to 62% (±1 SE). A common mistake is to forget the square root, which gives a tiny and misleading 1%.",
        difficulty: 3
      },
      {
        id: "l4-bias-q6",
        conceptId: "l4-bias",
        type: "mcq",
        prompt: "Price is in the premium half of a daily range during a confirmed daily downtrend. Which setups does a bearish bias favour?",
        options: [
          "Buying breakouts above the range high",
          "Buying from premium",
          "No trades at all, ever",
          "Looking for selling setups from premium, with a defined invalidation level"
        ],
        answer: 3,
        explanation: "A bearish bias with price in premium favours looking for short setups there. Buying breakouts or buying from premium fights the bias. Bias narrows what you look for; it doesn't ban trading altogether.",
        difficulty: 2
      }
    ],
    videoQueries: [
      "how to build daily directional bias trading",
      "premium and discount dealing range explained",
      "higher timeframe bias invalidation level"
    ]
  },
  {
    id: "l4-confluence",
    level: 4,
    module: "Building a View",
    title: "Building trading confluence",
    short: "Combine independent pieces of evidence at one location — without confusing many correlated signals for strong evidence.",
    skills: ["technical", "execution"],
    minutes: 18,
    beginner: [
      "Confluence means several separate reasons agree at the same price area. For example, you might have a bullish daily trend, price pulling back to a former resistance level at 1.0850 that may now act as support, and that level also sitting near the 62% Fibonacci retracement of the last up-move. Three different ideas point to the same zone, so you treat it as a higher-quality place to look for a long.",
      "Confluence is not about piling up as many indicators as possible. RSI, Stochastic and MACD are all calculated from the same recent closing prices, so if all three say 'oversold' you really have one piece of information repeated three times. Better confluence comes from different types of evidence: structure, location, a level, and timing.",
      "A good habit is a short checklist with a fixed number of items — say four — and a minimum score before you trade, such as three out of four. This keeps decisions consistent and makes your results measurable."
    ],
    advanced: [
      "The statistical idea behind confluence is that independent signals combine better than correlated ones. If two filters are highly correlated, requiring both barely changes which trades you take, but it does make you feel more confident — a dangerous combination. Before adding a factor, ask: does it remove trades that would have lost, or does it just relabel trades I was already taking? You can answer this in the Backtesting centre by comparing expectancy with and without the factor on the same data.",
      "Every filter you add also reduces trade count. Fewer trades mean wider confidence intervals: a rule set that triggers 30 times a year cannot be evaluated as reliably as one that triggers 150 times. There is a trade-off between selectivity and statistical power, and stacking many conditions on historical data is a classic route to overfitting — the conditions end up describing past noise.",
      "Confluence should also change the trade's maths, not just its feel. A confluent zone that lets you use a tighter, well-defined stop improves the reward-to-risk ratio. At 1:2, the break-even win rate is 1/(1+2) ≈ 33.3%; at 1:3 it is 25%. Whether your confluent setups clear those thresholds is something to measure, not assume."
    ],
    keyTerms: [
      { term: "Confluence", def: "Several independent reasons pointing to the same price area or trade idea." },
      { term: "Correlated signals", def: "Indicators or factors derived from the same data that tend to agree with each other, adding little new information." },
      { term: "Checklist score", def: "A fixed count of required conditions used to decide consistently whether a setup qualifies." },
      { term: "Overfitting", def: "Adding conditions until a rule set fits past data closely but fails on new data." }
    ],
    identify: [
      "List each reason for the trade and its category: structure, location, level, timing or fundamentals.",
      "Strike out reasons that come from the same calculation or data (for example, two momentum oscillators).",
      "Check that the reasons overlap at a specific price area, not just 'somewhere near'.",
      "Confirm the zone allows a logical stop and a target with acceptable reward-to-risk."
    ],
    useful: [
      "Choosing between several possible entry zones on the same chart.",
      "Creating a consistent checklist that can be backtested and journalled.",
      "Placing stops at locations that are structurally meaningful.",
      "Avoiding low-quality impulse trades that have only one reason behind them."
    ],
    fails: [
      "When the 'confluence' is several correlated indicators that all repeat the same information.",
      "When too many conditions reduce trades to a sample too small to evaluate.",
      "During high-impact news or regime changes that overwhelm technical levels.",
      "When factors are chosen after seeing the outcome, making every winner look confluent."
    ],
    mistakes: [
      "Counting RSI, Stochastic and MACD as three separate confirmations.",
      "Adding a new factor after every loss until the checklist fits the past perfectly.",
      "Believing high confluence justifies a larger risk per trade.",
      "Drawing zones so wide that almost anything counts as 'confluence'.",
      "Never testing whether a factor actually improves expectancy."
    ],
    examples: [
      { scenario: "fib-ote", direction: "bull", outcome: "success", seed: 4301, caption: "A retracement into the 62–79% zone that also aligns with trend structure produces a clean long." },
      { scenario: "break-retest", direction: "bull", outcome: "success", seed: 4303, caption: "A broken level retested from above coincides with a higher low — two independent reasons at one price." },
      { scenario: "order-block", direction: "bear", outcome: "failure", seed: 4302, caption: "A seemingly confluent order block fails: confluence improves odds, it never removes the need for a stop." }
    ],
    exercises: [
      {
        title: "Score a setup honestly",
        steps: [
          "Load a Fibonacci OTE scenario.",
          "List every reason to trade and label its category.",
          "Remove any reasons that are correlated with each other and recount.",
          "Decide whether the setup meets a three-out-of-four checklist, then take or skip the trade."
        ],
        practice: { mode: "trade", scenario: "fib-ote" }
      },
      {
        title: "Does the factor earn its place?",
        steps: [
          "In the Backtesting centre, test a base rule set over at least 100 trades and record expectancy.",
          "Add one extra confluence factor and re-run on the same data.",
          "Compare expectancy and trade count; note how much the sample shrank.",
          "Keep the factor only if it improves results on out-of-sample data as well."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-confluence-q1",
        conceptId: "l4-confluence",
        type: "mcq",
        prompt: "Which combination gives the most independent confluence for a long?",
        options: [
          "RSI oversold, Stochastic oversold and MACD below zero",
          "Three different moving averages sloping up",
          "Daily uptrend, retest of a broken resistance level as support, and a pullback into discount",
          "Two oscillators on two different timeframes"
        ],
        answer: 2,
        explanation: "Trend structure, a horizontal level and location in the range are different types of evidence. The oscillator and moving-average combinations are all derived from the same recent price data, so they largely repeat each other.",
        difficulty: 2
      },
      {
        id: "l4-confluence-q2",
        conceptId: "l4-confluence",
        type: "calc",
        prompt: "A confluent setup offers a reward-to-risk ratio of 1:2. What win rate is needed simply to break even (ignoring costs)? Give a percentage.",
        options: [],
        answer: -1,
        numericAnswer: 33.33,
        tolerance: 0.5,
        unit: "%",
        explanation: "Break-even win rate = 1/(1 + x) = 1/(1 + 2) = 0.3333, or 33.3%. A tempting wrong answer is 50%, which is only true for 1:1. Costs such as spread and slippage push the real break-even slightly higher.",
        difficulty: 2
      },
      {
        id: "l4-confluence-q3",
        conceptId: "l4-confluence",
        type: "truefalse",
        prompt: "Because a setup has high confluence, it is reasonable to risk three times your normal amount on it.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. Confluence may improve odds, but it never removes the possibility of loss. Raising risk on 'sure things' is how a single loss becomes a large drawdown. Keep risk per trade consistent unless tested evidence supports a sizing rule.",
        difficulty: 1
      },
      {
        id: "l4-confluence-q4",
        conceptId: "l4-confluence",
        type: "scenario",
        prompt: "After each losing trade, a trader adds a new condition to the checklist that would have filtered out that loss. After six months the checklist has 11 items and triggers twice a month. What is the main problem?",
        options: [
          "The checklist is now overfitted to past losses and the sample is too small to evaluate",
          "There is no problem; fewer trades always means better trades",
          "The trader should add more conditions",
          "The trader should remove the stop-loss instead"
        ],
        answer: 0,
        explanation: "Adding a rule after each loss tailors the system to past noise (curve-fitting) and shrinks the sample, so performance cannot be judged reliably. Fewer trades are not automatically better, more conditions worsen the problem, and removing the stop is a risk-management failure.",
        difficulty: 2
      },
      {
        id: "l4-confluence-q5",
        conceptId: "l4-confluence",
        type: "mcq",
        prompt: "What is the best test of whether an extra confluence factor is worth keeping?",
        options: [
          "It appears on most of your winning trades when you look back",
          "It improves expectancy on the same rules, including on out-of-sample data, without shrinking the sample too far",
          "A well-known trader uses it",
          "It makes you feel more confident"
        ],
        answer: 1,
        explanation: "Only a measured improvement in expectancy — confirmed on data the factor was not tuned on — is real evidence. Spotting it on winners in hindsight ignores how often it appeared on losers; popularity and confidence are not evidence.",
        difficulty: 2
      },
      {
        id: "l4-confluence-q6",
        conceptId: "l4-confluence",
        type: "truefalse",
        prompt: "Two indicators calculated from the same closing prices usually provide less independent information than a price level plus a trend filter.",
        options: ["True", "False"],
        answer: 0,
        explanation: "True. Indicators built from the same inputs tend to move together, so their agreement is partly automatic. Different categories of evidence are more likely to add genuinely new information.",
        difficulty: 1
      }
    ],
    videoQueries: [
      "trading confluence checklist explained",
      "correlated indicators redundancy trading",
      "how to test a trading filter backtest"
    ]
  },
  {
    id: "l4-execution-models",
    level: 4,
    module: "Building a View",
    title: "Trade execution models",
    short: "Turn an idea into a precise, repeatable sequence of trigger, entry, stop, target and management.",
    skills: ["execution", "management"],
    minutes: 24,
    beginner: [
      "An execution model is the exact recipe you follow once you have a bias and a zone. It answers: what must happen before I enter (the trigger), how do I enter (market or limit order), where is my stop, where is my target, and what do I do while the trade is open?",
      "Example: in a bearish bias, price rallies into a resistance zone at 1.0910. Model A says: wait for the 5-minute chart to break its last higher low, then place a limit sell at the retest of that break at 1.0900, stop at 1.0920 (20 pips), target at 1.0840 (60 pips). That is a 1:3 reward-to-risk trade, so you only need to win more than 25% of the time to break even before costs.",
      "Common model families are: break and retest, liquidity sweep and reversal, pullback into an imbalance or moving average, and range-edge fades. You do not need many. One or two models, executed the same way every time, are easier to test and improve than ten models used whenever they 'feel right'."
    ],
    advanced: [
      "Every execution choice shifts the distribution of outcomes. A limit order at a retest gives better price and a tighter stop, but misses some trades that never come back — and those missed trades are often the strongest moves, which creates selection effects in your results. A market order on the break fills reliably but with a wider stop and more slippage. Your backtest must model the same order type you use live, including missed fills, or it will overstate performance.",
      "Expressing trades in R-multiples (profit or loss divided by initial risk) lets you compare models fairly. If Model A wins 40% at an average of +2.5R and loses −1R otherwise, E[R] = 0.40 × 2.5 − 0.60 × 1 = +0.40R. If Model B wins 60% at +1R, E[R] = 0.60 × 1 − 0.40 × 1 = +0.20R. A higher win rate does not mean a better model. Trade management rules — partial profits, moving stops to break-even, trailing — change both the win rate and the average win, so they must be tested as part of the model rather than bolted on afterwards.",
      "Finally, specify the conditions under which the model is off: for example, no entries within 15 minutes of high-impact news, none when spreads exceed a threshold, and none when ATR is outside a tested band. These 'no-trade' rules are part of the execution model and often protect more capital than the entry rules make."
    ],
    keyTerms: [
      { term: "Execution model", def: "A precise, repeatable sequence of trigger, entry, stop, target and management rules." },
      { term: "Trigger", def: "The specific event that must occur before an order is placed." },
      { term: "R-multiple", def: "A trade's profit or loss divided by the amount initially risked." },
      { term: "Slippage", def: "The difference between the expected fill price and the actual fill price." },
      { term: "Missed-fill bias", def: "Overstated results caused by ignoring limit orders that would not have been filled." }
    ],
    identify: [
      "Write the trigger as an observable event (e.g. a 5-minute close below the last higher low).",
      "Specify order type and exact entry price rule.",
      "Define stop placement relative to structure, not a round number of pips chosen for comfort.",
      "Define target logic (fixed R, opposing liquidity, or trailing).",
      "List the no-trade conditions."
    ],
    useful: [
      "Making trades repeatable so results can be measured and improved.",
      "Reducing hesitation and impulsive entries during fast markets.",
      "Comparing different approaches fairly using R-multiples.",
      "Communicating your process clearly in a journal or with a mentor."
    ],
    fails: [
      "When the backtest assumes perfect limit fills that would not happen live.",
      "When management is improvised during the trade, changing the model's statistics.",
      "In regimes the model was not designed for, such as a breakout model in a tight range.",
      "Around news, when spreads and slippage make planned stops unreliable."
    ],
    mistakes: [
      "Using several different models interchangeably, so no single model has a meaningful sample.",
      "Moving the stop further away once in the trade.",
      "Judging a model by win rate alone instead of expectancy.",
      "Taking profits early on winners but letting losers run to the full stop, shrinking average R.",
      "Ignoring the trades the model would have skipped or missed."
    ],
    examples: [
      { scenario: "break-retest", direction: "bear", outcome: "success", seed: 4401, caption: "A bearish break and retest model: entry at the retest, stop above the retest high, target at the next low." },
      { scenario: "liquidity-sweep", direction: "bull", outcome: "success", seed: 4402, caption: "A sweep-and-reverse model triggered by a close back inside the range after equal lows are taken." },
      { scenario: "fvg", direction: "bear", outcome: "failure", seed: 4403, caption: "A fair value gap entry that fails: the model's stop limits the loss to 1R as designed." }
    ],
    exercises: [
      {
        title: "Execute one model the same way five times",
        steps: [
          "Choose the break-and-retest model and write its trigger, entry, stop and target rules.",
          "Trade five break-and-retest scenarios in the practice area using exactly those rules.",
          "Record each result in R.",
          "Note any moment you were tempted to deviate and why."
        ],
        practice: { mode: "trade", scenario: "break-retest" }
      },
      {
        title: "Spot the execution error",
        steps: [
          "Open the mistake-finding mode on a liquidity-sweep scenario.",
          "Identify where the entry, stop or management broke the model's rules.",
          "Rewrite the trade as the model intended and recalculate its R-multiple."
        ],
        practice: { mode: "mistake", scenario: "liquidity-sweep" }
      }
    ],
    quiz: [
      {
        id: "l4-execution-models-q1",
        conceptId: "l4-execution-models",
        type: "calc",
        prompt: "Short entry at 1.0900, stop at 1.0920, target at 1.0840. What is the reward-to-risk ratio expressed as R (reward ÷ risk)?",
        options: [],
        answer: -1,
        numericAnswer: 3,
        tolerance: 0.05,
        unit: "R",
        explanation: "Risk = 1.0920 − 1.0900 = 20 pips. Reward = 1.0900 − 1.0840 = 60 pips. R = 60 / 20 = 3. A tempting error is to measure the target from the stop (80 pips), which gives 4R.",
        difficulty: 1
      },
      {
        id: "l4-execution-models-q2",
        conceptId: "l4-execution-models",
        type: "calc",
        prompt: "Model A wins 40% of the time with an average win of 2.5R and average loss of 1R. What is its expectancy in R per trade?",
        options: [],
        answer: -1,
        numericAnswer: 0.4,
        tolerance: 0.01,
        unit: "R",
        explanation: "E[R] = p × avgWin − (1 − p) × avgLoss = 0.40 × 2.5 − 0.60 × 1 = 1.00 − 0.60 = +0.40R. A common slip is to use 0.40 for the loss probability as well, which gives 0.60R.",
        difficulty: 2
      },
      {
        id: "l4-execution-models-q3",
        conceptId: "l4-execution-models",
        type: "mcq",
        prompt: "Your backtest assumes every limit order at the retest is filled, but live you often miss fills. What is the likely effect?",
        options: [
          "Live results will match the backtest exactly",
          "The backtest probably understates performance",
          "Missed fills only affect losing trades",
          "The backtest probably overstates performance, because some of the strongest moves never return to your limit"
        ],
        answer: 3,
        explanation: "Trades that never retrace are often the strongest runners, so ignoring missed fills tends to inflate results. Results will not match exactly, missed fills affect winners at least as much as losers, and understatement is the opposite of the typical bias.",
        difficulty: 3
      },
      {
        id: "l4-execution-models-q4",
        conceptId: "l4-execution-models",
        type: "truefalse",
        prompt: "A model with a 60% win rate is always better than a model with a 40% win rate.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. Win rate ignores the size of wins and losses. A 40% model averaging +2.5R wins (E = +0.40R) beats a 60% model with 1:1 trades (E = +0.20R).",
        difficulty: 1
      },
      {
        id: "l4-execution-models-q5",
        conceptId: "l4-execution-models",
        type: "scenario",
        prompt: "Mid-trade, price moves halfway to your stop. You feel sure it will turn, so you consider moving the stop 15 pips further away. What does your execution model say?",
        options: [
          "Move it — giving the trade room is good management",
          "Remove the stop entirely",
          "Double the position to improve the average price",
          "Keep the stop as planned; widening it changes your risk and the model's statistics"
        ],
        answer: 3,
        explanation: "The stop was placed where the idea is wrong. Widening it increases the loss beyond 1R and makes your recorded results meaningless. Removing the stop or adding to a loser increases risk exactly when the evidence is moving against you.",
        difficulty: 1
      },
      {
        id: "l4-execution-models-q6",
        conceptId: "l4-execution-models",
        type: "mcq",
        prompt: "Which is an example of a 'no-trade' rule inside an execution model?",
        options: [
          "Take every setup that appears",
          "Enter at market whenever price looks strong",
          "No new entries within 15 minutes of a high-impact news release",
          "Close all winners at +0.5R"
        ],
        answer: 2,
        explanation: "No-trade rules specify conditions where the model is switched off, such as around scheduled news. Taking every setup is the opposite; entering when price 'looks strong' is not objective; closing winners at +0.5R is a management rule, not a no-trade rule.",
        difficulty: 1
      }
    ],
    videoQueries: [
      "trade execution model entry stop target rules",
      "R multiple trading explained",
      "limit order vs market order backtest missed fills"
    ]
  },
  {
    id: "l4-news-fundamentals",
    level: 4,
    module: "Building a View",
    title: "Economic news and fundamentals",
    short: "Understand how CPI, NFP and central-bank decisions move markets — and how surprises, spreads and slippage affect your risk.",
    skills: ["risk", "execution"],
    minutes: 24,
    beginner: [
      "Scheduled economic releases can move markets sharply in seconds. The big ones for most traders are inflation (CPI), the US jobs report (Non-Farm Payrolls, NFP), and central-bank interest-rate decisions such as the US Federal Reserve's FOMC meetings or the Bank of England's Monetary Policy Committee. An economic calendar lists the time, the previous figure and the forecast (consensus) for each release.",
      "What moves price is usually the surprise — the difference between the actual number and what was expected — rather than the number itself. If economists expect CPI of 3.0% and it prints 3.0%, the reaction may be small even though inflation is 'high'. If it prints 3.4%, the market must reprice quickly. A strong number that was fully expected can even see price move the 'wrong' way as traders who positioned early take profits.",
      "Around releases, spreads widen and orders may fill at worse prices than you asked for. A EUR/USD spread that is normally 0.8 pips can briefly jump to several pips. If you hold one standard lot (about $10 per pip) and the spread widens to 6 pips, simply entering costs $60. A 15-pip stop can be filled 10 pips worse, turning a planned −1R loss into roughly −1.7R."
    ],
    advanced: [
      "Markets price expectations continuously, so the informative quantity is the standardised surprise: (actual − consensus), often compared with the typical size of past surprises. Revisions to prior figures, the composition of the report (for NFP, wage growth and the unemployment rate alongside the headline) and forward guidance in central-bank statements can dominate the headline. For rate decisions, the decision itself is often fully priced; the press conference, vote split and projections can carry more surprise than the rate change.",
      "The microstructure around releases is hostile to retail execution. Liquidity providers pull quotes in the seconds before the number, spreads widen, and the first move can reverse violently — the whipsaw. Stop orders become market orders when triggered and can fill far beyond their level (gap or slippage risk). A sound risk process either stays flat through tier-one releases, reduces size so that a stop filled at several times its distance remains tolerable, or uses wider, volatility-based stops with correspondingly smaller positions. Never assume the stop price is the worst-case price.",
      "Fundamentals also shape the backdrop over weeks: the path of interest-rate expectations, relative growth and risk sentiment can sustain trends that technical setups ride. But retail traders rarely have an informational edge on the release itself. The honest default is to treat news as a volatility event to be managed, not a prediction game — and to log news-time trades separately so you can see their real contribution after costs."
    ],
    keyTerms: [
      { term: "CPI", def: "Consumer Price Index — a measure of inflation in consumer prices, closely watched by central banks." },
      { term: "NFP", def: "Non-Farm Payrolls — the monthly US employment report, released with unemployment and wage data." },
      { term: "FOMC", def: "Federal Open Market Committee — the US Federal Reserve body that sets interest-rate policy." },
      { term: "Consensus", def: "The median forecast of economists for an upcoming release." },
      { term: "Surprise", def: "The difference between the actual release and the consensus forecast." },
      { term: "Spread widening", def: "A temporary increase in the bid–ask spread as liquidity thins around news." }
    ],
    identify: [
      "Check the economic calendar each morning for high-impact events in the currencies or indices you trade.",
      "Note the consensus and previous values so you can judge the surprise when the number prints.",
      "Watch for spread widening and thinning liquidity in the minutes before the release.",
      "Look for a fast spike in one direction followed by a sharp reversal (whipsaw) on the chart.",
      "For central banks, note the time of the statement and the press conference separately."
    ],
    useful: [
      "Avoiding being caught in a trade with a tight stop at release time.",
      "Explaining sudden volatility regime changes on your charts.",
      "Understanding the broader backdrop of interest-rate expectations that can sustain trends.",
      "Planning reduced size or no-trade windows around tier-one events."
    ],
    fails: [
      "When traders try to predict the number and trade the first spike, often getting whipsawed.",
      "When stops are assumed to fill exactly at their price during a fast market.",
      "When the headline looks strong but details or revisions point the other way.",
      "When the release was fully priced in and the reaction is muted or opposite to intuition."
    ],
    mistakes: [
      "Ignoring the calendar and being surprised by a release in the middle of a trade.",
      "Judging the number as 'good' or 'bad' without comparing it to consensus.",
      "Entering at market seconds after the release, when spreads are at their widest.",
      "Holding normal size through a central-bank decision with a tight stop.",
      "Trying to recover a news loss by immediately trading the next spike with bigger size."
    ],
    examples: [
      { scenario: "news-spike", direction: "bull", outcome: "failure", seed: 4501, caption: "A bullish spike on the release reverses sharply, stopping out traders who chased the first move." },
      { scenario: "news-spike", direction: "bear", outcome: "success", seed: 4502, caption: "After the initial whipsaw settles, price trends in the direction of the surprise." }
    ],
    exercises: [
      {
        title: "Replay a news whipsaw",
        steps: [
          "Open a news-spike scenario in replay mode.",
          "Pause just before the spike and write down where a 15-pip stop would sit for a long and a short.",
          "Step forward and note whether both stops would have been hit during the whipsaw.",
          "Write one rule you will follow around high-impact releases."
        ],
        practice: { mode: "replay", scenario: "news-spike" }
      },
      {
        title: "Cost of trading the release",
        steps: [
          "Open the Risk Calculators and enter a normal position for a 15-pip stop.",
          "Recalculate the loss if the stop fills 10 pips worse and the spread is 5 pips wider.",
          "Express that loss as an R-multiple.",
          "Decide what size, if any, would keep this worst case within your normal 1R."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-news-fundamentals-q1",
        conceptId: "l4-news-fundamentals",
        type: "mcq",
        prompt: "Consensus for CPI is 3.0%. The actual prints at 3.0%. What is the most likely reason the reaction is small?",
        options: [
          "Inflation data never moves markets",
          "There was no surprise; the figure was already priced in",
          "Spreads were too narrow",
          "CPI is only released annually"
        ],
        answer: 1,
        explanation: "Markets react mainly to the difference between actual and expectations. An in-line print contains little new information. CPI does move markets when it surprises, spreads typically widen rather than narrow, and CPI is released monthly.",
        difficulty: 1
      },
      {
        id: "l4-news-fundamentals-q2",
        conceptId: "l4-news-fundamentals",
        type: "calc",
        prompt: "You trade 1 standard lot of EUR/USD at about $10 per pip. At the release, the spread widens to 6 pips. What does the spread alone cost you to enter, in dollars?",
        options: [],
        answer: -1,
        numericAnswer: 60,
        tolerance: 0.5,
        unit: "$",
        explanation: "Cost = spread in pips × value per pip = 6 × $10 = $60. With the normal 0.8-pip spread it would be about $8, so the news spread is roughly 7–8 times more expensive. Forgetting that you pay the spread on entry is a common oversight.",
        difficulty: 1
      },
      {
        id: "l4-news-fundamentals-q3",
        conceptId: "l4-news-fundamentals",
        type: "calc",
        prompt: "Your planned stop is 15 pips (1R). During NFP it fills with 10 pips of slippage. What is the realised loss in R?",
        options: [],
        answer: -1,
        numericAnswer: 1.67,
        tolerance: 0.02,
        unit: "R",
        explanation: "Actual loss = 15 + 10 = 25 pips. In R, 25 / 15 ≈ 1.67R. A tempting wrong answer is 1R, which assumes the stop fills at its price — something you cannot rely on in a fast market.",
        difficulty: 2
      },
      {
        id: "l4-news-fundamentals-q4",
        conceptId: "l4-news-fundamentals",
        type: "truefalse",
        prompt: "A stop-loss order guarantees that your loss will not exceed the distance to the stop.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. A standard stop becomes a market order when triggered and fills at the next available price. Around news or gaps that can be far beyond the stop. Only a guaranteed stop (where offered, usually at a cost) limits the fill price.",
        difficulty: 1
      },
      {
        id: "l4-news-fundamentals-q5",
        conceptId: "l4-news-fundamentals",
        type: "scenario",
        prompt: "An FOMC decision is due in 10 minutes. You are long with a tight 8-pip stop at normal size. What is the most capital-preserving action?",
        options: [
          "Add to the position before the release to profit from the move",
          "Remove the stop so you are not whipsawed",
          "Hold as is; stops always work",
          "Close or reduce the position, or accept a plan where a much worse fill is still within your risk limit"
        ],
        answer: 3,
        explanation: "A tight stop at full size is vulnerable to spread widening and slippage. Reducing or closing keeps worst-case loss acceptable. Adding size increases exposure to an unpredictable event; removing the stop exposes you to unlimited loss; and stops do not guarantee fills.",
        difficulty: 2
      },
      {
        id: "l4-news-fundamentals-q6",
        conceptId: "l4-news-fundamentals",
        type: "mcq",
        prompt: "During an NFP release, the headline jobs figure beats consensus, but average hourly earnings miss and the prior month is revised sharply lower. What does this illustrate?",
        options: [
          "Only the headline number ever matters",
          "NFP never affects currencies",
          "The release should be ignored by all traders",
          "The details and revisions can outweigh the headline, so the reaction may differ from the headline's direction"
        ],
        answer: 3,
        explanation: "Markets weigh the whole report. Weak wages and downward revisions can offset a strong headline. Focusing only on the headline is a common mistake; NFP clearly can affect currencies; and the point is to manage risk around it, not to ignore it.",
        difficulty: 3
      }
    ],
    videoQueries: [
      "how CPI and NFP affect forex markets explained",
      "actual vs forecast economic calendar trading",
      "slippage and spread widening during news"
    ]
  },
  {
    id: "l4-regimes",
    level: 4,
    module: "Building a View",
    title: "Market regimes",
    short: "Recognise trending, ranging, high- and low-volatility conditions, and why the same strategy behaves differently in each.",
    skills: ["structure", "technical"],
    minutes: 22,
    beginner: [
      "A market regime is the general 'mood' or behaviour of price over a period. The four you will meet most are: trending (clear higher highs and higher lows, or the reverse), ranging (price bouncing between support and resistance), high volatility (large, fast candles) and low volatility (small, quiet candles). Trend and volatility are separate dimensions, so you can have a quiet trend or a wild range.",
      "Strategies are built for particular regimes. A breakout or trend-following approach does well when moves extend, but in a range it keeps buying the top and selling the bottom. A range-fade approach does the opposite: it thrives between clear levels and gets run over when a trend starts.",
      "A hypothetical illustration: a trend-pullback strategy might win 55% of trades at +1.5R in trending weeks, giving an expectancy of 0.55 × 1.5 − 0.45 × 1 = +0.375R per trade. If, in ranging weeks, its win rate falls to 35% with the same payoff, expectancy becomes 0.35 × 1.5 − 0.65 × 1 = −0.125R. Same rules, opposite result — which is why identifying the regime matters."
    ],
    advanced: [
      "Regimes can be described with simple, testable measures: trend via the slope of a moving average or the sequence of swing points; volatility via ATR relative to its own longer-term average (for example, 14-day ATR divided by its 100-day average); ranging via the efficiency of the move — net distance travelled divided by the sum of absolute bar-to-bar moves. None of these is perfect, and all lag, but explicit measures let you split your backtest by regime and see where your edge actually lives.",
      "Regime shifts are where most strategies take their worst drawdowns, because the conditions that produced past results quietly disappear. A strategy tuned on a long low-volatility trend can look excellent in-sample and then fail when volatility doubles. Walk-forward testing across several different regimes, and reporting performance per regime rather than one blended number, gives a more honest picture than a single headline result.",
      "A regime filter is itself a rule that must be tested, and it adds lag: by the time a trend is confirmed, part of the move is gone. The aim is not to predict regime changes perfectly but to reduce exposure when the evidence says your strategy's favourable conditions are absent — for example, trading smaller or standing aside when your range strategy sees ATR expanding sharply."
    ],
    keyTerms: [
      { term: "Market regime", def: "A persistent state of market behaviour, such as trending, ranging, high-volatility or low-volatility." },
      { term: "Trending regime", def: "A period where price makes consistent directional progress through successive swings." },
      { term: "Ranging regime", def: "A period where price oscillates between relatively stable support and resistance." },
      { term: "Regime shift", def: "A transition from one regime to another, often where strategies suffer their deepest drawdowns." },
      { term: "Efficiency ratio", def: "Net price change divided by the sum of absolute price changes; higher values indicate trendier movement." }
    ],
    identify: [
      "Check whether swing highs and lows are progressing in one direction or overlapping.",
      "Compare current ATR with its longer-term average to gauge relative volatility.",
      "Look at moving-average slope and whether price keeps crossing it.",
      "Note whether horizontal levels are being respected repeatedly (range) or broken and left behind (trend).",
      "Watch for scheduled events that might trigger a regime shift."
    ],
    useful: [
      "Choosing which of your strategies, if any, to run this week.",
      "Splitting backtest and journal results by regime to see where your edge lies.",
      "Adjusting position size when volatility changes.",
      "Explaining a run of losses that coincides with a change in conditions, rather than abandoning a sound process impulsively."
    ],
    fails: [
      "At the turning points, when indicators still describe the old regime.",
      "When the regime measure is tuned on the same data used to evaluate the strategy (look-ahead or overfitting).",
      "In mixed conditions, such as a choppy trend, where categories blur.",
      "When regime labels are assigned in hindsight to excuse losses."
    ],
    mistakes: [
      "Running a trend strategy in a clear range and blaming the strategy for 'stopping working'.",
      "Treating trend and volatility as the same thing.",
      "Switching strategies after every few losses, always one step behind the regime.",
      "Reporting one blended performance figure that hides poor results in a particular regime.",
      "Assuming the current regime will last indefinitely."
    ],
    examples: [
      { scenario: "trend", direction: "bull", outcome: "success", seed: 4601, caption: "A clean trending regime where pullback entries are rewarded." },
      { scenario: "range", direction: "bear", outcome: "success", seed: 4602, caption: "A ranging regime where fading the top of the box works and breakouts fail." },
      { scenario: "volatility", direction: "bull", outcome: "failure", seed: 4603, caption: "A quiet regime abruptly expands; a strategy sized for low volatility suffers larger-than-planned swings." }
    ],
    exercises: [
      {
        title: "Name the regime",
        steps: [
          "Open a range scenario and a trend scenario side by side in the practice area.",
          "For each, write the regime (trend/range) and relative volatility (high/low).",
          "List two measurable clues that support each label.",
          "State which of your strategies would suit each chart, if any."
        ],
        practice: { mode: "identify", scenario: "range" }
      },
      {
        title: "Split your results by regime",
        steps: [
          "In the Trading Journal, tag each past trade with the regime at entry.",
          "Calculate expectancy in R separately for trending and ranging trades.",
          "Note the sample size in each group and whether the difference is meaningful.",
          "Write one rule about when you will reduce size or stand aside."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-regimes-q1",
        conceptId: "l4-regimes",
        type: "calc",
        prompt: "Hypothetical: in trending conditions a strategy wins 55% of trades with an average win of 1.5R and average loss of 1R. What is its expectancy in R?",
        options: [],
        answer: -1,
        numericAnswer: 0.375,
        tolerance: 0.005,
        unit: "R",
        explanation: "E[R] = 0.55 × 1.5 − 0.45 × 1 = 0.825 − 0.45 = +0.375R. A tempting error is 0.55 × 1.5 − 0.55 × 1 = 0.275R, which wrongly uses the win rate for losses.",
        difficulty: 2
      },
      {
        id: "l4-regimes-q2",
        conceptId: "l4-regimes",
        type: "calc",
        prompt: "The same strategy in ranging conditions wins only 35% of trades with the same 1.5R average win and 1R average loss. What is its expectancy in R? (Negative answers allowed.)",
        options: [],
        answer: -1,
        numericAnswer: -0.125,
        tolerance: 0.005,
        unit: "R",
        explanation: "E[R] = 0.35 × 1.5 − 0.65 × 1 = 0.525 − 0.65 = −0.125R. The break-even win rate at 1:1.5 is 1/(1 + 1.5) = 40%, so 35% is below it — the same rules lose money in this regime.",
        difficulty: 2
      },
      {
        id: "l4-regimes-q3",
        conceptId: "l4-regimes",
        type: "truefalse",
        prompt: "A market can be trending and low-volatility at the same time.",
        options: ["True", "False"],
        answer: 0,
        explanation: "True. Trend describes direction and persistence; volatility describes the size of moves. A slow, steady grind higher is a low-volatility trend. Treating the two as one dimension leads to poor strategy selection.",
        difficulty: 1
      },
      {
        id: "l4-regimes-q4",
        conceptId: "l4-regimes",
        type: "mcq",
        prompt: "Why is reporting a single blended backtest result potentially misleading?",
        options: [
          "It can hide a strategy losing heavily in one regime and winning in another, so future results depend on which regime comes next",
          "Blended results are always lower than real results",
          "Backtests should never be summarised",
          "Regimes do not affect strategy performance"
        ],
        answer: 0,
        explanation: "A blended number averages over regimes; if the future mix differs, results can differ sharply. Blended results are not always lower; summaries are fine if they are broken down honestly; and regimes clearly can affect performance.",
        difficulty: 2
      },
      {
        id: "l4-regimes-q5",
        conceptId: "l4-regimes",
        type: "scenario",
        prompt: "Your range-fade strategy has lost five trades in a row. Looking back, price has broken out of the range, ATR has doubled and swings are making consistent higher highs. What is the most evidence-based response?",
        options: [
          "Double the size on the next fade to recover the losses",
          "Abandon trading permanently",
          "Keep trading exactly as before without reviewing anything",
          "Recognise a likely regime shift, reduce size or stand aside until conditions match the strategy's tested regime"
        ],
        answer: 3,
        explanation: "The evidence points to a shift from range to trend with higher volatility, which is unfavourable for a range-fade. Reducing exposure is prudent. Increasing size to recover is dangerous; quitting permanently over one regime shift is an overreaction; ignoring clear evidence is not a process.",
        difficulty: 2
      },
      {
        id: "l4-regimes-q6",
        conceptId: "l4-regimes",
        type: "mcq",
        prompt: "Which measure best helps you judge whether the current volatility is high or low?",
        options: [
          "The current price level",
          "The number of indicators on the chart",
          "Current ATR compared with its own longer-term average",
          "Yesterday's closing price"
        ],
        answer: 2,
        explanation: "Volatility is relative: comparing ATR to its longer-term average shows whether moves are larger or smaller than usual. Price level, indicator count and a single close say nothing about the typical range of movement.",
        difficulty: 1
      }
    ],
    videoQueries: [
      "market regimes trending vs ranging explained",
      "regime filter trading strategy",
      "volatility regime ATR trading"
    ]
  },
  {
    id: "l4-volatility",
    level: 4,
    module: "Building a View",
    title: "Volatility",
    short: "Measure how much price typically moves with ATR, and adapt stops and position size so each trade risks the same amount.",
    skills: ["risk", "technical"],
    minutes: 22,
    beginner: [
      "Volatility describes how much price typically moves. A common measure is the Average True Range (ATR), which averages each candle's true range — the largest of the high minus low, the high minus the previous close, or the previous close minus the low — usually over 14 periods. If EUR/USD has a daily ATR of 70 pips, an average day covers about 70 pips from high to low.",
      "Volatility matters because it decides how much room a trade needs. A 10-pip stop might be sensible when ATR is 8 pips on your chart, but it will be hit by ordinary noise when ATR is 30 pips. Rather than using the same stop distance all the time, many traders base stops on a multiple of ATR, such as 1.5 × ATR.",
      "When the stop widens, the position must shrink so the money at risk stays the same. Example: on a £10,000 account risking 1% (£100), with ATR at 20 pips and a stop of 1.5 × ATR = 30 pips, at £10 per pip per standard lot you trade £100 ÷ (30 × £10) ≈ 0.33 lots. If ATR doubles to 40 pips, the stop becomes 60 pips and the size halves to about 0.17 lots. Same £100 risk, different size."
    ],
    advanced: [
      "Volatility clusters: calm periods tend to be followed by calm periods and turbulent periods by turbulent ones, though transitions can be abrupt, especially around news. ATR is a backward-looking average, so it lags at the start of an expansion. During a volatility shock, yesterday's ATR understates today's risk — one reason to reduce size or stand aside when realised ranges are expanding much faster than ATR.",
      "Volatility-scaled sizing aims to equalise risk per trade, not profit per trade. Position size = (account × risk%) / (stop distance × value per pip or point). With an ATR-based stop, size is inversely proportional to ATR, so a portfolio of instruments or a single instrument across regimes carries roughly comparable risk per position. This does not protect against gaps or slippage beyond the stop; in tail events, losses can exceed 1R regardless of how carefully you sized.",
      "Targets should scale with volatility too. A fixed 30-pip target may be easy in a 120-pip-ATR market and unrealistic in a 25-pip one. Expressing both stops and targets in ATR multiples keeps the model's R:R consistent across regimes, and lets you test whether your edge is stable when volatility changes — an important robustness check before going live."
    ],
    keyTerms: [
      { term: "Volatility", def: "The typical size of price movements over a given period." },
      { term: "Average True Range (ATR)", def: "An average of true ranges, commonly over 14 periods, used to measure volatility." },
      { term: "True range", def: "The greatest of high − low, |high − previous close| and |low − previous close|." },
      { term: "Volatility clustering", def: "The tendency for high-volatility and low-volatility periods to persist." },
      { term: "Volatility-scaled sizing", def: "Adjusting position size so that a volatility-based stop always risks the same amount of money." }
    ],
    identify: [
      "Add a 14-period ATR and compare its current value with its average over the past few months.",
      "Look for candle ranges expanding well beyond recent norms.",
      "Check the calendar for events likely to trigger a volatility expansion.",
      "Notice compression — several unusually small candles — which can precede an expansion."
    ],
    useful: [
      "Placing stops outside normal noise rather than at arbitrary distances.",
      "Keeping risk per trade constant when conditions change.",
      "Setting realistic targets relative to typical movement.",
      "Recognising when conditions have moved outside the range your strategy was tested in."
    ],
    fails: [
      "At the start of a volatility shock, because ATR lags.",
      "During gaps and news, when losses can exceed the stop regardless of ATR.",
      "When ATR is used on a timeframe that does not match the trade's holding period.",
      "When the trader widens the stop for volatility but forgets to reduce size."
    ],
    mistakes: [
      "Using the same pip stop in every market condition.",
      "Widening stops in volatile markets without reducing position size.",
      "Assuming low volatility will continue indefinitely and sizing up.",
      "Using a daily ATR to set a stop for a 5-minute scalp.",
      "Treating volatility as direction — big candles do not tell you which way the next move goes."
    ],
    examples: [
      { scenario: "volatility", direction: "bull", outcome: "success", seed: 4701, caption: "Compression gives way to an expansion; an ATR-scaled stop survives the noise and the trend runs." },
      { scenario: "volatility", direction: "bear", outcome: "failure", seed: 4702, caption: "A stop sized for the quiet regime is hit immediately when volatility expands." }
    ],
    exercises: [
      {
        title: "Size by ATR",
        steps: [
          "Open the Risk Calculators.",
          "Enter a £10,000 account, 1% risk, a stop of 1.5 × ATR with ATR at 20 pips, and £10 per pip per lot.",
          "Record the position size, then repeat with ATR at 40 pips.",
          "Confirm that the money at risk is identical in both cases."
        ]
      },
      {
        title: "Spot the volatility shift",
        steps: [
          "Open a volatility scenario in predict mode.",
          "Mark where compression starts and estimate when expansion might begin.",
          "Decide whether a fixed 10-pip stop would survive the expansion.",
          "Reveal the outcome and note how ATR lagged the move."
        ],
        practice: { mode: "predict", scenario: "volatility" }
      }
    ],
    quiz: [
      {
        id: "l4-volatility-q1",
        conceptId: "l4-volatility",
        type: "calc",
        prompt: "Account £10,000, risk 1%. ATR is 20 pips and your stop is 1.5 × ATR. Value is £10 per pip per standard lot. What position size in lots keeps risk at 1%?",
        options: [],
        answer: -1,
        numericAnswer: 0.333,
        tolerance: 0.01,
        unit: "lots",
        explanation: "Risk = £10,000 × 1% = £100. Stop = 1.5 × 20 = 30 pips. Size = £100 / (30 × £10) = 0.333 lots. A common mistake is to use 20 pips (the ATR) instead of the 30-pip stop, giving 0.5 lots and 1.5% real risk.",
        difficulty: 2
      },
      {
        id: "l4-volatility-q2",
        conceptId: "l4-volatility",
        type: "calc",
        prompt: "Same account and rules, but ATR doubles to 40 pips (stop = 1.5 × ATR). What is the new position size in lots?",
        options: [],
        answer: -1,
        numericAnswer: 0.167,
        tolerance: 0.01,
        unit: "lots",
        explanation: "Stop = 1.5 × 40 = 60 pips. Size = £100 / (60 × £10) = 0.1667 lots. Doubling the stop halves the size, keeping the money at risk at £100. Keeping 0.333 lots would double the risk to £200.",
        difficulty: 2
      },
      {
        id: "l4-volatility-q3",
        conceptId: "l4-volatility",
        type: "mcq",
        prompt: "Which is the correct definition of true range?",
        options: [
          "Close minus open",
          "The greatest of high − low, |high − previous close| and |low − previous close|",
          "The average of the last 14 closes",
          "High minus open"
        ],
        answer: 1,
        explanation: "True range includes gaps by comparing with the previous close. Close minus open is the body size; an average of closes is a moving average; high minus open ignores the rest of the candle.",
        difficulty: 1
      },
      {
        id: "l4-volatility-q4",
        conceptId: "l4-volatility",
        type: "truefalse",
        prompt: "A rising ATR tells you price is about to move upwards.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. ATR measures the size of moves, not their direction. A rising ATR can accompany a crash just as easily as a rally.",
        difficulty: 1
      },
      {
        id: "l4-volatility-q5",
        conceptId: "l4-volatility",
        type: "scenario",
        prompt: "Volatility has expanded and your usual 15-pip stop keeps getting hit by noise. A trader suggests widening to 30 pips but keeping the same lot size. What is the problem?",
        options: [
          "There is no problem; a wider stop is always safer",
          "The stop should be tightened to 5 pips instead",
          "The money at risk doubles; to keep risk constant the size must be halved",
          "Lot size should be doubled to compensate"
        ],
        answer: 2,
        explanation: "Doubling the stop at the same size doubles the loss if hit. A wider stop is only 'safer' when size is reduced accordingly. Tightening to 5 pips would be hit even more by noise; doubling size makes risk four times larger.",
        difficulty: 2
      },
      {
        id: "l4-volatility-q6",
        conceptId: "l4-volatility",
        type: "mcq",
        prompt: "Why can ATR understate risk at the start of a volatility shock?",
        options: [
          "Because ATR is an average of past ranges and lags sudden changes",
          "Because ATR only works on daily charts",
          "Because ATR ignores high and low prices",
          "Because ATR measures direction"
        ],
        answer: 0,
        explanation: "ATR averages recent history, so it reacts only gradually to sudden expansions. It works on any timeframe, uses highs and lows explicitly, and does not measure direction.",
        difficulty: 2
      }
    ],
    videoQueries: [
      "average true range ATR stop loss position sizing",
      "volatility based position sizing explained",
      "volatility clustering trading"
    ]
  },
  // ---------------------------------------------------------------------------
  // EVIDENCE & STATISTICS
  // ---------------------------------------------------------------------------
  {
    id: "l4-backtesting",
    level: 4,
    module: "Evidence & Statistics",
    title: "Backtesting",
    short: "Test a fully specified rule set on historical data honestly — and understand the biases that make backtests look better than reality.",
    skills: ["execution", "risk"],
    minutes: 30,
    beginner: [
      "Backtesting means applying a strategy's exact rules to past price data to see how it would have performed. You record every trade the rules would have taken — entry, stop, target and result — and then summarise: number of trades, win rate, average win and loss, expectancy, drawdown.",
      "The rules must be written down before you start so you cannot bend them as you scroll. 'Buy at good support' is not testable. 'Buy at a limit order on the first retest of a broken daily high, stop 5 pips below the retest low, target 2R' is testable.",
      "Sample size matters a lot. If you test 20 trades and win 10 (50%), the uncertainty is large: the standard error is about √(0.5 × 0.5 ÷ 20) ≈ 0.11, or ±11 percentage points. Your 'true' win rate could easily be 39% or 61%. With 100 trades at 50% it narrows to ±5 points. Aim for at least 100 trades before drawing firm conclusions, and more if the strategy is complex."
    ],
    advanced: [
      "Most backtests fail live because of bias, not bad luck. Look-ahead bias uses information that was not available at the time — for example, using a candle's close to trigger an entry at its open, or a swing point that was only confirmed several bars later. Survivorship bias tests only instruments that still exist today, silently excluding failures. Overfitting (curve-fitting) tunes parameters until the system fits past noise; the more parameters and the more variations you try, the more likely the best result is luck. Data-snooping across many ideas has the same effect even if each individual test looks clean.",
      "Defend against these with structure. Split data into in-sample (for developing and tuning) and out-of-sample (touched once, at the end). Walk-forward testing repeats this: optimise on a window, test on the next unseen window, roll forward, and judge only the stitched-together out-of-sample results. Prefer robust parameter regions — where neighbouring settings perform similarly — to sharp peaks. Include realistic spreads, commissions, slippage and missed fills; a system that earns +0.1R gross can easily be negative after costs.",
      "Report results with uncertainty. The standard error of a win rate is ≈ √(p(1 − p)/n); for 100 trades at 40% that is √(0.24/100) ≈ 4.9 points. Also report expectancy, profit factor (gross profit ÷ gross loss), maximum drawdown and the longest losing streak, broken down by regime. A backtest is evidence about the past under assumptions — not a promise — and its job is to kill bad ideas cheaply before real money is involved."
    ],
    keyTerms: [
      { term: "Backtest", def: "Applying fixed strategy rules to historical data to estimate past performance." },
      { term: "Look-ahead bias", def: "Using information in a test that would not have been available at the time of the decision." },
      { term: "Survivorship bias", def: "Distortion from testing only assets or strategies that survived, ignoring those that failed or were delisted." },
      { term: "Overfitting / curve-fitting", def: "Tuning rules and parameters so closely to past data that they capture noise rather than a real edge." },
      { term: "In-sample / out-of-sample", def: "Data used to build and tune the system versus untouched data used to evaluate it." },
      { term: "Walk-forward testing", def: "Repeatedly optimising on one window and testing on the next unseen window, rolling forward through time." }
    ],
    identify: [
      "Check that every rule is objective enough that two people would take the same trades.",
      "Verify that each signal uses only data available at the moment of the decision.",
      "Confirm costs (spread, commission, slippage) and missed fills are included.",
      "Check the number of trades and calculate the standard error of the win rate.",
      "Confirm that a separate out-of-sample period exists and was not used for tuning."
    ],
    useful: [
      "Rejecting weak ideas before risking money.",
      "Learning how a strategy behaves: typical drawdowns, losing streaks and regime sensitivity.",
      "Building confidence to follow rules during inevitable losing runs.",
      "Comparing variations of a strategy on the same data, with out-of-sample validation."
    ],
    fails: [
      "When rules are discretionary and applied with hindsight.",
      "When parameters are tuned on all available data, leaving no genuine out-of-sample test.",
      "When costs and slippage are ignored.",
      "When the test period covers only one regime that does not persist."
    ],
    mistakes: [
      "Stopping after 20–30 trades and treating the win rate as precise.",
      "Changing the rules mid-test after a few losses.",
      "Trying dozens of parameter combinations and reporting only the best.",
      "Using a swing point that was only visible later (look-ahead).",
      "Ignoring spread and slippage, especially on short timeframes."
    ],
    examples: [],
    exercises: [
      {
        title: "A 100-trade honest backtest",
        steps: [
          "Write your rule set in full in the Backtesting centre before looking at any charts.",
          "Run it over at least 100 trades, including spread and a slippage allowance.",
          "Record win rate, average win and loss in R, expectancy, profit factor and maximum drawdown.",
          "Calculate the standard error of the win rate and write the ±1 SE range."
        ]
      },
      {
        title: "In-sample versus out-of-sample",
        steps: [
          "In the Backtesting centre, split your data into an earlier 70% and a later 30%.",
          "Tune one parameter only on the earlier 70%.",
          "Run the chosen setting once on the later 30% and compare expectancy.",
          "If out-of-sample expectancy collapses, note this as a sign of overfitting in your Trading Journal."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-backtesting-q1",
        conceptId: "l4-backtesting",
        type: "calc",
        prompt: "A backtest has 20 trades with a 50% win rate. What is the standard error of the win rate in percentage points? (SE ≈ √(p(1−p)/n))",
        options: [],
        answer: -1,
        numericAnswer: 11.18,
        tolerance: 0.2,
        unit: "percentage points",
        explanation: "SE = √(0.5 × 0.5 / 20) = √0.0125 ≈ 0.1118, about ±11.2 points. The true rate could plausibly be 39–61% at ±1 SE. Forgetting the square root gives 1.25 points, which badly understates uncertainty.",
        difficulty: 2
      },
      {
        id: "l4-backtesting-q2",
        conceptId: "l4-backtesting",
        type: "calc",
        prompt: "A larger backtest has 100 trades with a 40% win rate. What is the standard error of the win rate in percentage points?",
        options: [],
        answer: -1,
        numericAnswer: 4.9,
        tolerance: 0.1,
        unit: "percentage points",
        explanation: "SE = √(0.4 × 0.6 / 100) = √0.0024 ≈ 0.049, i.e. about ±4.9 points. Five times more trades than 20 narrows the SE by roughly √5 ≈ 2.2 times, not by five times.",
        difficulty: 2
      },
      {
        id: "l4-backtesting-q3",
        conceptId: "l4-backtesting",
        type: "mcq",
        prompt: "Your rule enters at the open of a candle when that same candle closes above a level. What bias is this?",
        options: ["Survivorship bias", "Look-ahead bias", "Confirmation bias", "Recency bias"],
        answer: 1,
        explanation: "At the open you cannot know the close, so the test uses future information — look-ahead bias. Survivorship bias concerns which instruments are included; confirmation and recency are psychological biases rather than this data error.",
        difficulty: 2
      },
      {
        id: "l4-backtesting-q4",
        conceptId: "l4-backtesting",
        type: "scenario",
        prompt: "You try 60 combinations of two moving-average lengths and report the single best, which shows a profit factor of 2.4. It has never been run on unseen data. What is the most accurate assessment?",
        options: [
          "It is a proven edge with a profit factor of 2.4",
          "The result is likely inflated by overfitting and data-snooping; it needs out-of-sample or walk-forward validation",
          "It should be traded at higher risk because the profit factor is high",
          "It proves moving averages work on every market"
        ],
        answer: 1,
        explanation: "Selecting the best of many trials favours luck. Without unseen data the result is not evidence of a real edge. Trading it at higher risk compounds the danger, and one optimised result says nothing about all markets.",
        difficulty: 3
      },
      {
        id: "l4-backtesting-q5",
        conceptId: "l4-backtesting",
        type: "truefalse",
        prompt: "Testing a stock strategy only on companies currently in an index can introduce survivorship bias.",
        options: ["True", "False"],
        answer: 0,
        explanation: "True. Companies that failed or were removed from the index are excluded, so the test universe is skewed towards winners, which tends to flatter results.",
        difficulty: 2
      },
      {
        id: "l4-backtesting-q6",
        conceptId: "l4-backtesting",
        type: "mcq",
        prompt: "What best describes walk-forward testing?",
        options: [
          "Testing on all data at once and reporting the total",
          "Trading live with real money immediately",
          "Repeatedly optimising on one window and evaluating on the next unseen window, rolling forward and judging the combined out-of-sample results",
          "Moving the stop-loss forward as the trade progresses"
        ],
        answer: 2,
        explanation: "Walk-forward testing simulates how you would actually develop and deploy a system through time. Testing on everything at once offers no unseen data; live trading is forward testing with risk; moving a stop is trade management.",
        difficulty: 2
      }
    ],
    videoQueries: [
      "how to backtest a trading strategy properly",
      "overfitting look-ahead bias backtesting explained",
      "walk-forward analysis in-sample out-of-sample"
    ]
  },
  {
    id: "l4-forward-testing",
    level: 4,
    module: "Evidence & Statistics",
    title: "Forward testing",
    short: "Run your rules in real time — on demo or at minimum risk — to check that backtest results survive real execution and real emotions.",
    skills: ["execution", "psychology"],
    minutes: 20,
    beginner: [
      "Forward testing means trading your strategy in real time, on fresh data you have never seen, before committing normal risk. You can do it on a demo account, in a simulator, or with very small real positions. The goal is to find out whether the rules still work when you cannot see the right-hand side of the chart.",
      "Forward testing exposes problems that backtests hide: missed entries because you were away from the screen, hesitation, slippage, wider spreads at certain times, and the temptation to bend rules. Each trade goes into a journal with screenshots, the planned entry, stop and target, and the actual result in R.",
      "A simple yardstick is profit factor: gross profit divided by gross loss. If your forward-test wins total £3,600 and losses total £2,400, the profit factor is 1.5. Compare it with your backtest — but remember that 30 or 50 trades is still a small sample, so expect some difference just from chance."
    ],
    advanced: [
      "Forward testing is your out-of-sample test with real-world frictions. Define in advance what you will compare (expectancy in R, win rate, average win and loss, profit factor, maximum drawdown) and what level of divergence would count as failure. With 50 trades at a 60% win rate the standard error is √(0.6 × 0.4 / 50) ≈ 6.9 points, so a backtest win rate of 60% and a forward win rate of 54% are statistically compatible; a forward rate of 40% would be a much stronger warning sign.",
      "Separate execution error from strategy performance. Record both the 'rule-perfect' trade (what the system said) and what you actually did. If rule-perfect results match the backtest but your actual results lag, the issue is discipline or logistics, not the edge. If rule-perfect results also diverge, consider regime change, cost assumptions, or overfitting in the original test.",
      "Demo trading removes the emotional cost of loss, so a staged approach is common: demo, then minimal real size, then gradual increases only after pre-defined evidence thresholds are met. Moving up size should be a planned, rule-based step after sufficient trades — never a reaction to a hot streak or an attempt to recover losses."
    ],
    keyTerms: [
      { term: "Forward testing", def: "Running a strategy in real time on unseen data, via demo or small live size, before normal risk." },
      { term: "Paper trading", def: "Simulated trading without real money, often on a demo account." },
      { term: "Profit factor", def: "Gross profit divided by gross loss; above 1 means more was won than lost." },
      { term: "Rule-perfect result", def: "The result the system's rules would have produced, recorded separately from the trader's actual execution." }
    ],
    identify: [
      "Confirm every trade is logged before the outcome is known, with planned entry, stop and target.",
      "Track both rule-perfect and actual results.",
      "Compare forward metrics with backtest metrics using standard errors, not raw differences.",
      "Note missed trades and the reasons for them."
    ],
    useful: [
      "Checking that a backtested edge survives real execution and costs.",
      "Revealing behavioural problems such as hesitation or rule-bending.",
      "Building a track record that justifies a gradual, planned increase in size.",
      "Discovering practical constraints, such as sessions you cannot attend."
    ],
    fails: [
      "When the sample is too small to distinguish an edge from luck.",
      "When demo trades are taken more casually than real ones, so behaviour does not transfer.",
      "When the trader changes rules during the test, mixing several systems into one record.",
      "When results are cherry-picked by only logging 'good' trades."
    ],
    mistakes: [
      "Declaring success or failure after ten trades.",
      "Skipping trades that 'look bad' and so testing a different system from the backtest.",
      "Moving straight from a great demo week to full risk.",
      "Not recording slippage, spreads and missed fills.",
      "Treating demo results as fully representative of live psychology."
    ],
    examples: [
      { scenario: "break-retest", direction: "bull", outcome: "success", seed: 4801, caption: "A rule-perfect forward-test trade: entry, stop and target exactly as written." },
      { scenario: "break-retest", direction: "bear", outcome: "failure", seed: 4802, caption: "A forward-test loss taken exactly as planned — a valid data point, not a reason to change the rules." }
    ],
    exercises: [
      {
        title: "Blind replay forward test",
        steps: [
          "Open replay mode on a break-and-retest scenario with the future hidden.",
          "Take every valid signal according to your written rules, one candle at a time.",
          "Log each trade in the Trading Journal with planned and actual R.",
          "After 20 trades, compare your results with your backtest figures."
        ],
        practice: { mode: "replay", scenario: "break-retest" }
      },
      {
        title: "Rule-perfect versus actual",
        steps: [
          "For your next 30 forward-test trades, record both what the rules said and what you did in the Trading Journal.",
          "Calculate profit factor and expectancy for each column.",
          "Identify the biggest single source of difference (missed trades, early exits, moved stops).",
          "Write one practical change to close that gap."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-forward-testing-q1",
        conceptId: "l4-forward-testing",
        type: "calc",
        prompt: "A forward test has gross profit of £3,600 and gross loss of £2,400. What is the profit factor?",
        options: [],
        answer: -1,
        numericAnswer: 1.5,
        tolerance: 0.01,
        unit: "",
        explanation: "Profit factor = gross profit / gross loss = 3,600 / 2,400 = 1.5. A tempting error is to compute net profit / gross loss (1,200 / 2,400 = 0.5), which is a different ratio.",
        difficulty: 1
      },
      {
        id: "l4-forward-testing-q2",
        conceptId: "l4-forward-testing",
        type: "calc",
        prompt: "A forward test of 50 trades shows a 60% win rate. What is the standard error of the win rate in percentage points?",
        options: [],
        answer: -1,
        numericAnswer: 6.93,
        tolerance: 0.1,
        unit: "percentage points",
        explanation: "SE = √(0.6 × 0.4 / 50) = √0.0048 ≈ 0.0693, about ±6.9 points. So a backtest rate of 60% and a forward rate of 54% are well within one standard error of each other.",
        difficulty: 2
      },
      {
        id: "l4-forward-testing-q3",
        conceptId: "l4-forward-testing",
        type: "scenario",
        prompt: "Your rule-perfect forward results match the backtest, but your actual results are much worse because you skipped trades after losses and exited winners early. What is the main issue?",
        options: [
          "The strategy has no edge",
          "The backtest was overfitted",
          "You should increase risk to make up the difference",
          "Execution and discipline, not the strategy itself"
        ],
        answer: 3,
        explanation: "If the rules alone perform as expected, the gap comes from how you executed them. Concluding there is no edge or that the backtest was overfitted contradicts the rule-perfect data, and raising risk does not fix discipline.",
        difficulty: 2
      },
      {
        id: "l4-forward-testing-q4",
        conceptId: "l4-forward-testing",
        type: "truefalse",
        prompt: "A great first week on demo is enough evidence to move straight to full risk.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. A week is a tiny sample, and demo trading lacks the emotional pressure of real money. Size should increase gradually after pre-defined evidence thresholds are met.",
        difficulty: 1
      },
      {
        id: "l4-forward-testing-q5",
        conceptId: "l4-forward-testing",
        type: "mcq",
        prompt: "Why record trades before their outcome is known?",
        options: [
          "To make the journal look tidier",
          "Because brokers require it",
          "So you can delete losing trades later",
          "To prevent hindsight and selective logging from distorting the record"
        ],
        answer: 3,
        explanation: "Logging in advance makes the record honest: you cannot quietly omit losers or adjust plans after the fact. Tidiness and broker rules are not the point, and deleting losers is exactly the bias this prevents.",
        difficulty: 1
      },
      {
        id: "l4-forward-testing-q6",
        conceptId: "l4-forward-testing",
        type: "mcq",
        prompt: "Which is a weakness of forward testing on a demo account?",
        options: [
          "It does not fully reproduce the emotional pressure of real losses",
          "It cannot record trades",
          "It always shows worse results than live trading",
          "It uses historical data you have already seen"
        ],
        answer: 0,
        explanation: "Demo trading lacks real financial consequences, so behaviour may differ when money is at stake. Demo accounts can record trades, do not systematically show worse results, and run on live, unseen data.",
        difficulty: 1
      }
    ],
    videoQueries: [
      "forward testing trading strategy demo account",
      "paper trading vs live trading psychology",
      "profit factor explained trading"
    ]
  },
  {
    id: "l4-expectancy",
    level: 4,
    module: "Evidence & Statistics",
    title: "Trading expectancy",
    short: "Calculate the average amount you can expect to make or lose per trade, combining win rate and payoff.",
    skills: ["risk", "execution"],
    minutes: 22,
    beginner: [
      "Expectancy is the average result per trade over many trades. It combines how often you win with how much you win and lose: Expectancy = (win% × average win) − (loss% × average loss). Hypothetical example: if you win 45% of trades with an average win of £300 and lose 55% with an average loss of £200, expectancy = 0.45 × 300 − 0.55 × 200 = 135 − 110 = £25 per trade.",
      "A high win rate alone does not mean a profitable system. Winning 70% of the time with £50 wins and £150 losses gives 0.7 × 50 − 0.3 × 150 = 35 − 45 = −£10 per trade: you lose money despite winning most trades. Equally, winning only 35% can be profitable if wins are large enough.",
      "The break-even win rate for a reward-to-risk ratio of 1:x is 1/(1 + x). At 1:1 you need 50%, at 1:2 about 33.3%, at 1:3 25%. Costs push these numbers slightly higher."
    ],
    advanced: [
      "Expressing everything in R-multiples makes expectancy independent of account size: E[R] = p · avgWinR − (1 − p) · avgLossR. A system winning 40% at +2.5R with −1R losses has E[R] = 1.0 − 0.6 = +0.40R. Multiply by trades per year and risk per trade to estimate the money expectation — for example, 100 trades × 0.40R × £100 per R ≈ £4,000 before costs. That figure is an average; actual paths vary widely around it.",
      "Expectancy is an estimate with uncertainty. Its standard error is roughly the standard deviation of trade R-multiples divided by √n. If your trades have a standard deviation of 1.5R, then after 50 trades the SE of the average is about 1.5/√50 ≈ 0.21R — so an observed +0.30R is not clearly distinguishable from a small positive or even slightly negative true edge. Positive expectancy in a small sample is a hypothesis, not a fact.",
      "Average loss often exceeds 1R in practice because of slippage, gaps and spread, and average win is reduced by early exits. Measure realised averages rather than planned ones. Also remember expectancy says nothing about the order of results: a positive-expectancy system can produce long losing streaks and deep drawdowns, so position size must be chosen so you survive the bad stretches long enough for the average to matter."
    ],
    keyTerms: [
      { term: "Expectancy", def: "The average profit or loss per trade: (win% × avg win) − (loss% × avg loss)." },
      { term: "R-expectancy", def: "Expectancy measured in multiples of initial risk: p·avgWinR − (1−p)·avgLossR." },
      { term: "Break-even win rate", def: "The win rate at which expectancy is zero; 1/(1 + x) for an R:R of 1:x." },
      { term: "Payoff ratio", def: "Average win divided by average loss." }
    ],
    identify: [
      "Collect at least 50–100 trades with realised results in R.",
      "Calculate win rate, average win and average loss from realised, not planned, results.",
      "Compute E[R] and compare the win rate with the break-even rate for your payoff ratio.",
      "Estimate the uncertainty of expectancy using the spread of your R-multiples."
    ],
    useful: [
      "Deciding whether a strategy is worth trading at all.",
      "Comparing strategies with different win rates and payoffs on a common scale.",
      "Seeing how management changes (e.g. taking partials) alter the overall edge.",
      "Setting realistic income expectations rather than relying on a few big wins."
    ],
    fails: [
      "When calculated from too few trades to be reliable.",
      "When planned R values are used instead of realised outcomes.",
      "When market conditions change and past expectancy no longer applies.",
      "When costs are omitted, turning a marginal positive edge negative."
    ],
    mistakes: [
      "Judging a system only by its win rate.",
      "Using planned targets as average wins even though many trades exit early.",
      "Ignoring slippage, so average losses are understated.",
      "Treating a positive expectancy over 20 trades as proof.",
      "Increasing risk per trade after losses because 'the expectancy will catch up'."
    ],
    examples: [],
    exercises: [
      {
        title: "Calculate your expectancy",
        steps: [
          "Export your last 50 trades from the Trading Journal.",
          "Compute win rate, average win in R and average loss in R from realised results.",
          "Calculate E[R] and the break-even win rate for your average payoff.",
          "Note how far your actual win rate is above or below break-even."
        ]
      },
      {
        title: "Management changes expectancy",
        steps: [
          "In the Backtesting centre, run a rule set with a fixed 2R target.",
          "Re-run with a partial exit at 1R and the rest at 3R.",
          "Compare win rate, average win and E[R] for both versions.",
          "Decide which version to forward test and record why."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-expectancy-q1",
        conceptId: "l4-expectancy",
        type: "calc",
        prompt: "Hypothetical: you win 45% of trades with an average win of £300, and lose 55% with an average loss of £200. What is the expectancy per trade in pounds?",
        options: [],
        answer: -1,
        numericAnswer: 25,
        tolerance: 0.5,
        unit: "£",
        explanation: "E = 0.45 × 300 − 0.55 × 200 = 135 − 110 = £25 per trade. A tempting error is 0.45 × 300 − 0.45 × 200 = £45, which uses the win rate for losses too.",
        difficulty: 1
      },
      {
        id: "l4-expectancy-q2",
        conceptId: "l4-expectancy",
        type: "calc",
        prompt: "A system wins 40% of trades at an average of +2.5R and loses 60% at −1R. What is E[R]?",
        options: [],
        answer: -1,
        numericAnswer: 0.4,
        tolerance: 0.01,
        unit: "R",
        explanation: "E[R] = 0.40 × 2.5 − 0.60 × 1 = 1.00 − 0.60 = +0.40R per trade. Despite losing more often than winning, the system is positive because wins are much larger than losses.",
        difficulty: 2
      },
      {
        id: "l4-expectancy-q3",
        conceptId: "l4-expectancy",
        type: "calc",
        prompt: "What is the break-even win rate for trades with a reward-to-risk ratio of 1:3 (ignoring costs)? Give a percentage.",
        options: [],
        answer: -1,
        numericAnswer: 25,
        tolerance: 0.5,
        unit: "%",
        explanation: "Break-even = 1/(1 + 3) = 0.25, or 25%. Check: 0.25 × 3 − 0.75 × 1 = 0. A tempting wrong answer is 33.3%, which is 1/3 and applies to 1:2, not 1:3.",
        difficulty: 2
      },
      {
        id: "l4-expectancy-q4",
        conceptId: "l4-expectancy",
        type: "truefalse",
        prompt: "A system that wins 70% of its trades must have positive expectancy.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. If losses are much larger than wins it can still lose money. With £50 wins and £150 losses: 0.7 × 50 − 0.3 × 150 = −£10 per trade.",
        difficulty: 1
      },
      {
        id: "l4-expectancy-q5",
        conceptId: "l4-expectancy",
        type: "mcq",
        prompt: "Your journal shows +0.30R expectancy over 25 trades. What is the most honest interpretation?",
        options: [
          "The system is proven profitable",
          "The system is proven unprofitable",
          "You should double your risk to exploit the edge",
          "The estimate is encouraging but uncertain; more trades are needed before relying on it"
        ],
        answer: 3,
        explanation: "With only 25 trades the standard error of the average R is large, so the true expectancy could be considerably lower — even negative. 'Proven' in either direction overstates the evidence, and raising risk on thin evidence endangers capital.",
        difficulty: 2
      },
      {
        id: "l4-expectancy-q6",
        conceptId: "l4-expectancy",
        type: "scenario",
        prompt: "Your planned trades target 2R, but your realised average win is 1.3R because you often exit early. Your win rate is 40% and average loss is 1R. What is your realised E[R], and what does it suggest?",
        options: [
          "+0.20R; the system is fine as executed",
          "+0.40R; early exits make no difference",
          "−0.08R; early exits have turned the planned edge negative",
          "−0.40R; the strategy can never work"
        ],
        answer: 2,
        explanation: "Realised E[R] = 0.40 × 1.3 − 0.60 × 1 = 0.52 − 0.60 = −0.08R. With 2R wins it would be 0.80 − 0.60 = +0.20R. The gap is caused by execution, so fixing exits matters; it does not mean the strategy can never work.",
        difficulty: 3
      }
    ],
    videoQueries: [
      "trading expectancy formula explained",
      "win rate vs risk reward break even",
      "R multiple expectancy Van Tharp"
    ]
  },
  {
    id: "l4-probability",
    level: 4,
    module: "Evidence & Statistics",
    title: "Probability and statistics",
    short: "Think in distributions: losing streaks, sample size and randomness are normal parts of any edge.",
    skills: ["risk", "psychology"],
    minutes: 26,
    beginner: [
      "Even a good strategy produces results that look random in the short term. If a system wins 50% of the time, the chance of any particular five trades all losing is 0.5 × 0.5 × 0.5 × 0.5 × 0.5 = 0.5⁵ ≈ 3.1%. That sounds rare — but you will take hundreds of trades, and there are many overlapping stretches of five. Over 200 trades at a 50% win rate, under idealised assumptions, a run of at least five losses in a row somewhere is close to certain (roughly 97%).",
      "Lower win rates make streaks longer. For a system winning 40% of the time, the chance that a given six trades all lose is 0.6⁶ ≈ 4.7%, and over 200 trades a run of six or more losses is almost guaranteed. Knowing this in advance helps you size positions so that an ordinary streak does not do serious damage, and stops you abandoning a sound plan in panic.",
      "Small samples are noisy. After 30 trades at a 50% win rate, the standard error is √(0.5 × 0.5 ÷ 30) ≈ 9 percentage points, so your 'true' rate could be anywhere from about 41% to 59% at one standard error — and wider at higher confidence. Patience with evidence is part of the job."
    ],
    advanced: [
      "Treat each trade as a draw from a distribution of R-multiples rather than as an isolated event. The per-sequence probability of n consecutive losses is (1 − p)ⁿ, but the probability that such a run appears somewhere in N trades is much higher, because there are roughly N starting points and each loss extends any current run. A useful rule of thumb is that the longest losing streak you should expect grows with the logarithm of the number of trades: roughly log base 1/(1 − p) of N·p. For 200 trades at p = 0.5 that is about log₂(100) ≈ 6.6 — so a seven-loss streak is ordinary, not a sign of a broken strategy.",
      "Win rates and expectancies are estimates with standard errors: SE(win rate) ≈ √(p(1 − p)/n), and SE(mean R) ≈ σ_R/√n. Uncertainty shrinks with the square root of the sample, so quadrupling trades only halves the SE. Approximate 95% intervals are ±2 SE. Real trading results are also not perfectly independent — regimes cluster wins and losses — which typically makes streaks longer and intervals wider than these idealised formulas suggest.",
      "Beware cognitive traps that statistics exposes. The gambler's fallacy expects a win 'because it is due' after losses; under independence, the next trade's odds are unchanged. The hot-hand error sizes up after wins. Outcome bias judges decisions by results rather than by whether rules were followed. And multiple comparisons — testing many ideas and keeping the best — guarantees some impressive-looking results from pure noise."
    ],
    keyTerms: [
      { term: "Standard error", def: "The typical size of the error in an estimate; for a win rate ≈ √(p(1−p)/n)." },
      { term: "Confidence interval", def: "A range likely to contain the true value; roughly ±2 SE for 95%." },
      { term: "Independence", def: "The assumption that one trade's outcome does not change the probability of the next." },
      { term: "Gambler's fallacy", def: "The mistaken belief that a win is 'due' after a series of losses." },
      { term: "Outcome bias", def: "Judging a decision by its result rather than by the quality of the process." }
    ],
    identify: [
      "Calculate the standard error of your win rate whenever you quote it.",
      "Estimate the longest losing streak you should expect for your win rate and trade count.",
      "Check whether a recent run of losses is outside what the statistics would predict.",
      "Separate decision quality (rules followed?) from outcome (win or loss)."
    ],
    useful: [
      "Setting risk per trade so that expected losing streaks are survivable.",
      "Avoiding premature abandonment of a sound strategy during normal variance.",
      "Avoiding premature confidence after a lucky run.",
      "Interpreting backtest and journal results honestly."
    ],
    fails: [
      "When trades are not independent, for example during regime clustering, so simple formulas understate streaks.",
      "When the underlying edge genuinely changes, making historical probabilities stale.",
      "When statistics are calculated on cherry-picked or incomplete data.",
      "When small samples are treated as precise."
    ],
    mistakes: [
      "Believing a win is 'due' after several losses.",
      "Treating 20 trades as statistically meaningful.",
      "Increasing size after a losing streak to 'get back' to even.",
      "Quoting a win rate without its uncertainty.",
      "Assuming a long losing streak automatically means the strategy is broken."
    ],
    examples: [],
    exercises: [
      {
        title: "Plan for the streak",
        steps: [
          "Look up your strategy's win rate from the Trading Journal or backtest.",
          "Calculate (1 − p)ⁿ for n = 5, 8 and 10.",
          "Use the Risk Calculators to see the account drawdown after 10 consecutive losses at 0.5%, 1% and 2% risk per trade.",
          "Choose a risk level at which a 10-loss streak would still be tolerable for you."
        ]
      },
      {
        title: "How wide is your uncertainty?",
        steps: [
          "Take your current number of trades and win rate from the Trading Journal.",
          "Calculate SE = √(p(1 − p)/n) and the ±2 SE range.",
          "Recalculate assuming four times as many trades.",
          "Write how many trades you will need before making a decision about the strategy."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-probability-q1",
        conceptId: "l4-probability",
        type: "calc",
        prompt: "A strategy wins 50% of the time. What is the probability that a specific sequence of five trades all lose? Give a percentage.",
        options: [],
        answer: -1,
        numericAnswer: 3.125,
        tolerance: 0.05,
        unit: "%",
        explanation: "(1 − p)ⁿ = 0.5⁵ = 0.03125 = 3.125%. That is for one particular sequence; across hundreds of trades a five-loss run somewhere is very likely. A tempting wrong answer is 5 × 50% or 10%, which wrongly adds rather than multiplies probabilities.",
        difficulty: 2
      },
      {
        id: "l4-probability-q2",
        conceptId: "l4-probability",
        type: "calc",
        prompt: "A strategy wins 40% of the time. What is the probability that a specific sequence of six trades all lose? Give a percentage to two decimal places.",
        options: [],
        answer: -1,
        numericAnswer: 4.67,
        tolerance: 0.05,
        unit: "%",
        explanation: "Loss probability = 0.6. 0.6⁶ = 0.046656 ≈ 4.67%. A common error is to use 0.4⁶ (≈ 0.41%), which is the probability of six wins in a row.",
        difficulty: 2
      },
      {
        id: "l4-probability-q3",
        conceptId: "l4-probability",
        type: "calc",
        prompt: "After 30 trades your win rate is 50%. What is its standard error in percentage points? (SE ≈ √(p(1−p)/n))",
        options: [],
        answer: -1,
        numericAnswer: 9.13,
        tolerance: 0.15,
        unit: "percentage points",
        explanation: "SE = √(0.25 / 30) = √0.008333 ≈ 0.0913, about ±9.1 points. At roughly 95% confidence (±2 SE) the range is about 32–68%, which is very wide.",
        difficulty: 2
      },
      {
        id: "l4-probability-q4",
        conceptId: "l4-probability",
        type: "truefalse",
        prompt: "If trades are independent, after five losses in a row the next trade is more likely to win.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. This is the gambler's fallacy. Under independence, previous results do not change the next trade's probability. Increasing size because a win is 'due' is a dangerous consequence of this error.",
        difficulty: 1
      },
      {
        id: "l4-probability-q5",
        conceptId: "l4-probability",
        type: "scenario",
        prompt: "Your system has a 45% win rate over 300 backtested trades. Live, it has just lost seven in a row. What is the most reasonable response?",
        options: [
          "Abandon the system immediately; it is broken",
          "Double risk on the next trade because a win is due",
          "Check that rules were followed and conditions match the tested regime; a seven-loss run is within normal expectations for this win rate",
          "Stop recording trades until the streak ends"
        ],
        answer: 2,
        explanation: "With a 55% loss rate, long losing runs are expected over hundreds of trades. Reviewing execution and regime is sensible. Abandoning on a normal streak, doubling risk, or hiding data are all poor responses.",
        difficulty: 2
      },
      {
        id: "l4-probability-q6",
        conceptId: "l4-probability",
        type: "mcq",
        prompt: "How much larger must your sample be to halve the standard error of your win rate?",
        options: ["Twice as large", "Four times as large", "Ten times as large", "It cannot be reduced"],
        answer: 1,
        explanation: "SE scales with 1/√n, so halving it requires 4 × the trades. Doubling the sample only reduces SE by a factor of about 1.41.",
        difficulty: 3
      }
    ],
    videoQueries: [
      "losing streak probability trading explained",
      "standard error sample size win rate",
      "gambler's fallacy trading psychology"
    ]
  },
  {
    id: "l4-drawdown",
    level: 4,
    module: "Evidence & Statistics",
    title: "Drawdown management",
    short: "Understand why losses are harder to recover than they look, and set rules that protect capital during bad runs.",
    skills: ["risk", "psychology"],
    minutes: 22,
    beginner: [
      "A drawdown is the fall from an account's highest value (its peak) to a later low. If your account grows to £12,000 and then falls to £10,800, you are in a 10% drawdown, even though you may still be up overall.",
      "Losses are harder to recover than they look, because you recover from a smaller base. A loss of d needs a gain of d ÷ (1 − d) to get back to the peak. A 10% loss needs 11.1%; 20% needs 25%; 50% needs 100%. This is why protecting capital is more important than chasing big gains.",
      "Small fixed risk keeps drawdowns manageable. Risking 1% per trade, ten losses in a row leave you at 0.99¹⁰ ≈ 90.4% of your starting balance — a drawdown of about 9.6%. Risking 5% per trade, the same streak leaves you at about 59.9%, a 40% drawdown that would need a 67% gain to recover."
    ],
    advanced: [
      "Drawdown depth depends on risk per trade, win rate, payoff and luck in the ordering of results. Because losing streaks are normal (see Probability and statistics), your risk per trade should be chosen so that a plausible worst-case streak — say, the longest streak you would expect over your planned number of trades, plus a margin — produces a drawdown you can tolerate financially and emotionally. Monte Carlo reshuffling of your backtest R-multiples in the Backtesting centre gives a distribution of possible drawdowns rather than the single path history happened to produce.",
      "Pre-defined drawdown rules protect against the worst behavioural response: increasing risk to recover. Common structures are a daily loss limit (stop trading for the day after −2R, for instance), a weekly limit, and tiered size reductions — such as halving risk per trade after a 10% drawdown from peak and halving again at 15% — with size restored only after a defined recovery or review. Reducing size slows recovery in percentage terms but greatly reduces the chance of a catastrophic loss.",
      "Distinguish expected drawdown from evidence of a broken edge. If the current drawdown is within the range your Monte Carlo analysis suggested and rules are being followed, the right action is usually patience at reduced size. If it is far beyond that range, or coincides with a clear regime change, stop and review — but base the decision on pre-written criteria, not on how painful the drawdown feels."
    ],
    keyTerms: [
      { term: "Drawdown", def: "The percentage fall from a peak account value to a subsequent low." },
      { term: "Maximum drawdown", def: "The largest peak-to-trough fall over a given period." },
      { term: "Recovery gain", def: "The percentage gain needed to return to the peak: d / (1 − d) for a drawdown d." },
      { term: "Loss limit", def: "A pre-set level of loss (per day, week or month) at which trading stops for that period." },
      { term: "Monte Carlo simulation", def: "Reshuffling or resampling trade results many times to estimate the range of possible outcomes, including drawdowns." }
    ],
    identify: [
      "Track equity relative to its highest point, not relative to your starting balance.",
      "Calculate the gain needed to recover the current drawdown.",
      "Compare the current drawdown with the range from your backtest or Monte Carlo analysis.",
      "Check whether drawdown rules (daily, weekly, tiered size cuts) have been triggered."
    ],
    useful: [
      "Choosing a risk per trade that keeps worst-case streaks survivable.",
      "Preventing emotional decisions during losing runs.",
      "Knowing when a drawdown is normal variance versus a sign of a broken edge.",
      "Protecting the capital that future positive expectancy depends on."
    ],
    fails: [
      "When rules are written but ignored under pressure.",
      "When gaps or slippage cause single losses larger than planned.",
      "When the backtest used to set expectations was overfitted, so 'normal' drawdowns were underestimated.",
      "When multiple correlated positions are open, so one move hits several trades at once."
    ],
    mistakes: [
      "Increasing risk per trade to recover losses faster.",
      "Measuring drawdown from the starting balance instead of the peak.",
      "Assuming a 20% loss needs a 20% gain to recover.",
      "Having no written loss limits.",
      "Treating every drawdown as proof the strategy is broken and switching systems repeatedly."
    ],
    examples: [],
    exercises: [
      {
        title: "Recovery table",
        steps: [
          "Use the Risk Calculators to compute the gain needed to recover from drawdowns of 5%, 10%, 20%, 30% and 50%.",
          "Plot or list the results and note how quickly the required gain rises.",
          "Write the maximum drawdown you are prepared to accept.",
          "Work backwards to a risk per trade that keeps a ten-loss streak well inside that limit."
        ]
      },
      {
        title: "Write your drawdown rules",
        steps: [
          "Define a daily loss limit in R.",
          "Define a drawdown level at which you halve risk per trade, and another at which you stop for a review.",
          "Define the condition for restoring normal size.",
          "Record these rules in your Trading Journal and check them before each session."
        ]
      }
    ],
    quiz: [
      {
        id: "l4-drawdown-q1",
        conceptId: "l4-drawdown",
        type: "calc",
        prompt: "Your account is 20% below its peak. What percentage gain is needed to return to the peak?",
        options: [],
        answer: -1,
        numericAnswer: 25,
        tolerance: 0.1,
        unit: "%",
        explanation: "Required gain = d / (1 − d) = 0.20 / 0.80 = 0.25 = 25%. A tempting wrong answer is 20%: a 20% gain on the reduced balance only gets you to 96% of the peak.",
        difficulty: 1
      },
      {
        id: "l4-drawdown-q2",
        conceptId: "l4-drawdown",
        type: "calc",
        prompt: "A trader suffers a 35% drawdown. What percentage gain is needed to recover? Give the answer to one decimal place.",
        options: [],
        answer: -1,
        numericAnswer: 53.8,
        tolerance: 0.2,
        unit: "%",
        explanation: "Required gain = 0.35 / 0.65 ≈ 0.5385 = 53.8%. Recovery gains rise faster than losses, which is why capping drawdown matters far more than chasing returns.",
        difficulty: 2
      },
      {
        id: "l4-drawdown-q3",
        conceptId: "l4-drawdown",
        type: "calc",
        prompt: "Risking 1% of the current balance per trade, you lose 10 trades in a row. What is the drawdown in percent? Give one decimal place.",
        options: [],
        answer: -1,
        numericAnswer: 9.6,
        tolerance: 0.1,
        unit: "%",
        explanation: "Remaining balance = 0.99¹⁰ ≈ 0.9044, so the drawdown ≈ 1 − 0.9044 = 9.56% ≈ 9.6%. The tempting answer of exactly 10% ignores that each 1% is taken from a slightly smaller balance.",
        difficulty: 2
      },
      {
        id: "l4-drawdown-q4",
        conceptId: "l4-drawdown",
        type: "truefalse",
        prompt: "Doubling your risk per trade during a drawdown is a sound way to recover more quickly.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. Higher risk during a losing run increases the chance of a much deeper, possibly unrecoverable drawdown. Professional practice is the opposite: reduce size and review.",
        difficulty: 1
      },
      {
        id: "l4-drawdown-q5",
        conceptId: "l4-drawdown",
        type: "mcq",
        prompt: "From what value should drawdown be measured?",
        options: [
          "The starting balance",
          "The previous day's close",
          "The highest account value reached (the peak)",
          "The average balance over the year"
        ],
        answer: 2,
        explanation: "Drawdown is peak-to-trough. Measuring from the starting balance hides losses of previously earned profits; the previous day's close or an average ignore the true high-water mark.",
        difficulty: 1
      },
      {
        id: "l4-drawdown-q6",
        conceptId: "l4-drawdown",
        type: "scenario",
        prompt: "You are in a 12% drawdown. Your Monte Carlo analysis suggested drawdowns of up to 15% are plausible, your rules say halve risk at 10%, and your journal shows rules were followed. What should you do?",
        options: [
          "Trade at half risk as your rules state and continue to monitor",
          "Return to full risk to recover faster",
          "Abandon the strategy because you are losing",
          "Remove stops to avoid further losses"
        ],
        answer: 0,
        explanation: "The drawdown is within the expected range and rules have been followed, so continuing at the reduced size is consistent with the plan. Raising risk breaks your rules and increases danger; abandoning a strategy during expected variance is premature; removing stops exposes you to unlimited loss.",
        difficulty: 2
      }
    ],
    videoQueries: [
      "drawdown recovery math trading",
      "trading drawdown rules daily loss limit",
      "Monte Carlo simulation trading drawdown"
    ]
  },
  {
    id: "l4-position-sizing",
    level: 4,
    module: "Evidence & Statistics",
    title: "Position sizing",
    short: "Calculate exactly how large each position should be so a stop-out costs a fixed, small fraction of your account.",
    skills: ["risk", "management"],
    minutes: 24,
    beginner: [
      "Position sizing answers: how big should this trade be? The professional approach starts from how much you are willing to lose if the stop is hit, not from how much you hope to make. Most risk frameworks keep this to a small percentage of the account per trade, often between 0.5% and 2%.",
      "The formula is: position size = (account × risk%) ÷ (stop distance × value per pip or point). Example: a £20,000 account risking 0.5% risks £100. If the stop is 25 pips and one standard lot is worth £10 per pip, size = £100 ÷ (25 × £10) = 0.4 lots.",
      "The same formula works for shares. A $25,000 account risking 1% risks $250. Buying at $50.00 with a stop at $47.50 means $2.50 risk per share, so you can buy $250 ÷ $2.50 = 100 shares. Notice that the stop is placed where the idea is wrong first, and the size is calculated second — never the other way round."
    ],
    advanced: [
      "Fixed-fractional sizing (a constant percentage of current equity) automatically shrinks positions during drawdowns and grows them as the account grows. This is mathematically protective: you can never lose the whole account through a sequence of stop-outs at full fill, although gaps and slippage can still produce losses larger than planned. Always round down to the nearest tradable unit; rounding up silently increases risk.",
      "The 'right' risk fraction is a trade-off between growth and survivability. The Kelly criterion gives a growth-optimal fraction of f* = p − (1 − p)/b for payoff ratio b, but it assumes your p and b are known precisely — they are not. Because estimation error is large for realistic sample sizes, full Kelly typically produces very deep drawdowns, and many practitioners use small fractions of it or simply cap risk at 0.5–1%. Overestimating your edge with a small sample is the fastest route to oversizing.",
      "Sizing must also consider correlation and total exposure. Three long positions in EUR/USD, GBP/USD and AUD/USD, each risking 1%, can behave like one 3% bet against the US dollar. Set a maximum total open risk (for example, 3% across all positions) and treat highly correlated positions as one when applying it. Where instruments have different contract sizes, convert everything into money risked at the stop so you compare like with like."
    ],
    keyTerms: [
      { term: "Risk per trade", def: "The amount (or percentage of the account) lost if the stop-loss is hit." },
      { term: "Value per pip / point", def: "The money gained or lost per one-pip or one-point move for a given position size." },
      { term: "Fixed-fractional sizing", def: "Risking a constant percentage of current account equity on each trade." },
      { term: "Kelly criterion", def: "A formula for the growth-optimal betting fraction given win rate and payoff; highly sensitive to estimation error." },
      { term: "Correlated exposure", def: "Several positions that tend to move together and so act like one larger position." }
    ],
    identify: [
      "Place the stop at the point where the trade idea is invalidated.",
      "Measure the stop distance in pips, points or price.",
      "Find the value per pip or point for one unit of the instrument.",
      "Apply the formula, then round down to the nearest tradable size.",
      "Add the new risk to existing open risk and check it is within your total limit."
    ],
    useful: [
      "Keeping every loss to a known, survivable amount.",
      "Comparing trades across instruments with different volatility and contract sizes.",
      "Shrinking automatically during drawdowns.",
      "Making R-multiples meaningful in your journal."
    ],
    fails: [
      "When stops fill far beyond their price due to gaps or news.",
      "When the trader uses the wrong pip value (e.g. for a cross pair or a different account currency).",
      "When correlated positions add up to more risk than intended.",
      "When the stop is moved after entry, changing the real risk."
    ],
    mistakes: [
      "Choosing the lot size first and then placing the stop wherever it fits the budget.",
      "Rounding position size up instead of down.",
      "Ignoring correlation between open trades.",
      "Increasing risk per trade after losses to recover faster.",
      "Using full Kelly on a small, uncertain sample."
    ],
    examples: [],
    exercises: [
      {
        title: "Three-instrument sizing drill",
        steps: [
          "Open the Risk Calculators.",
          "Size a forex trade: £20,000 account, 0.5% risk, 25-pip stop, £10 per pip per lot.",
          "Size an index trade: $50,000 account, 1% risk, 40-point stop, $5 per point per contract (round down).",
          "Size a share trade: $25,000 account, 1% risk, entry $50.00, stop $47.50."
        ]
      },
      {
        title: "Size a live practice trade",
        steps: [
          "Open a trade scenario in the practice area.",
          "Place the stop at the structural invalidation point first.",
          "Calculate the size that risks exactly 1% and enter it.",
          "After the outcome, record the result in R and confirm the loss or gain matches your plan."
        ],
        practice: { mode: "trade", scenario: "sr-level" }
      }
    ],
    quiz: [
      {
        id: "l4-position-sizing-q1",
        conceptId: "l4-position-sizing",
        type: "calc",
        prompt: "A £20,000 account risks 0.5% per trade. The stop is 25 pips and one standard lot is worth £10 per pip. What position size in lots?",
        options: [],
        answer: -1,
        numericAnswer: 0.4,
        tolerance: 0.005,
        unit: "lots",
        explanation: "Risk = £20,000 × 0.005 = £100. Size = £100 / (25 × £10) = 0.4 lots. A tempting error is using 5% instead of 0.5%, giving 4 lots — ten times the intended risk.",
        difficulty: 1
      },
      {
        id: "l4-position-sizing-q2",
        conceptId: "l4-position-sizing",
        type: "calc",
        prompt: "A $50,000 account risks 1%. The stop is 40 points and each contract is worth $5 per point. What is the maximum whole number of contracts you can trade without exceeding 1% risk?",
        options: [],
        answer: -1,
        numericAnswer: 2,
        tolerance: 0,
        unit: "contracts",
        explanation: "Risk = $500. Size = $500 / (40 × $5) = 2.5 contracts. You must round down to 2, risking $400 (0.8%). Rounding up to 3 would risk $600 (1.2%), breaking the rule.",
        difficulty: 2
      },
      {
        id: "l4-position-sizing-q3",
        conceptId: "l4-position-sizing",
        type: "calc",
        prompt: "A $25,000 account risks 1%. You buy shares at $50.00 with a stop at $47.50. How many shares should you buy?",
        options: [],
        answer: -1,
        numericAnswer: 100,
        tolerance: 0,
        unit: "shares",
        explanation: "Risk = $250. Risk per share = $50.00 − $47.50 = $2.50. Shares = 250 / 2.50 = 100. A common mistake is dividing by the share price ($250 / $50 = 5 shares), which ignores where the stop is.",
        difficulty: 1
      },
      {
        id: "l4-position-sizing-q4",
        conceptId: "l4-position-sizing",
        type: "mcq",
        prompt: "What is the correct order of decisions when sizing a trade?",
        options: [
          "Place the stop at the invalidation point, then calculate size from risk amount and stop distance",
          "Choose lot size, then place the stop where the budget allows",
          "Choose the target, then size so the profit equals your goal",
          "Use the same lot size for every trade"
        ],
        answer: 0,
        explanation: "The stop belongs where the idea is wrong; size then adapts to that distance so the money at risk is constant. Fitting the stop to a chosen size, sizing for a profit goal, or using fixed lots all let risk vary uncontrollably.",
        difficulty: 1
      },
      {
        id: "l4-position-sizing-q5",
        conceptId: "l4-position-sizing",
        type: "scenario",
        prompt: "You hold long EUR/USD, long GBP/USD and long AUD/USD, each risking 1%. The US dollar rallies sharply. What is the key risk-management insight?",
        options: [
          "Each trade is independent, so total risk is effectively 1%",
          "Correlation only matters for shares",
          "You should add a fourth position to diversify",
          "The positions are correlated and can behave like a single, roughly 3% bet against the dollar"
        ],
        answer: 3,
        explanation: "All three are effectively short the US dollar, so one move can hit all stops together. Treating them as independent understates risk; correlation matters in every market; adding another dollar-short position would increase, not reduce, concentration.",
        difficulty: 2
      },
      {
        id: "l4-position-sizing-q6",
        conceptId: "l4-position-sizing",
        type: "truefalse",
        prompt: "The Kelly criterion is safe to apply at full size when your win rate comes from 30 trades.",
        options: ["True", "False"],
        answer: 1,
        explanation: "False. Kelly assumes win rate and payoff are known precisely. With 30 trades the standard error of the win rate is around 9 points, so the edge may be overestimated, and full Kelly would likely oversize and lead to deep drawdowns.",
        difficulty: 3
      }
    ],
    videoQueries: [
      "position sizing formula forex lot size",
      "fixed fractional position sizing explained",
      "Kelly criterion trading risks"
    ]
  },
  {
    id: "l4-trading-system",
    level: 4,
    module: "Evidence & Statistics",
    title: "Developing a personal trading system",
    short: "Bring bias, setups, execution, risk and review together into one written, testable system that fits your life.",
    skills: ["execution", "risk", "psychology"],
    minutes: 30,
    beginner: [
      "A trading system is the complete written set of rules you follow: which markets and timeframes, when you trade, how you form bias, what setups qualify, exactly how you enter, where stops and targets go, how much you risk, and how you review. If you cannot write it down clearly, you do not yet have a system — you have a habit.",
      "Your system should fit your life. If you work 9 to 5 in London, a strategy that needs you watching the New York open every day may be unrealistic. A system that triggers on the 4-hour chart and uses limit orders might suit you far better than one built for fast scalping.",
      "Judge the system with numbers, not memories. Hypothetical example: over 100 trades, 40 winners averaging £150 make £6,000 gross profit and 60 losers averaging £80 make £4,800 gross loss. Profit factor = 6,000 ÷ 4,800 = 1.25 and expectancy = (6,000 − 4,800) ÷ 100 = £12 per trade. Those figures, with their uncertainty, tell you far more than how the last few trades felt."
    ],
    advanced: [
      "Build the system in stages and keep a change log. Start with a hypothesis about why an edge might exist (for example, continuation after displacement in trending regimes), specify rules completely, backtest with costs, validate out-of-sample or walk-forward, forward test at minimal risk, then scale gradually. Change only one variable at a time and re-test; changing several at once makes it impossible to know what helped, and frequent tinkering is a form of overfitting in slow motion.",
      "Define the system's operating envelope: the regimes, volatility bands, sessions and news conditions it was tested in. Outside that envelope, the default should be to stand aside or trade reduced size. Also define the evidence that would make you stop or revise it — for example, a drawdown beyond the Monte Carlo 95th percentile, or rule-perfect expectancy falling below zero over a pre-set number of trades. Writing kill criteria in advance prevents both premature abandonment and stubborn persistence.",
      "A complete system includes the process around trades: a pre-session checklist (calendar, bias, levels, risk limits), a journal with screenshots and R-multiples, and a weekly and monthly review comparing rule-perfect and actual results. Report profit factor, expectancy, maximum drawdown, longest losing streak and sample-size uncertainty honestly. A modest, well-understood edge executed consistently is worth more than an impressive-looking but fragile one."
    ],
    keyTerms: [
      { term: "Trading system", def: "A complete, written set of rules covering markets, timing, setups, execution, risk and review." },
      { term: "Operating envelope", def: "The conditions (regimes, volatility, sessions) under which the system was tested and is allowed to run." },
      { term: "Kill criteria", def: "Pre-defined evidence that triggers pausing, reducing or retiring a system." },
      { term: "Change log", def: "A dated record of every rule change and the evidence behind it." },
      { term: "Profit factor", def: "Gross profit divided by gross loss." }
    ],
    identify: [
      "Check whether every component (markets, timing, bias, setups, entry, stop, target, risk, review) is written down.",
      "Check that two people reading the rules would take the same trades.",
      "Confirm there is backtest, out-of-sample and forward-test evidence with sample sizes stated.",
      "Confirm there are drawdown rules and kill criteria.",
      "Check that the schedule the system demands matches the time you actually have."
    ],
    useful: [
      "Turning scattered knowledge into consistent decisions.",
      "Making performance measurable and improvable.",
      "Reducing emotional, impulsive trading.",
      "Knowing in advance how to respond to drawdowns and changing conditions."
    ],
    fails: [
      "When rules are vague enough to be reinterpreted after each trade.",
      "When the system is changed after every loss.",
      "When it does not fit the trader's schedule, so trades are missed or rushed.",
      "When it is run outside the regimes it was tested in."
    ],
    mistakes: [
      "Copying someone else's system without testing it on your own markets and schedule.",
      "Changing several rules at once and not knowing what made the difference.",
      "Having no written kill criteria, so decisions are made emotionally.",
      "Reporting only win rate rather than expectancy, profit factor and drawdown.",
      "Increasing risk once the system 'feels' proven after a short winning run."
    ],
    examples: [
      { scenario: "ma-pullback", direction: "bull", outcome: "success", seed: 4901, caption: "A trend-pullback rule executed within its operating envelope: trending regime, normal volatility." },
      { scenario: "ma-pullback", direction: "bear", outcome: "failure", seed: 4902, caption: "The same rule taken as price chops around the moving averages — outside the system's tested envelope." }
    ],
    exercises: [
      {
        title: "Write your one-page system",
        steps: [
          "List markets, timeframes and the sessions you can actually trade.",
          "Write your bias process, qualifying setups and exact execution model.",
          "Specify risk per trade, maximum open risk, daily loss limit and drawdown rules.",
          "Write your kill criteria and your weekly review routine, then save the page in your Trading Journal."
        ]
      },
      {
        title: "Test the system end to end",
        steps: [
          "Run the system's rules in the Backtesting centre over at least 100 trades with costs.",
          "Calculate expectancy, profit factor, maximum drawdown and the standard error of the win rate.",
          "Forward test it in replay mode for 20 trades without looking ahead.",
          "Compare the two sets of results and log any rule changes with dates."
        ],
        practice: { mode: "replay", scenario: "ma-pullback" }
      }
    ],
    quiz: [
      {
        id: "l4-trading-system-q1",
        conceptId: "l4-trading-system",
        type: "calc",
        prompt: "Hypothetical: over 100 trades, 40 winners average £150 and 60 losers average £80. What is the profit factor?",
        options: [],
        answer: -1,
        numericAnswer: 1.25,
        tolerance: 0.01,
        unit: "",
        explanation: "Gross profit = 40 × 150 = £6,000. Gross loss = 60 × 80 = £4,800. Profit factor = 6,000 / 4,800 = 1.25. A tempting mistake is to divide average win by average loss (150 / 80 = 1.875), which is the payoff ratio, not the profit factor.",
        difficulty: 2
      },
      {
        id: "l4-trading-system-q2",
        conceptId: "l4-trading-system",
        type: "calc",
        prompt: "Using the same figures (40 wins averaging £150, 60 losses averaging £80, 100 trades), what is the expectancy per trade in pounds?",
        options: [],
        answer: -1,
        numericAnswer: 12,
        tolerance: 0.1,
        unit: "£",
        explanation: "Expectancy = 0.40 × 150 − 0.60 × 80 = 60 − 48 = £12 per trade, which equals net profit (£1,200) divided by 100 trades. Using 50/50 probabilities instead of the actual win rate would give £35, which is wrong.",
        difficulty: 2
      },
      {
        id: "l4-trading-system-q3",
        conceptId: "l4-trading-system",
        type: "mcq",
        prompt: "After a poor month, you want to improve your system. What is the best approach?",
        options: [
          "Change entry, stop, target and timeframe all at once",
          "Increase risk to recover the month's losses",
          "Switch to a completely new strategy each month",
          "Change one variable, re-test on the same and on unseen data, and record the change in a log"
        ],
        answer: 3,
        explanation: "Changing one variable at a time shows what actually helped, and unseen data guards against overfitting. Changing everything at once hides cause and effect; raising risk to recover is dangerous; constant switching prevents any system gathering a meaningful sample.",
        difficulty: 2
      },
      {
        id: "l4-trading-system-q4",
        conceptId: "l4-trading-system",
        type: "truefalse",
        prompt: "Kill criteria should be written before trading the system, not decided during a drawdown.",
        options: ["True", "False"],
        answer: 0,
        explanation: "True. Decisions made in the middle of a drawdown are heavily influenced by emotion. Pre-written criteria let you distinguish normal variance from genuine failure calmly.",
        difficulty: 1
      },
      {
        id: "l4-trading-system-q5",
        conceptId: "l4-trading-system",
        type: "scenario",
        prompt: "You work full time and can only check charts at 7 am and 7 pm UK time. A popular system requires watching the New York open live every day. What is the most sensible choice?",
        options: [
          "Design or choose a system that fits your available hours, such as higher-timeframe setups with pending orders",
          "Adopt it anyway and trade from your phone at work",
          "Trade it only on days you feel confident",
          "Skip testing and go live to see if it works"
        ],
        answer: 0,
        explanation: "A system you cannot execute consistently will produce results that differ from its tests. Fitting the system to your schedule is part of design. Trading distracted, trading selectively by mood, or skipping testing all undermine evidence and capital preservation.",
        difficulty: 1
      },
      {
        id: "l4-trading-system-q6",
        conceptId: "l4-trading-system",
        type: "mcq",
        prompt: "What does a system's 'operating envelope' describe?",
        options: [
          "The maximum profit it can make",
          "The broker it must use",
          "The conditions — regimes, volatility, sessions — in which it was tested and is allowed to run",
          "The colour scheme of your charts"
        ],
        answer: 2,
        explanation: "The operating envelope defines where the evidence applies. Outside it, results are unknown, so the default is to stand aside or reduce size. It says nothing about maximum profit, brokers or chart appearance.",
        difficulty: 1
      }
    ],
    videoQueries: [
      "how to build a trading system step by step",
      "trading plan template rules risk review",
      "trading journal review process"
    ]
  }
];
