import { test } from "node:test";
import assert from "node:assert/strict";
import { zonedTimeToUtc, zonedParts, tzOffsetMs, occurrences, windowState, segmentsWithin, dayBounds, formatTime, SESSIONS, KILL_ZONES, SILVER_BULLETS, overlaps } from "../src/app/calendar/sessions";

const LON = "Europe/London";
const NY = "America/New_York";
const TYO = "Asia/Tokyo";
const iso = (d: Date) => d.toISOString().slice(0, 16) + "Z";
const def = (id: string) => [...SESSIONS, ...KILL_ZONES, ...SILVER_BULLETS].find((x) => x.id === id)!;
/** UK wall time of a window's occurrence that starts on the given local date (in the window's zone). */
function ukTimes(id: string, y: number, m: number, d: number) {
  const w = def(id);
  const o = occurrences(w, zonedTimeToUtc(y, m, d, 12, 0, w.tz)).find((x) => {
    const p = zonedParts(x.start, w.tz);
    return p.year === y && p.month === m && p.day === d;
  });
  assert.ok(o, `${id} occurs on ${y}-${m}-${d}`);
  return `${formatTime(o.start, LON)}–${formatTime(o.end, LON)}`;
}

test("zonedTimeToUtc basic conversions", () => {
  assert.equal(iso(zonedTimeToUtc(2026, 1, 15, 9, 30, NY)), "2026-01-15T14:30Z"); // EST −5
  assert.equal(iso(zonedTimeToUtc(2026, 7, 15, 9, 30, NY)), "2026-07-15T13:30Z"); // EDT −4
  assert.equal(iso(zonedTimeToUtc(2026, 1, 15, 8, 0, LON)), "2026-01-15T08:00Z"); // GMT
  assert.equal(iso(zonedTimeToUtc(2026, 7, 15, 8, 0, LON)), "2026-07-15T07:00Z"); // BST
  assert.equal(iso(zonedTimeToUtc(2026, 7, 15, 9, 0, TYO)), "2026-07-15T00:00Z"); // JST +9, no DST
});

test("round trip through zonedParts for many instants and zones", () => {
  for (const tz of [LON, NY, TYO, "Australia/Sydney", "Asia/Kolkata"])
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 7 * 3600_000 + 13 * 60_000) {
      const p = zonedParts(new Date(t), tz);
      const back = zonedTimeToUtc(p.year, p.month, p.day, p.hour, p.minute, tz, p.second);
      // Ambiguous (fall-back) wall times resolve to the earlier instant; both read the same wall clock.
      const bp = zonedParts(back, tz);
      assert.deepEqual([bp.year, bp.month, bp.day, bp.hour, bp.minute], [p.year, p.month, p.day, p.hour, p.minute], `${tz} ${new Date(t).toISOString()}`);
    }
});

test("DST gap and overlap handling", () => {
  // 29 Mar 2026 01:30 London does not exist (clocks jump 01:00 GMT → 02:00 BST): moved forward to 02:30 BST.
  assert.equal(iso(zonedTimeToUtc(2026, 3, 29, 1, 30, LON)), "2026-03-29T01:30Z");
  // 25 Oct 2026 01:30 London happens twice: earlier (BST) instant chosen.
  assert.equal(iso(zonedTimeToUtc(2026, 10, 25, 1, 30, LON)), "2026-10-25T00:30Z");
  assert.equal(tzOffsetMs(new Date("2026-03-09T12:00:00Z"), NY), -4 * 3600_000);
  assert.equal(tzOffsetMs(new Date("2026-03-09T12:00:00Z"), LON), 0);
});

test("normal week (January): NY cash open is 14:30 UK", () => {
  assert.equal(ukTimes("ny-cash", 2026, 1, 14), "14:30–21:00");
  assert.equal(ukTimes("ny-fx", 2026, 1, 14), "13:00–22:00");
  assert.equal(ukTimes("london", 2026, 1, 14), "08:00–16:30");
  assert.equal(ukTimes("asia", 2026, 1, 14), "00:00–09:00");
  assert.equal(ukTimes("kz-london", 2026, 1, 14), "07:00–10:00");
  assert.equal(ukTimes("sb-am", 2026, 1, 14), "15:00–16:00");
});

