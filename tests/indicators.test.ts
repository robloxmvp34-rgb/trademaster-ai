import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregate, vwapDaily, ema, isValidCandle } from "../src/lib/market/indicators";
import { syntheticSeries } from "../src/lib/market/series";

test("aggregate builds valid higher-timeframe candles from revealed data only", () => {
  const { candles } = syntheticSeries(7, 301);
  for (const k of [2, 4]) {
    const agg = aggregate(candles, k);
    assert.equal(agg.length, Math.ceil(candles.length / k));
    agg.forEach((c) => assert.ok(isValidCandle(c)));
    // first group matches its members exactly
    const g = candles.slice(0, k);
    assert.equal(agg[0].open, g[0].open);
    assert.equal(agg[0].close, g[k - 1].close);
    assert.equal(agg[0].high, Math.max(...g.map((c) => c.high)));
    assert.equal(agg[0].low, Math.min(...g.map((c) => c.low)));
    // forming last bar uses only the revealed remainder (301 is not a multiple of 2 or 4)
    const last = agg[agg.length - 1];
    assert.equal(last.close, candles[candles.length - 1].close);
    // revealing one more base candle never changes completed bars
    const fewer = aggregate(candles.slice(0, 300), k);
    for (let i = 0; i < fewer.length - 1; i++) assert.deepEqual(fewer[i], agg[i]);
  }
});

test("daily VWAP resets each UTC day and stays inside the day's range", () => {
  const { candles } = syntheticSeries(3, 200);
  const v = vwapDaily(candles);
  for (let i = 0; i < candles.length; i++) {
    const day = Math.floor(candles[i].time / 86400);
    const sameDay = candles.slice(0, i + 1).filter((c) => Math.floor(c.time / 86400) === day);
    const lo = Math.min(...sameDay.map((c) => c.low));
    const hi = Math.max(...sameDay.map((c) => c.high));
    assert.ok(v[i]! >= lo - 1e-9 && v[i]! <= hi + 1e-9, `bar ${i}`);
  }
});

test("EMA seeds with the SMA of the first period", () => {
  const e = ema([1, 2, 3, 4, 5, 6], 3);
  assert.equal(e[1], null);
  assert.equal(e[2], 2);
  assert.ok(Math.abs((e[3] as number) - 3) < 1e-12);
});
