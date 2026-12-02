"use client";

import { AtSign, Camera, Globe, LineChart, MessagesSquare, Music, PlaySquare, Send, UserRound, type LucideIcon } from "lucide-react";
import type { Currency, TrackedTrade, TrackedTrader } from "@/store/types";
import { computeStats, equityCurve, type TradeLike } from "@/lib/engine/stats";
import { cn, fmtMoney } from "@/components/ui";

/* ---------------- Units ---------------- */

export type Unit = TrackedTrade["pnlUnit"];
export const UNITS: Unit[] = ["currency", "percent", "R", "pips"];

export const unitShort = (u: Unit, cur: Currency) => (u === "currency" ? cur : u === "percent" ? "%" : u === "R" ? "R" : "pips");
export const unitName = (u: Unit, cur: Currency) => (u === "currency" ? `Money (${cur})` : u === "percent" ? "Percent (%)" : u === "R" ? "R-multiple" : "Pips");

/** Format a P&L figure in its own unit. Different units are never added together anywhere in the tracker. */
export function fmtUnit(x: number, u: Unit, cur: Currency, signed = true) {
  if (!Number.isFinite(x)) return "—";
  const sign = signed && x > 0 ? "+" : "";
  if (u === "currency") return sign + fmtMoney(x, cur);
  const n = Math.abs(x) >= 1000 ? x.toLocaleString("en-GB", { maximumFractionDigits: 1 }) : x.toFixed(u === "pips" ? 1 : 2);
  if (u === "percent") return `${sign}${n}%`;
  if (u === "R") return `${sign}${n}R`;
  return `${sign}${n} pips`;
}

/* ---------------- Platforms ---------------- */

export const PLATFORMS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "YouTube", label: "YouTube", icon: PlaySquare },
  { value: "X / Twitter", label: "X / Twitter", icon: AtSign },
  { value: "Instagram", label: "Instagram", icon: Camera },
  { value: "TikTok", label: "TikTok", icon: Music },
  { value: "Discord", label: "Discord", icon: MessagesSquare },
  { value: "Telegram", label: "Telegram", icon: Send },
  { value: "eToro", label: "eToro", icon: LineChart },
  { value: "Friend", label: "Friend", icon: UserRound },
  { value: "Other", label: "Other", icon: Globe },
];
export const platformIcon = (p?: string) => PLATFORMS.find((x) => x.value === p)?.icon ?? Globe;

/* ---------------- Social links (never guessed: built only from what the user typed) ---------------- */

const cleanHandle = (h?: string) => (h ?? "").trim().replace(/^@+/, "").replace(/[^A-Za-z0-9._-]/g, "");

/** Direct profile URL for a platform + handle, when that platform has a predictable profile address. */
export function profileUrlFor(platform?: string, handle?: string): string | null {
  const h = cleanHandle(handle);
  if (!h) return null;
  switch (platform) {
    case "YouTube":
      return `https://www.youtube.com/@${h}`;
    case "X / Twitter":
      return `https://x.com/${h}`;
    case "Instagram":
      return `https://www.instagram.com/${h}/`;
    case "TikTok":
      return `https://www.tiktok.com/@${h}`;
    case "Telegram":
      return `https://t.me/${h}`;
    case "eToro":
      return `https://www.etoro.com/people/${h}`;
    default:
      return null;
  }
}

/** The link to show for a saved trader: their saved profile link, else one built from platform + handle. */
export const traderLink = (t: Pick<TrackedTrader, "url" | "platform" | "handle">) => safeUrl(t.url) ?? profileUrlFor(t.platform, t.handle);

/** Search links so the user can find and check the right person by name. */
export function searchLinksFor(name: string): { label: string; href: string; icon: LucideIcon }[] {
  const q = encodeURIComponent(name.trim());
  const qt = encodeURIComponent(`${name.trim()} trader`);
  return [
    { label: "YouTube", href: `https://www.youtube.com/results?search_query=${qt}`, icon: PlaySquare },
    { label: "X", href: `https://x.com/search?q=${q}&f=user`, icon: AtSign },
    { label: "TikTok", href: `https://www.tiktok.com/search/user?q=${q}`, icon: Music },
    { label: "Instagram", href: `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com ${name.trim()}`)}`, icon: Camera },
    { label: "Google", href: `https://www.google.com/search?q=${qt}`, icon: Globe },
  ];
}