test("March DST-mismatch week (US on EDT, UK still on GMT): everything NY-based is one hour earlier in UK", () => {
  // US clocks changed 8 Mar 2026, UK changes 29 Mar 2026. Week of 9–13 Mar.
  assert.equal(ukTimes("ny-cash", 2026, 3, 11), "13:30–20:00");
  assert.equal(ukTimes("ny-fx", 2026, 3, 11), "12:00–21:00");
  assert.equal(ukTimes("london", 2026, 3, 11), "08:00–16:30");
  assert.equal(ukTimes("asia", 2026, 3, 11), "00:00–09:00");
  assert.equal(ukTimes("kz-london", 2026, 3, 11), "06:00–09:00");
  assert.equal(ukTimes("kz-nyam", 2026, 3, 11), "11:00–14:00");
  assert.equal(ukTimes("kz-asia", 2026, 3, 11), "00:00–04:00"); // 20:00 NY Wed → 00:00 UK Thu
  assert.equal(ukTimes("sb-london", 2026, 3, 11), "07:00–08:00");
  assert.equal(ukTimes("sb-am", 2026, 3, 11), "14:00–15:00");
  assert.equal(ukTimes("sb-pm", 2026, 3, 11), "18:00–19:00");
  // After both have changed (April): back to the usual relationship.
  assert.equal(ukTimes("ny-cash", 2026, 4, 8), "14:30–21:00");
  assert.equal(ukTimes("asia", 2026, 4, 8), "01:00–10:00");
});

test("October DST-mismatch week (UK back on GMT, US still on EDT)", () => {
  // UK clocks changed 25 Oct 2026, US changes 1 Nov 2026. Week of 26–30 Oct.
  assert.equal(ukTimes("ny-cash", 2026, 10, 28), "13:30–20:00");
  assert.equal(ukTimes("ny-fx", 2026, 10, 28), "12:00–21:00");
  assert.equal(ukTimes("london", 2026, 10, 28), "08:00–16:30");
  assert.equal(ukTimes("kz-nyam", 2026, 10, 28), "11:00–14:00");
  assert.equal(ukTimes("sb-am", 2026, 10, 28), "14:00–15:00");
  // Week before (both on summer time) and week after (both on winter time) are the usual 14:30.
  assert.equal(ukTimes("ny-cash", 2026, 10, 21), "14:30–21:00");
  assert.equal(ukTimes("ny-cash", 2026, 11, 4), "14:30–21:00");
});

test("London/NY overlap shifts in mismatch weeks", () => {
  const span = (y: number, m: number, d: number) => {
    const around = zonedTimeToUtc(y, m, d, 12, 0, LON);
    const ov = overlaps(occurrences(def("london"), around), occurrences(def("ny-fx"), around)).find((o) => zonedParts(o.start, LON).day === d)!;
    return `${formatTime(ov.start, LON)}–${formatTime(ov.end, LON)}`;
  };
  assert.equal(span(2026, 1, 14), "13:00–16:30");
  assert.equal(span(2026, 3, 11), "12:00–16:30");
  assert.equal(span(2026, 10, 28), "12:00–16:30");
});

test("open/closed state and weekends", () => {
  const wedNoonUk = new Date("2026-01-14T12:00:00Z");
  assert.equal(windowState(def("london"), wedNoonUk).open, true);
  assert.equal(windowState(def("ny-cash"), wedNoonUk).open, false);
  assert.equal(iso(windowState(def("ny-cash"), wedNoonUk).next!.start), "2026-01-14T14:30Z");
  const sat = new Date("2026-01-17T12:00:00Z");
  assert.equal(windowState(def("london"), sat).open, false);
  assert.equal(iso(windowState(def("london"), sat).next!.start), "2026-01-19T08:00Z");
});

test("UK day bounds are 23 h / 25 h on change days and timeline segments clip correctly", () => {
  const spring = dayBounds(new Date("2026-03-29T12:00:00Z"), LON);
  assert.equal((+spring.end - +spring.start) / 3600_000, 23);
  const autumn = dayBounds(new Date("2026-10-25T12:00:00Z"), LON);
  assert.equal((+autumn.end - +autumn.start) / 3600_000, 25);
  // Asian kill zone of Tue 13 Jan (20:00–00:00 NY = 01:00–05:00 UK Wed) lies inside UK Wednesday.
  const wed = dayBounds(new Date("2026-01-14T12:00:00Z"), LON);
  const segs = segmentsWithin(def("kz-asia"), wed.start, wed.end);
  assert.equal(segs.length, 1);
  assert.equal(`${formatTime(segs[0].start, LON)}–${formatTime(segs[0].end, LON)}`, "01:00–05:00");
});
