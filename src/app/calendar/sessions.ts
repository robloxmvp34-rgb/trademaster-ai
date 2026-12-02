/**
 * Time-zone helpers for session clocks. Pure functions using Intl/IANA zones only —
 * no hard-coded UTC offsets, so US/UK daylight-saving mismatches are handled correctly.
 */

export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number; // 0 = Sunday … 6 = Saturday
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" });
    fmtCache.set(tz, f);
  }
  return f;
}
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Wall-clock parts of an instant in a given IANA zone. */
export function zonedParts(date: Date, tz: string): ZonedParts {
  const p: Record<string, string> = {};
  for (const x of partsFormatter(tz).formatToParts(date)) p[x.type] = x.value;
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour % 24, minute: +p.minute, second: +p.second, weekday: WD[p.weekday] ?? 0 };
}

/** Offset (ms) of the zone from UTC at a given instant: local wall-clock minus UTC. */
export function tzOffsetMs(date: Date, tz: string): number {
  const p = zonedParts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Convert a wall-clock time in `tz` to the real instant. Handles DST gaps (a non-existent
 * local time is moved forward by the gap, as most libraries do) and overlaps (earlier instant).
 * Day/hour overflow is allowed (e.g. hour 24 means 00:00 the next day).
 */
export function zonedTimeToUtc(year: number, month: number, day: number, hour: number, minute: number, tz: string, second = 0): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute, second);
  const o1 = tzOffsetMs(new Date(guess), tz);
  let t = guess - o1;
  const o2 = tzOffsetMs(new Date(t), tz);
  if (o2 !== o1) {
    const t2 = guess - o2;
    // If t2 maps back to the requested wall time it is valid; otherwise we are in a gap.
    t = tzOffsetMs(new Date(t2), tz) === o2 ? t2 : Math.max(t, t2);
  }
  // Overlap: prefer the earlier instant if an hour earlier also reads the same wall time.
  const earlier = t - 3600_000;
  const pe = zonedParts(new Date(earlier), tz);
  const pt = zonedParts(new Date(t), tz);
  if (pe.hour === pt.hour && pe.minute === pt.minute && pe.day === pt.day) t = earlier;
  return new Date(t);
}

/** Calendar date (y, m, d) shifted by n days — pure calendar arithmetic, no zone involved. */
export function addDays(y: number, m: number, d: number, n: number) {
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return { year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate(), weekday: x.getUTCDay() };
}

/** Start and end instants of the local calendar day containing `date` in `tz` (23/24/25 h). */
export function dayBounds(date: Date, tz: string) {
  const p = zonedParts(date, tz);
  const n = addDays(p.year, p.month, p.day, 1);
  return { start: zonedTimeToUtc(p.year, p.month, p.day, 0, 0, tz), end: zonedTimeToUtc(n.year, n.month, n.day, 0, 0, tz) };
}

export function formatTime(date: Date, tz: string, seconds = false) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}), hourCycle: "h23" }).format(date);
}

export function zoneAbbrev(date: Date, tz: string) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "short" }).formatToParts(date).find((x) => x.type === "timeZoneName");
  return p?.value ?? tz;
}

/* ---------------- Sessions / windows ---------------- */

export interface WindowDef {
  id: string;
  label: string;
  tz: string; // zone the window is defined in
  start: [number, number]; // local h, m
  end: [number, number]; // local h, m (end <= start means it crosses midnight)
  /** Local weekdays (in `tz`, of the START date) on which the window occurs. */
  days: number[];
  tone: "emerald" | "electric" | "violet" | "amber" | "bear";
  note?: string;
}

export interface Occurrence {
  def: WindowDef;
  start: Date;
  end: Date;
}

const WEEKDAYS = [1, 2, 3, 4, 5];

