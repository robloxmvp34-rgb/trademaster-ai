"use client";
import { api, STATIC_HOSTING } from "@/lib/base";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, Clock, ExternalLink, Globe2, Info, Radio, RefreshCw, Sparkles, Zap } from "lucide-react";
import { useStore } from "@/store";
import { Badge, Button, Card, cn, Empty, Notice, PageHeader, Select, Skeleton, Tabs, Toggle } from "@/components/ui";
import type { CalendarEvent, CalendarResponse } from "./types";
import { dayBounds, fmtDuration, formatTime, KILL_ZONES, occurrences, overlaps, segmentsWithin, SESSIONS, SILVER_BULLETS, windowState, zoneAbbrev, zonedParts, zonedTimeToUtc, type WindowDef } from "./sessions";
import { EVENT_TYPES } from "./eventTypes";

const NY = "America/New_York";
const TYO = "Asia/Tokyo";
const LON = "Europe/London";

const toneBg: Record<WindowDef["tone"], string> = { emerald: "bg-emerald", electric: "bg-electric", violet: "bg-violet", amber: "bg-amber", bear: "bg-bear" };
const toneText: Record<WindowDef["tone"], string> = { emerald: "text-emerald", electric: "text-electric", violet: "text-violet", amber: "text-amber", bear: "text-bear" };

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(iv);
  }, [ms]);
  return now;
}

function validTz(tz: string) {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return tz;
  } catch {
    return LON;
  }
}

function cityOf(tz: string) {
  return tz === LON ? "UK" : (tz.split("/").pop() ?? tz).replace(/_/g, " ");
}

export default function CalendarPage() {
  const profileTz = useStore((s) => s.profile.timezone);
  const tz = validTz(profileTz || LON);
  const now = useNow(1000);
  const local = cityOf(tz);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tools"
        title="Economic calendar & sessions"
        subtitle={`Live session clocks converted to your time zone (${tz}) with real IANA daylight-saving rules, plus the scheduled releases that move markets. Volatility around news is a risk to manage, not an opportunity to chase.`}
      />

      <Clocks now={now} tz={tz} />
      <Timeline now={now} tz={tz} local={local} />

      <div className="grid gap-5 xl:grid-cols-2">
        <SessionStatus now={now} tz={tz} local={local} />
        <KillZones now={now} tz={tz} local={local} />
      </div>

      <LiveCalendar now={now} tz={tz} local={local} />
    </div>
  );
}