/** Recognise a pasted profile link (or @handle) and split it into platform + handle. */
export function parseProfileInput(input: string): { platform?: string; handle?: string; url?: string } | null {
  const s = input.trim();
  if (!/^(https?:\/\/)?(www\.|m\.)?[a-z0-9.-]+\.[a-z]{2,}\//i.test(s)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.replace(/^(www\.|m\.)/, "");
    const seg = u.pathname.split("/").filter(Boolean);
    const first = seg[0] ?? "";
    const map: Record<string, string> = { "youtube.com": "YouTube", "x.com": "X / Twitter", "twitter.com": "X / Twitter", "instagram.com": "Instagram", "tiktok.com": "TikTok", "t.me": "Telegram", "etoro.com": "eToro" };
    const platform = map[host];
    if (!platform) return { url: u.href };
    let handle = first.replace(/^@/, "");
    if (platform === "YouTube" && !first.startsWith("@")) handle = first === "c" || first === "user" ? (seg[1] ?? "") : "";
    if (platform === "eToro") handle = first === "people" ? (seg[1] ?? "") : "";
    return { platform, handle: handle ? `@${handle}` : undefined, url: u.href };
  } catch {
    return null;
  }
}

/* ---------------- Accent colours (literal class names so Tailwind keeps them) ---------------- */

export const ACCENTS = ["emerald", "electric", "violet", "amber", "bear"] as const;
export type Accent = (typeof ACCENTS)[number];
export const ACCENT_NAME: Record<Accent, string> = { emerald: "Emerald", electric: "Electric blue", violet: "Violet", amber: "Amber", bear: "Red" };
export const ACCENT_CLS: Record<Accent, { avatar: string; dot: string; ring: string; text: string; glow: string }> = {
  emerald: { avatar: "bg-emerald/15 text-emerald ring-emerald/30", dot: "bg-emerald", ring: "ring-emerald", text: "text-emerald", glow: "bg-emerald/20" },
  electric: { avatar: "bg-electric/15 text-electric ring-electric/30", dot: "bg-electric", ring: "ring-electric", text: "text-electric", glow: "bg-electric/20" },
  violet: { avatar: "bg-violet/15 text-violet ring-violet/30", dot: "bg-violet", ring: "ring-violet", text: "text-violet", glow: "bg-violet/20" },
  amber: { avatar: "bg-amber/15 text-amber ring-amber/30", dot: "bg-amber", ring: "ring-amber", text: "text-amber", glow: "bg-amber/20" },
  bear: { avatar: "bg-bear/15 text-bear ring-bear/30", dot: "bg-bear", ring: "ring-bear", text: "text-bear", glow: "bg-bear/20" },
};
export const accentOf = (c?: string): Accent => ((ACCENTS as readonly string[]).includes(c ?? "") ? (c as Accent) : "emerald");
export const accentVar = (c?: string) => `rgb(var(--${accentOf(c)}))`;

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function Avatar({ trader, size = "md" }: { trader: Pick<TrackedTrader, "name" | "colour">; size?: "sm" | "md" | "lg" }) {
  const a = ACCENT_CLS[accentOf(trader.colour)];
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-xl font-display font-semibold ring-1 ring-inset",
        a.avatar,
        size === "sm" && "h-8 w-8 text-[11px]",
        size === "md" && "h-11 w-11 text-sm",
        size === "lg" && "h-16 w-16 rounded-2xl text-xl",
      )}
    >
      {initials(trader.name)}
    </span>
  );
}

/* ---------------- Evidence ---------------- */

export type Evidence = TrackedTrade["evidence"];
export const EVIDENCE: Record<Evidence, { label: string; short: string; tone: "emerald" | "amber" | "bear"; bar: string; desc: string }> = {
  verified: { label: "Verified", short: "Verified", tone: "emerald", bar: "bg-emerald", desc: "You checked it yourself: a broker statement, a verified track-record link or a live position you could see." },
  screenshot: { label: "Screenshot", short: "Screenshot", tone: "amber", bar: "bg-amber", desc: "A screenshot or clip was posted. Better than nothing, but screenshots are easy to fake or pick selectively." },
  claimed: { label: "Claimed only", short: "Claimed", tone: "bear", bar: "bg-bear", desc: "They said it happened (a post, a call-out, a message). Nothing to check it against." },
};
export const EVIDENCE_ORDER: Evidence[] = ["verified", "screenshot", "claimed"];

export function evidenceMix(trades: TrackedTrade[]) {
  const n = trades.length;
  const c = { verified: 0, screenshot: 0, claimed: 0 } as Record<Evidence, number>;
  for (const t of trades) c[t.evidence] += 1;
  return { n, counts: c, weakShare: n ? (c.screenshot + c.claimed) / n : 0 };
}

export function EvidenceBar({ trades, className }: { trades: TrackedTrade[]; className?: string }) {
  const m = evidenceMix(trades);
  return (
    <div className={cn("flex h-1.5 w-full overflow-hidden rounded-full bg-panel-2", className)} role="img" aria-label={m.n ? `Evidence: ${m.counts.verified} verified, ${m.counts.screenshot} screenshot, ${m.counts.claimed} claimed only` : "No trades yet"}>
      {m.n > 0 && EVIDENCE_ORDER.map((e) => <div key={e} className={EVIDENCE[e].bar} style={{ width: `${(m.counts[e] / m.n) * 100}%` }} />)}
    </div>
  );
}

