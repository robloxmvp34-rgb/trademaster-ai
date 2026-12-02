import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSmtPair } from "../src/lib/market/smt";
import { isValidCandle } from "../src/lib/market/indicators";

test("SMT pairs: primary takes its prior extreme, secondary fails to; candles valid", () => {
  for (const dir of ["bull", "bear"] as const)
    for (let seed = 1; seed <= 80; seed++) {
      const p = buildSmtPair(seed, dir);
      const a = p.primary.candles;
      const b = p.secondary.candles;
      assert.equal(a.length, b.length);
      b.forEach((c, i) => assert.ok(isValidCandle(c), `${dir} ${seed} bar ${i}`));
      const range = (arr: typeof a) => arr.slice(p.priorIndex - 1, p.sweepIndex - 1);
      if (dir === "bull") {
        assert.ok(a[p.sweepIndex].low < Math.min(...range(a).map((c) => c.low)), `primary lower low ${seed}`);
        assert.ok(b[p.sweepIndex].low > Math.min(...range(b).map((c) => c.low)), `secondary higher low ${seed}`);
      } else {
        assert.ok(a[p.sweepIndex].high > Math.max(...range(a).map((c) => c.high)), `primary higher high ${seed}`);
        assert.ok(b[p.sweepIndex].high < Math.max(...range(b).map((c) => c.high)), `secondary lower high ${seed}`);
      }
      // strongly correlated overall
      const ra = a.map((c, i) => (i ? c.close - a[i - 1].close : 0));
      const rb = b.map((c, i) => (i ? c.close - b[i - 1].close : 0));
      const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
      const ma = mean(ra), mb = mean(rb);
      const cov = ra.reduce((s, v, i) => s + (v - ma) * (rb[i] - mb), 0);
      const corr = cov / Math.sqrt(ra.reduce((s, v) => s + (v - ma) ** 2, 0) * rb.reduce((s, v) => s + (v - mb) ** 2, 0));
      assert.ok(corr > 0.6, `correlation ${corr.toFixed(2)} seed ${seed}`);
    }
});
