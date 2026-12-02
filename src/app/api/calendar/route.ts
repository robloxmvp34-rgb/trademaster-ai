import { NextResponse } from "next/server";

// Route handlers are uncached in Next 15; the upstream fetch itself is cached for 10 minutes
// via `next: { revalidate: 600 }` (no `force-dynamic`, which would disable that fetch cache).

export interface CalendarEvent {
  /** ISO-8601 UTC instant (Finnhub reports times in UTC). */
  time: string;
  country: string;
  event: string;
  impact: "high" | "medium" | "low" | "unknown";
  actual: number | null;
  estimate: number | null;
  prev: number | null;
  unit: string;
}

export type CalendarResponse =
  | { configured: false }
  | { configured: true; error: string; status?: number }
  | { configured: true; source: "finnhub"; from: string; to: string; fetchedAt: string; events: CalendarEvent[] };

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : null);

function normalise(raw: unknown): CalendarEvent[] {
  const list = (raw as { economicCalendar?: unknown })?.economicCalendar;
  if (!Array.isArray(list)) return [];
  const out: CalendarEvent[] = [];
  for (const r of list as Record<string, unknown>[]) {
    if (!r || typeof r !== "object" || typeof r.event !== "string" || typeof r.time !== "string") continue;
    // "2026-12-04 13:30:00" (UTC) → ISO
    const t = new Date(r.time.includes("T") ? r.time : r.time.replace(" ", "T") + "Z");
    if (Number.isNaN(+t)) continue;
    const imp = String(r.impact ?? "").toLowerCase();
    out.push({
      time: t.toISOString(),
      country: typeof r.country === "string" ? r.country.toUpperCase() : "",
      event: r.event,
      impact: imp === "high" || imp === "medium" || imp === "low" ? imp : "unknown",
      actual: num(r.actual),
      estimate: num(r.estimate),
      prev: num(r.prev),
      unit: typeof r.unit === "string" ? r.unit : "",
    });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

export async function GET() {
  const key = process.env.FINNHUB_API_KEY?.trim();
  if (!key) return NextResponse.json({ configured: false } satisfies CalendarResponse);

  const now = new Date();
  const from = ymd(now);
  const to = ymd(new Date(now.getTime() + 7 * 86400000));
  const url = `https://finnhub.io/api/v1/calendar/economic?from=${from}&to=${to}&token=${encodeURIComponent(key)}`;

  try {
    const res = await fetch(url, { next: { revalidate: 600 }, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (res.status === 401 || res.status === 403)
      return NextResponse.json({ configured: true, status: res.status, error: "The calendar provider rejected the request. Your Finnhub plan may not include the economic calendar endpoint, or the key is invalid." } satisfies CalendarResponse);
    if (res.status === 429) return NextResponse.json({ configured: true, status: 429, error: "Rate limit reached at the calendar provider. Try again in a minute." } satisfies CalendarResponse);
    if (!res.ok) return NextResponse.json({ configured: true, status: res.status, error: `The calendar provider returned HTTP ${res.status}.` } satisfies CalendarResponse);
    const json = (await res.json()) as unknown;
    if (json && typeof json === "object" && "error" in json)
      return NextResponse.json({ configured: true, error: "The calendar provider returned an error (the endpoint may require a paid plan)." } satisfies CalendarResponse);
    return NextResponse.json({ configured: true, source: "finnhub", from, to, fetchedAt: new Date().toISOString(), events: normalise(json) } satisfies CalendarResponse);
  } catch (e) {
    // Never echo the URL (it contains the key).
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return NextResponse.json({ configured: true, error: timeout ? "The calendar provider did not respond in time." : "Could not reach the calendar provider." } satisfies CalendarResponse);
  }
}