export const SESSIONS: WindowDef[] = [
  { id: "asia", label: "Asian (Tokyo)", tz: "Asia/Tokyo", start: [9, 0], end: [18, 0], days: WEEKDAYS, tone: "violet", note: "Tokyo 09:00–18:00 JST. Japan does not observe daylight saving." },
  { id: "london", label: "London", tz: "Europe/London", start: [8, 0], end: [16, 30], days: WEEKDAYS, tone: "electric", note: "London 08:00–16:30 local time." },
  { id: "ny-fx", label: "New York (FX)", tz: "America/New_York", start: [8, 0], end: [17, 0], days: WEEKDAYS, tone: "emerald", note: "Approximate FX session, 08:00–17:00 New York time." },
  { id: "ny-cash", label: "NY cash equities", tz: "America/New_York", start: [9, 30], end: [16, 0], days: WEEKDAYS, tone: "amber", note: "NYSE/Nasdaq regular hours 09:30–16:00 New York time (holidays not accounted for)." },
];

export const KILL_ZONES: WindowDef[] = [
  { id: "kz-asia", label: "Asian kill zone", tz: "America/New_York", start: [20, 0], end: [0, 0], days: [0, 1, 2, 3, 4], tone: "violet" },
  { id: "kz-london", label: "London kill zone", tz: "America/New_York", start: [2, 0], end: [5, 0], days: WEEKDAYS, tone: "electric" },
  { id: "kz-nyam", label: "New York AM kill zone", tz: "America/New_York", start: [7, 0], end: [10, 0], days: WEEKDAYS, tone: "emerald" },
  { id: "kz-lclose", label: "London close kill zone", tz: "America/New_York", start: [10, 0], end: [12, 0], days: WEEKDAYS, tone: "amber" },
];

export const SILVER_BULLETS: WindowDef[] = [
  { id: "sb-london", label: "London Silver Bullet", tz: "America/New_York", start: [3, 0], end: [4, 0], days: WEEKDAYS, tone: "electric" },
  { id: "sb-am", label: "AM Silver Bullet", tz: "America/New_York", start: [10, 0], end: [11, 0], days: WEEKDAYS, tone: "emerald" },
  { id: "sb-pm", label: "PM Silver Bullet", tz: "America/New_York", start: [14, 0], end: [15, 0], days: WEEKDAYS, tone: "violet" },
];

/** All occurrences of a window whose local start date is within [-2, +2] days of `around`. */
export function occurrences(def: WindowDef, around: Date): Occurrence[] {
  const p = zonedParts(around, def.tz);
  const out: Occurrence[] = [];
  for (let k = -2; k <= 2; k++) {
    const d = addDays(p.year, p.month, p.day, k);
    if (!def.days.includes(d.weekday)) continue;
    const crosses = def.end[0] * 60 + def.end[1] <= def.start[0] * 60 + def.start[1];
    const e = crosses ? addDays(d.year, d.month, d.day, 1) : d;
    out.push({ def, start: zonedTimeToUtc(d.year, d.month, d.day, def.start[0], def.start[1], def.tz), end: zonedTimeToUtc(e.year, e.month, e.day, def.end[0], def.end[1], def.tz) });
  }
  return out;
}

export interface WindowState {
  open: boolean;
  /** When open: current occurrence. */
  current?: Occurrence;
  /** Next occurrence starting after now. */
  next?: Occurrence;
}

export function windowState(def: WindowDef, now: Date): WindowState {
  const occ = occurrences(def, now);
  const current = occ.find((o) => o.start <= now && now < o.end);
  const next = occ.filter((o) => o.start > now).sort((a, b) => +a.start - +b.start)[0];
  return { open: !!current, current, next };
}

/** Occurrences clipped to [start, end) — e.g. a viewer's local day — for timeline drawing. */
export function segmentsWithin(def: WindowDef, start: Date, end: Date): Occurrence[] {
  const mid = new Date((+start + +end) / 2);
  return occurrences(def, mid)
    .filter((o) => o.end > start && o.start < end)
    .map((o) => ({ def, start: o.start < start ? start : o.start, end: o.end > end ? end : o.end }));
}

/** Overlap between two sets of occurrences. */
export function overlaps(a: Occurrence[], b: Occurrence[]) {
  const out: { start: Date; end: Date }[] = [];
  for (const x of a)
    for (const y of b) {
      const s = x.start > y.start ? x.start : y.start;
      const e = x.end < y.end ? x.end : y.end;
      if (s < e) out.push({ start: s, end: e });
    }
  return out;
}

export function fmtDuration(ms: number) {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}