/* ---------------- Clocks ---------------- */
function Clocks({ now, tz }: { now: Date; tz: string }) {
  const zones = [
    { tz, label: tz === LON ? "United Kingdom" : cityOf(tz), primary: true },
    ...(tz !== LON ? [{ tz: LON, label: "London", primary: false }] : []),
    { tz: NY, label: "New York", primary: false },
    { tz: TYO, label: "Tokyo", primary: false },
  ];
  const baseOff = zonedParts(now, tz);
  const baseMin = Date.UTC(baseOff.year, baseOff.month - 1, baseOff.day, baseOff.hour, baseOff.minute);
  return (
    <div className={cn("grid gap-3", zones.length === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-3")}>
      {zones.map((z) => {
        const p = zonedParts(now, z.tz);
        const diffH = (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - baseMin) / 3600000;
        const t = formatTime(now, z.tz, true);
        return (
          <section key={z.tz} className={cn("card relative min-w-0 overflow-hidden p-3 sm:p-4", z.primary && "bg-[radial-gradient(120%_80%_at_0%_0%,rgb(var(--emerald)/.10),transparent_55%)]")} aria-label={`${z.label} time`}>
            <div className="flex items-center justify-between gap-2">
              <span className="label flex min-w-0 items-center gap-1.5 truncate">
                <Globe2 className="hidden h-3 w-3 shrink-0 sm:block" /> {z.label === "United Kingdom" ? <><span className="sm:hidden">UK</span><span className="hidden sm:inline">United Kingdom</span></> : z.label}
              </span>
              <Badge tone={z.primary ? "emerald" : "muted"} className="hidden sm:inline-flex">{zoneAbbrev(now, z.tz)}</Badge>
            </div>
            <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums tracking-tight sm:mt-2 sm:text-3xl" suppressHydrationWarning>
              {t.slice(0, 5)}
              <span className="text-xs text-faint sm:text-lg">{t.slice(5)}</span>
            </div>
            <div className="mt-0.5 text-[11px] text-muted sm:text-xs">
              <span className="sm:hidden">{zoneAbbrev(now, z.tz)} · </span>
              {new Intl.DateTimeFormat("en-GB", { timeZone: z.tz, weekday: "short", day: "numeric", month: "short" }).format(now)}
              {!z.primary && <span className="hidden text-faint sm:inline"> · {diffH === 0 ? "same as you" : `${diffH > 0 ? "+" : "−"}${Math.abs(diffH)}h vs you`}</span>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ---------------- 24-hour timeline ---------------- */
function Timeline({ now, tz, local }: { now: Date; tz: string; local: string }) {
  const { start, end } = useMemo(() => dayBounds(now, tz), [now, tz]);
  const span = +end - +start;
  const pos = (d: Date) => ((+d - +start) / span) * 100;
  const london = SESSIONS.find((s) => s.id === "london")!;
  const nyfx = SESSIONS.find((s) => s.id === "ny-fx")!;
  const overlap = overlaps(segmentsWithin(london, start, end), segmentsWithin(nyfx, start, end));
  const hours: Date[] = [];
  for (let t = +start; t < +end; t += 3600000) hours.push(new Date(t));
  const hoursLen = Math.round(span / 3600000);
  const dayLabel = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(now);

  const rows: { title: string; group: string; segs: { start: Date; end: Date; tone: WindowDef["tone"]; label: string }[] }[] = [
    ...SESSIONS.map((s) => ({ title: s.label, group: "Sessions", segs: segmentsWithin(s, start, end).map((o) => ({ ...o, tone: s.tone, label: s.label })) })),
    { title: "London / NY overlap", group: "Sessions", segs: overlap.map((o) => ({ ...o, tone: "bear" as const, label: "London / New York overlap" })) },
    ...KILL_ZONES.map((k) => ({ title: k.label.replace(" kill zone", ""), group: "ICT kill zones", segs: segmentsWithin(k, start, end).map((o) => ({ ...o, tone: k.tone, label: k.label })) })),
    { title: "Silver Bullet", group: "Silver Bullet windows", segs: SILVER_BULLETS.flatMap((b) => segmentsWithin(b, start, end).map((o) => ({ ...o, tone: b.tone, label: b.label }))) },
  ];

  return (
    <Card
      title={`Today in ${local} time`}
      subtitle={`${dayLabel} · ${hoursLen}-hour day · all bars converted from their home time zones for today's date`}
      action={
        <Badge tone="emerald">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald" /> Live
        </Badge>
      }
    >
      <div className="relative">
        {/* hour axis */}
        <div className="flex">
          <div className="w-24 shrink-0 sm:w-40" />
          <div className="relative h-5 flex-1">
            {hours.map((h, i) => (
              <span key={+h} className={cn("absolute -translate-x-1/2 font-mono text-[10px] tabular-nums text-faint", i % 3 !== 0 && "hidden sm:inline", i === 0 && "translate-x-0")} style={{ left: `${pos(h)}%` }}>
                {formatTime(h, tz).slice(0, 2)}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          {rows.map((r, i) => (
            <div key={`${r.group}-${r.title}`}>
              {(i === 0 || rows[i - 1].group !== r.group) && <div className={cn("label mb-1", i > 0 && "mt-3")}>{r.group}</div>}
              <div className="flex items-center">
                <div className="w-24 shrink-0 truncate pr-2 text-[11px] text-muted sm:w-40 sm:text-xs" title={r.title}>
                  {r.title}
                </div>
                <div className="relative h-6 flex-1 overflow-hidden rounded-md bg-panel-2">
                  {hours.map((h) => (
                    <span key={+h} className="absolute inset-y-0 w-px bg-line/60" style={{ left: `${pos(h)}%` }} />
                  ))}
                  {r.segs.map((s, j) => {
                    const active = s.start <= now && now < s.end;
                    return (
                      <div
                        key={j}
                        className={cn("absolute inset-y-1 rounded-[5px] ring-1 ring-inset ring-white/10 transition-opacity", toneBg[s.tone], active ? "opacity-90" : "opacity-40")}
                        style={{ left: `${pos(s.start)}%`, width: `${Math.max(0.6, pos(s.end) - pos(s.start))}%` }}
                        title={`${s.label}: ${formatTime(s.start, tz)}–${formatTime(s.end, tz)} ${local} time`}
                        role="img"
                        aria-label={`${s.label} from ${formatTime(s.start, tz)} to ${formatTime(s.end, tz)}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* now marker */}
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex">
          <div className="w-24 shrink-0 sm:w-40" />
          <div className="relative flex-1">
            <div className="absolute bottom-0 top-4 w-0.5 -translate-x-1/2 rounded bg-ink shadow-[0_0_10px_rgb(var(--ink)/.6)]" style={{ left: `${pos(now)}%` }}>
              <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-ink" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-faint">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0.5 rounded bg-ink" /> Now {formatTime(now, tz)}
        </span>
        <span>Brighter bars are active now.</span>
        <span>Sessions shown Monday to Friday; bank holidays are not accounted for.</span>
      </div>
    </Card>
  );
}

/* ---------------- Session status ---------------- */
function Countdown({ now, st }: { now: Date; st: ReturnType<typeof windowState> }) {
  if (st.open && st.current) return <span className="tabular-nums">closes in {fmtDuration(+st.current.end - +now)}</span>;
  if (st.next) return <span className="tabular-nums">opens in {fmtDuration(+st.next.start - +now)}</span>;
  return <span>—</span>;
}

function SessionStatus({ now, tz, local }: { now: Date; tz: string; local: string }) {
  const london = SESSIONS.find((s) => s.id === "london")!;
  const nyfx = SESSIONS.find((s) => s.id === "ny-fx")!;
  const ov = overlaps(occurrences(london, now), occurrences(nyfx, now)).sort((a, b) => +a.start - +b.start);
  const ovNow = ov.find((o) => o.start <= now && now < o.end);
  const ovNext = ov.find((o) => o.start > now);
  const today = dayBounds(now, tz);
  const ovToday = ov.find((o) => o.start >= today.start && o.start < today.end);

  return (
    <Card title="Market sessions" subtitle={`Open/closed state and countdowns. Times in ${local} time (${zoneAbbrev(now, tz)}).`} glow="electric">
      <ul className="divide-y divide-line/70">
        {SESSIONS.map((s) => {
          const st = windowState(s, now);
          const segs = segmentsWithin(s, today.start, today.end);
          const ref = st.current ?? st.next;
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0">
              <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", toneBg[s.tone], st.open ? "animate-pulse-dot" : "opacity-40")} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{s.label}</span>
                  {st.open ? <Badge tone="emerald">Open</Badge> : <Badge tone="muted">Closed</Badge>}
                </div>
                <div className="mt-0.5 text-xs text-muted">
                  {segs.length ? segs.map((o) => `${formatTime(o.start, tz)}–${formatTime(o.end, tz)}`).join(", ") : ref ? `Next: ${new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short" }).format(ref.start)} ${formatTime(ref.start, tz)}` : "Not today"}
                  <span className="text-faint"> · {s.note}</span>
                </div>
              </div>
              <div className={cn("text-xs font-medium", st.open ? "text-emerald" : "text-muted")}>
                <Countdown now={now} st={st} />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 rounded-xl border border-bear/25 bg-bear/[.06] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Zap className="h-4 w-4 text-bear" /> London / New York overlap
          </div>
          {ovNow ? <Badge tone="bear">Active now · ends in {fmtDuration(+ovNow.end - +now)}</Badge> : ovNext ? <Badge tone="muted">Starts in {fmtDuration(+ovNext.start - +now)}</Badge> : null}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {ovToday ? `Today ${formatTime(ovToday.start, tz)}–${formatTime(ovToday.end, tz)} ${local} time. ` : "No overlap today (weekend). "}
          Typically the most liquid window for EUR, GBP and USD pairs. It begins an hour earlier for UK users in the weeks when US and UK clocks change on different dates.
        </p>
      </div>
    </Card>
  );
}

/* ---------------- Kill zones ---------------- */
function KillZones({ now, tz, local }: { now: Date; tz: string; local: string }) {
  const nyAbbr = zoneAbbrev(now, NY);
  const Row = ({ w }: { w: WindowDef }) => {
    const st = windowState(w, now);
    const ref = st.current ?? st.next;
    const hm = (x: [number, number]) => `${String(x[0]).padStart(2, "0")}:${String(x[1]).padStart(2, "0")}`;
    return (
      <tr className={cn("border-t border-line/70", st.open && "bg-panel-2/60")}>
        <td className="py-2 pr-2">
          <div className="flex items-center gap-2">
            <span className={cn("h-2 w-2 shrink-0 rounded-full", toneBg[w.tone], !st.open && "opacity-40")} aria-hidden />
            <span className={cn("text-xs font-medium sm:text-sm", st.open && toneText[w.tone])}>{w.label}</span>
          </div>
        </td>
        <td className="whitespace-nowrap py-2 pr-2 font-mono text-[11px] text-faint sm:text-xs">
          {hm(w.start)}–{hm(w.end)}
        </td>
        <td className="whitespace-nowrap py-2 pr-2 font-mono text-[11px] sm:text-xs">{ref ? `${formatTime(ref.start, tz)}–${formatTime(ref.end, tz)}` : "—"}</td>
        <td className="whitespace-nowrap py-2 text-right text-[11px] text-muted sm:text-xs">{st.open ? <span className="text-emerald">now · {fmtDuration(+st.current!.end - +now)} left</span> : st.next ? `in ${fmtDuration(+st.next.start - +now)}` : "—"}</td>
      </tr>
    );
  };
  const Table = ({ title, items }: { title: string; items: WindowDef[] }) => (
    <div className="-mx-1 overflow-x-auto px-1 scrollbar-thin">
      <table className="w-full min-w-[340px] text-left">
        <caption className="label mb-1 text-left">{title}</caption>
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-faint">
            <th className="pb-1.5 font-medium">Window</th>
            <th className="pb-1.5 font-medium">NY ({nyAbbr})</th>
            <th className="pb-1.5 font-medium">{local}</th>
            <th className="pb-1.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((w) => (
            <Row key={w.id} w={w} />
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <Card title="ICT kill zones & Silver Bullet windows" subtitle={`Defined in New York time, converted to ${local} time for the current or next occurrence.`} glow="violet">
      <div className="space-y-4">
        <Table title="Kill zones" items={KILL_ZONES} />
        <Table title="Silver Bullet windows" items={SILVER_BULLETS} />
      </div>
      <div className="mt-4">
        <Notice tone="amber" icon={<AlertTriangle className="h-4 w-4" />} title="A convention, not proof of edge">
          These windows are a teaching convention popularised by ICT. They describe when liquidity and volatility tend to be higher; they do not show that trading inside them is profitable. Test any time-based rule on your own data, with costs, before trusting it.
        </Notice>
      </div>
    </Card>
  );
}

/* ---------------- Live calendar ---------------- */
type Impact = "all" | "high" | "medium" | "low";

function LiveCalendar({ now, tz, local }: { now: Date; tz: string; local: string }) {
  const [data, setData] = useState<CalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = () => {
    setLoading(true);
    setFailed(false);
    if (STATIC_HOSTING) {
      setData({ configured: false });
      setLoading(false);
      return;
    }
    fetch(api("/api/calendar"))
      .then((r) => r.json() as Promise<CalendarResponse>)
      .then(setData)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
    const iv = setInterval(load, 10 * 60 * 1000);
    return () => clearInterval(iv);
  }, []);

  const live = data && data.configured && "events" in data ? data : null;
  const reason = failed
    ? "The calendar service could not be reached from your browser."
    : data && !data.configured
      ? "No calendar provider is configured. Set FINNHUB_API_KEY on the server (see .env.example) to load the next seven days of scheduled releases."
      : data && data.configured && "error" in data
        ? data.error
        : null;

  return (
    <div className="space-y-5">
      {loading && !data ? (
        <Card title="Economic calendar">
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        </Card>
      ) : live ? (
        <LiveTable events={live.events} now={now} tz={tz} local={local} fetchedAt={live.fetchedAt} onRefresh={load} loading={loading} />
      ) : (
        <Notice tone="amber" icon={<Radio className="h-4 w-4" />} title={data && data.configured ? "Live calendar unavailable" : "Live calendar not configured"}>
          <p>{reason}</p>
          <p className="mt-1">
            Everything below is an <strong className="text-ink">illustrative guide to event types</strong>, not a schedule. Check real dates and times on an official source or your broker before trading.
          </p>
          {data && data.configured && (
            <Button size="sm" variant="outline" className="mt-2" onClick={load} loading={loading}>
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </Button>
          )}
        </Notice>
      )}

      <Demonstration now={now} tz={tz} local={local} live={!!live} />
    </div>
  );
}

const COUNTRY_NAMES: Record<string, string> = { US: "United States", GB: "United Kingdom", UK: "United Kingdom", EU: "Euro area", DE: "Germany", FR: "France", IT: "Italy", ES: "Spain", JP: "Japan", CN: "China", CA: "Canada", AU: "Australia", NZ: "New Zealand", CH: "Switzerland" };

function fmtVal(v: number | null, unit: string) {
  if (v === null) return "—";
  return `${v.toLocaleString("en-GB", { maximumFractionDigits: 2 })}${unit && unit.length <= 2 ? unit : unit ? ` ${unit}` : ""}`;
}

function LiveTable({ events, now, tz, local, fetchedAt, onRefresh, loading }: { events: CalendarEvent[]; now: Date; tz: string; local: string; fetchedAt: string; onRefresh: () => void; loading: boolean }) {
  const [impact, setImpact] = useState<Impact>("high");
  const [country, setCountry] = useState("all");
  const [hidePast, setHidePast] = useState(true);
  const countries = useMemo(() => Array.from(new Set(events.map((e) => e.country).filter(Boolean))).sort(), [events]);
  const rows = events.filter((e) => (impact === "all" || e.impact === impact) && (country === "all" || e.country === country) && (!hidePast || new Date(e.time).getTime() > now.getTime() - 30 * 60000));
  const nextHigh = events.find((e) => e.impact === "high" && new Date(e.time) > now);
  const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-emerald" /> Economic calendar · next 7 days
        </span>
      }
      subtitle={`Live data from Finnhub · fetched ${new Date(fetchedAt).toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" })} · server cache refreshes every 10 minutes · times in ${local} time`}
      action={
        <Button size="sm" variant="ghost" onClick={onRefresh} loading={loading} aria-label="Refresh calendar">
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
      }
    >
      {nextHigh && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-bear/30 bg-bear/[.07] px-4 py-3">
          <div className="min-w-0">
            <div className="label text-bear">Next high-impact release</div>
            <div className="mt-0.5 truncate text-sm font-medium">
              {nextHigh.country} · {nextHigh.event}
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-lg font-semibold tabular-nums text-bear">{fmtDuration(+new Date(nextHigh.time) - +now)}</div>
            <div className="text-[11px] text-muted">
              {new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(nextHigh.time))}
            </div>
          </div>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs
          size="sm"
          value={impact}
          onChange={setImpact}
          tabs={[
            { id: "high", label: "High" },
            { id: "medium", label: "Medium" },
            { id: "low", label: "Low" },
            { id: "all", label: "All" },
          ]}
        />
        <Select ariaLabel="Filter by country" className="h-8 w-auto py-1 text-xs" value={country} onChange={setCountry} options={[{ value: "all", label: "All countries" }, ...countries.map((c) => ({ value: c, label: COUNTRY_NAMES[c] ? `${c} · ${COUNTRY_NAMES[c]}` : c }))]} />
        <Toggle checked={hidePast} onChange={setHidePast} label={<span className="text-xs">Hide past</span>} />
        <span className="ml-auto text-xs text-faint">{rows.length} events</span>
      </div>

      {rows.length === 0 ? (
        <Empty icon={<CalendarClock className="h-7 w-7" />} title="No events match these filters" body="Try another impact level or country, or show past releases." />
      ) : (
        <>
          {/* desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-faint">
                  <th className="pb-2 font-medium">Time</th>
                  <th className="pb-2 font-medium">Countdown</th>
                  <th className="pb-2 font-medium">Ctry</th>
                  <th className="pb-2 font-medium">Event</th>
                  <th className="pb-2 font-medium">Impact</th>
                  <th className="pb-2 text-right font-medium">Actual</th>
                  <th className="pb-2 text-right font-medium">Forecast</th>
                  <th className="pb-2 text-right font-medium">Previous</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => {
                  const t = new Date(e.time);
                  const newDay = i === 0 || dayKey(new Date(rows[i - 1].time)) !== dayKey(t);
                  const past = t <= now;
                  const soon = !past && +t - +now < 30 * 60000;
                  return (
                    <FragmentRows key={`${e.time}-${e.event}-${i}`} newDay={newDay} dayLabel={new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "short" }).format(t)}>
                      <tr className={cn("border-t border-line/60", e.impact === "high" && "bg-bear/[.05]", past && "opacity-60")}>
                        <td className={cn("whitespace-nowrap border-l-2 py-2 pl-2 pr-3 font-mono text-xs tabular-nums", e.impact === "high" ? "border-bear" : "border-transparent")}>{formatTime(t, tz)}</td>
                        <td className={cn("whitespace-nowrap py-2 pr-3 text-xs tabular-nums", soon ? "font-semibold text-amber" : "text-muted")}>{past ? "Released" : fmtDuration(+t - +now)}</td>
                        <td className="py-2 pr-3 text-xs font-medium">{e.country}</td>
                        <td className="py-2 pr-3">{e.event}</td>
                        <td className="py-2 pr-3">
                          <ImpactBadge impact={e.impact} />
                        </td>
                        <td className="whitespace-nowrap py-2 pr-3 text-right font-mono text-xs font-semibold tabular-nums">{fmtVal(e.actual, e.unit)}</td>
                        <td className="whitespace-nowrap py-2 pr-3 text-right font-mono text-xs tabular-nums text-muted">{fmtVal(e.estimate, e.unit)}</td>
                        <td className="whitespace-nowrap py-2 text-right font-mono text-xs tabular-nums text-faint">{fmtVal(e.prev, e.unit)}</td>
                      </tr>
                    </FragmentRows>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* mobile list */}
          <ul className="space-y-2 md:hidden">
            {rows.map((e, i) => {
              const t = new Date(e.time);
              const past = t <= now;
              return (
                <li key={`${e.time}-${e.event}-${i}`} className={cn("rounded-xl border p-3", e.impact === "high" ? "border-bear/40 bg-bear/[.05]" : "border-line bg-panel-2/40", past && "opacity-60")}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums text-muted">{new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(t)}</span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-medium">{e.country}</span>
                      <ImpactBadge impact={e.impact} />
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium">{e.event}</div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 text-[11px] text-muted">
                    <span>{past ? "Released" : `in ${fmtDuration(+t - +now)}`}</span>
                    <span>A: {fmtVal(e.actual, e.unit)}</span>
                    <span>F: {fmtVal(e.estimate, e.unit)}</span>
                    <span>P: {fmtVal(e.prev, e.unit)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="mt-3 text-[11px] text-faint">Times, forecasts and impact ratings come from the provider and can change or be wrong. Verify critical releases against the official source.</p>
    </Card>
  );
}

function FragmentRows({ newDay, dayLabel, children }: { newDay: boolean; dayLabel: string; children: React.ReactNode }) {
  return (
    <>
      {newDay && (
        <tr>
          <td colSpan={8} className="pb-1 pt-4 text-xs font-semibold text-ink">
            {dayLabel}
          </td>
        </tr>
      )}
      {children}
    </>
  );
}

function ImpactBadge({ impact }: { impact: CalendarEvent["impact"] }) {
  if (impact === "high") return <Badge tone="bear">High</Badge>;
  if (impact === "medium") return <Badge tone="amber">Medium</Badge>;
  if (impact === "low") return <Badge tone="muted">Low</Badge>;
  return <Badge tone="muted">n/a</Badge>;
}

/* ---------------- Demonstration (illustrative) ---------------- */
function Demonstration({ now, tz, local, live }: { now: Date; tz: string; local: string; live: boolean }) {
  const typicalLocal = (t: { tz: string; h: number; m: number }) => {
    const p = zonedParts(now, t.tz);
    return formatTime(zonedTimeToUtc(p.year, p.month, p.day, t.h, t.m, t.tz), tz);
  };
  return (
    <section aria-labelledby="demo-heading" className={cn("card relative overflow-hidden p-5", !live && "border-dashed")}>
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-20 [mask-image:radial-gradient(60%_60%_at_100%_0%,black,transparent)]" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge tone="amber">
              <Sparkles className="h-3 w-3" /> Demonstration
            </Badge>
            <h2 id="demo-heading" className="mt-2 font-display text-lg font-semibold tracking-tight">
              Illustrative schedule, not live data
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">
              The release types below routinely move markets. Cadences are typical patterns only and change around holidays and policy calendars; no dates on this page are real events. The {local}-time conversions show what the usual release time would be <em>today</em>, given today&apos;s daylight-saving rules.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Explainer icon={<Info className="h-4 w-4 text-electric" />} title="Actual vs forecast">
            The <strong className="text-ink">forecast</strong> (consensus) is what economists expected; the <strong className="text-ink">actual</strong> is the released number. Prices usually move on the <em>surprise</em>, the gap between the two, because the forecast is already priced in. A &ldquo;good&rdquo; number can still sell off if it was less good than expected.
          </Explainer>
          <Explainer icon={<Zap className="h-4 w-4 text-amber" />} title="Spreads widen">
            Liquidity providers pull quotes in the seconds around a release. Spreads can be many times wider than normal, and stop orders can fill well beyond their level (slippage). Your planned risk can be exceeded.
          </Explainer>
          <Explainer icon={<AlertTriangle className="h-4 w-4 text-bear" />} title="Whipsaw">
            The first spike frequently reverses as the detail is digested, stopping out both buyers and sellers. Many plans simply avoid opening trades in the minutes either side of high-impact news.
          </Explainer>
        </div>

        <ul className="mt-5 grid gap-3 lg:grid-cols-2">
          {EVENT_TYPES.map((e) => (
            <li key={e.id} className="rounded-xl border border-line bg-panel-2/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone={e.region === "US" ? "electric" : e.region === "UK" ? "violet" : e.region === "EU" ? "emerald" : "muted"}>{e.region}</Badge>
                  <h3 className="text-sm font-semibold">{e.name}</h3>
                </div>
                <Badge tone="bear">High impact</Badge>
              </div>
              <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-faint">Typical cadence</dt>
                <dd className="text-muted">{e.cadence}</dd>
                {e.typical && (
                  <>
                    <dt className="text-faint">Typical time</dt>
                    <dd className="text-muted">
                      {e.typical.label}
                      {e.typical.tz !== tz && (
                        <>
                          {" "}
                          = <span className="font-mono text-ink">{typicalLocal(e.typical)}</span> {local} time today
                        </>
                      )}
                    </dd>
                  </>
                )}
                <dt className="text-faint">Verify on</dt>
                <dd className="text-muted">{e.source}</dd>
              </dl>
              <p className="mt-2.5 text-xs leading-relaxed text-muted">
                <strong className="text-ink">Why it matters. </strong>
                {e.why}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                <strong className="text-ink">Actual vs forecast. </strong>
                {e.surprise}
              </p>
              <ul className="mt-2 space-y-1">
                {e.effects.map((x) => (
                  <li key={x} className="flex gap-2 text-xs text-muted">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-faint" />
                    {x}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-faint">
          <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
          Typical timings are a guide only and must be verified on the official source (statistics agency or central bank) for each release. When US and UK clocks change on different dates, US releases arrive an hour earlier than usual in UK time.
        </p>
        <p className="mt-1 flex items-start gap-2 text-[11px] leading-relaxed text-faint">
          <Clock className="mt-0.5 h-3 w-3 shrink-0" />
          Common rule of thumb in trading plans: no new positions from 15 minutes before to 15 minutes after a high-impact release relevant to your instrument.
        </p>
      </div>
    </section>
  );
}

function Explainer({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">{children}</p>
    </div>
  );
}
