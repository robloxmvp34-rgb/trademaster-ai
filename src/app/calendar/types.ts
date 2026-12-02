// Shared between the calendar page and its (server-only) API route.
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