/* ---------------- Results ---------------- */

export const RESULT_TONE: Record<TrackedTrade["result"], "emerald" | "bear" | "muted" | "electric"> = { win: "emerald", loss: "bear", breakeven: "muted", open: "electric" };
export const RESULT_LABEL: Record<TrackedTrade["result"], string> = { win: "Win", loss: "Loss", breakeven: "Breakeven", open: "Open" };

export const resultFromPnl = (pnl: number): TrackedTrade["result"] => (pnl > 0 ? "win" : pnl < 0 ? "loss" : "breakeven");

/* ---------------- Statistics (always within one unit) ---------------- */

export const closedOf = (trades: TrackedTrade[]) => trades.filter((t) => t.result !== "open");
const toLike = (t: TrackedTrade): TradeLike => ({ date: t.date, pnl: t.pnl, instrument: t.instrument, r: t.pnlUnit === "R" ? t.pnl : null });

/** Units used by these trades, most used first (ties keep the UNITS order). */
export function unitsUsed(trades: TrackedTrade[]): Unit[] {
  const c = new Map<Unit, number>();
  for (const t of trades) c.set(t.pnlUnit, (c.get(t.pnlUnit) ?? 0) + 1);
  return UNITS.filter((u) => c.has(u)).sort((a, b) => (c.get(b) ?? 0) - (c.get(a) ?? 0));
}
export const mainUnit = (trades: TrackedTrade[]): Unit | null => unitsUsed(trades)[0] ?? null;

export const statsFor = (closedInUnit: TrackedTrade[]) => computeStats(closedInUnit.map(toLike));
export const curveFor = (closedInUnit: TrackedTrade[]) => equityCurve(closedInUnit.map(toLike), 0);

/** Win rate does not depend on the unit, so it can use every closed trade. */
export function winLoss(trades: TrackedTrade[]) {
  const closed = closedOf(trades);
  const wins = closed.filter((t) => t.result === "win").length;
  const losses = closed.filter((t) => t.result === "loss").length;
  return { closed: closed.length, wins, losses, breakeven: closed.length - wins - losses, open: trades.length - closed.length };
}

export function sampleVerdict(n: number): { level: "none" | "tiny" | "small" | "early" | "usable"; tone: "amber" | "bear" | "electric" | "emerald"; title: string; text: string } {
  if (n === 0) return { level: "none", tone: "electric", title: "No closed trades yet", text: "Statistics appear once at least one trade has a result. Open trades are listed but never counted." };
  if (n < 10) return { level: "tiny", tone: "bear", title: `${n} logged trade${n === 1 ? "" : "s"}: far too few to judge skill`, text: "A coin flip produces streaks like this all the time. Nothing here says whether this trader has an edge." };
  if (n < 30) return { level: "small", tone: "amber", title: `${n} logged trades: still a small sample`, text: "Luck still dominates at this size. Treat the numbers as a description of what was posted, not a measure of skill." };
  if (n < 100) return { level: "early", tone: "electric", title: `${n} logged trades: early evidence`, text: "Patterns are starting to mean something, but the win-rate range is still wide, and the sample is only what you were able to see and log." };
  return { level: "usable", tone: "emerald", title: `${n} logged trades: a usable sample`, text: "Large enough to describe their posted record with some confidence, as long as the trades were not cherry-picked. Check the evidence mix below." };
}

/* ---------------- Misc ---------------- */

export const fmtDate = (iso: string, withTime = false) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return withTime ? d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const relDays = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (!Number.isFinite(days)) return "—";
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)} yr ago`;
};

/** Approximate size of a data URL in kilobytes. */
export const dataUrlKb = (d?: string) => (d ? Math.round((d.length * 0.75) / 1024) : 0);

export const fmtPf = (pf: number | null, wins: number) => (pf === null ? (wins ? "∞" : "—") : pf.toFixed(2));

export const pnlTone = (x: number) => (x > 0 ? "text-bull" : x < 0 ? "text-bear" : "text-muted");

/** Safe external URL (http/https only) or null. */
export function safeUrl(u?: string) {
  if (!u) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function Segmented<T extends string>({ value, onChange, options, label, className, size = "md", cols = true }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode; activeCls?: string }[]; label: string; className?: string; size?: "sm" | "md"; cols?: boolean }) {
  return (
    <div className={cn("grid gap-1 rounded-lg border border-line bg-panel-2 p-0.5", className)} style={cols ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50",
            size === "sm" ? "py-1.5 text-[11px]" : "min-h-[36px] py-1.5 text-xs",
            value === o.value ? (o.activeCls ?? "bg-panel text-ink shadow-card ring-1 ring-line") : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
