import { test } from "node:test";
import assert from "node:assert/strict";
import { buildScenario, ALL_SCENARIOS } from "../src/lib/market/scenarios";
import { isValidCandle, findFVGs, rsi } from "../src/lib/market/indicators";

const dirs = ["bull", "bear"] as const;
const outs = ["success", "failure"] as const;

test("every scenario produces valid OHLC, in-range annotations and targets", () => {
  for (const kind of ALL_SCENARIOS)
    for (const direction of dirs)
      for (const outcome of outs)
        for (let seed = 1; seed <= 40; seed++) {
          const s = buildScenario({ kind, direction, outcome, seed });
          const tag = `${kind}/${direction}/${outcome}/${seed}`;
          assert.ok(s.candles.length > 10, tag);
          s.candles.forEach((c, i) => assert.ok(isValidCandle(c), `${tag} candle ${i} ${JSON.stringify(c)}`));
          for (let i = 1; i < s.candles.length; i++) assert.ok(s.candles[i].time > s.candles[i - 1].time, tag);
          assert.ok(s.cut >= 0 && s.cut < s.candles.length, `${tag} cut`);
          if (kind !== "anatomy") assert.ok(s.candles.length - 1 - s.cut >= 3, `${tag} needs future candles`);
          for (const t of s.targets) {
            assert.ok(t.zone.top >= t.zone.bottom, tag);
            assert.ok(t.zone.from >= 0 && t.zone.to <= s.cut + 2, `${tag} target ${t.id} visible before cut`);
          }
          for (const a of s.annotations) if (a.type === "zone") assert.ok(a.top >= a.bottom, tag);
          assert.ok(s.confluences.some((c) => c.present), tag);
          const p = s.plan;
          if (kind !== "anatomy") {
            if (direction === "bull") assert.ok(p.stop < p.entry && p.target > p.entry, `${tag} plan ${JSON.stringify(p)}`);
            else assert.ok(p.stop > p.entry && p.target < p.entry, `${tag} plan ${JSON.stringify(p)}`);
          }
        }
});

test("FVG scenarios contain a genuine three-candle gap at the target", () => {
  for (const direction of dirs)
    for (let seed = 1; seed <= 60; seed++) {
      const s = buildScenario({ kind: "fvg", direction, outcome: "success", seed });
      const t = s.targets[0];
      const gaps = findFVGs(s.candles).filter((g) => g.dir === direction && g.index === t.zone.from + 1);
      assert.equal(gaps.length, 1, `seed ${seed} ${direction}`);
      assert.ok(Math.abs(gaps[0].top - t.zone.top) < 1e-9 && Math.abs(gaps[0].bottom - t.zone.bottom) < 1e-9);
    }
});

test("BOS and CHoCH target candle is the first close beyond the level", () => {
  for (const kind of ["bos", "choch"] as const)
    for (const direction of dirs)
      for (let seed = 1; seed <= 60; seed++) {
        const s = buildScenario({ kind, direction, outcome: "success", seed });
        const lvl = s.annotations.find((a) => a.type === "level")!;
        if (lvl.type !== "level") throw new Error();
        const brk = s.targets[0].zone.from;
        const beyond = (c: number) => (direction === "bull" ? c > lvl.price : c < lvl.price);
        assert.ok(beyond(s.candles[brk].close), `${kind} ${direction} ${seed} break candle closes beyond`);
        for (let i = lvl.from + 1; i < brk; i++) assert.ok(!beyond(s.candles[i].close), `${kind} ${direction} ${seed} earlier close ${i}`);
      }
});

test("liquidity sweep candle trades beyond equal lows and closes back inside", () => {
  for (const direction of dirs)
    for (let seed = 1; seed <= 60; seed++) {
      const s = buildScenario({ kind: "liquidity-sweep", direction, outcome: "success", seed });
      const sw = s.targets.find((t) => t.id === "sweep")!.zone.from;
      const lvl = s.annotations.find((a) => a.type === "level")!;
      if (lvl.type !== "level") throw new Error();
      const c = s.candles[sw];
      if (direction === "bull") assert.ok(c.low < lvl.price && c.close > lvl.price, `seed ${seed}`);
      else assert.ok(c.high > lvl.price && c.close < lvl.price, `seed ${seed}`);
    }
});

test("RSI divergence holds in rsi scenarios", () => {
  let ok = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = buildScenario({ kind: "rsi", direction: "bull", outcome: "success", seed });
    const seg = s.annotations.find((a) => a.type === "segment")!;
    if (seg.type !== "segment") throw new Error();
    const r = rsi(s.candles.map((c) => c.close));
    if ((r[seg.b.i] ?? 0) > (r[seg.a.i] ?? 100) && seg.b.p < seg.a.p) ok++;
  }
  assert.ok(ok >= 57, `divergence present in ${ok}/60`);
});

test("success vs failure outcomes resolve in the expected direction", () => {
  for (const kind of ALL_SCENARIOS.filter((k) => !["anatomy", "news-spike"].includes(k)))
    for (const direction of dirs)
      for (let seed = 1; seed <= 20; seed++) {
        const s1 = buildScenario({ kind, direction, outcome: "success", seed });
        const s2 = buildScenario({ kind, direction, outcome: "failure", seed });
        const end = (s: typeof s1) => s.candles[s.candles.length - 1].close - s.candles[s.cut].close;
        const sign = direction === "bull" ? 1 : -1;
        assert.ok(end(s1) * sign > 0, `${kind} ${direction} ${seed} success`);
        assert.ok(end(s2) * sign < 0, `${kind} ${direction} ${seed} failure`);
      }
});
