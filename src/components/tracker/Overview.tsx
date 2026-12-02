"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ChevronRight, GitCompare, Plus, ShieldCheck, Trophy, Users, Scale, LineChart as LineIcon, NotebookPen } from "lucide-react";
import { useStore } from "@/store";
import type { TrackedTrade, TrackedTrader } from "@/store/types";
import { Badge, Button, Card, cn, Empty, fmtPct, PageHeader, Tabs, Tip } from "@/components/ui";
import { CompareLines, Sparkline, type CompareSeries } from "./Charts";
import { HonestyPanel } from "./HonestyPanel";
import { TraderForm } from "./TraderForm";
import { accentVar, Avatar, closedOf, curveFor, evidenceMix, EvidenceBar, fmtPf, fmtUnit, mainUnit, platformIcon, pnlTone, relDays, statsFor, UNITS, unitName, unitShort, unitsUsed, winLoss, type Unit } from "./shared";

type SortKey = "winrate" | "pnl" | "trades" | "recent";

export interface TraderRow {
  trader: TrackedTrader;
  trades: TrackedTrade[];
  wl: ReturnType<typeof winLoss>;
  winRate: number | null;
  unit: Unit | null;
  units: Unit[];
  stats: ReturnType<typeof statsFor> | null;
  curve: number[];
  last: string | null;
  weakShare: number;
}

function buildRow(trader: TrackedTrader, trades: TrackedTrade[]): TraderRow {
  const wl = winLoss(trades);
  const closed = closedOf(trades);
  const unit = mainUnit(closed) ?? mainUnit(trades);
  const inUnit = unit ? closed.filter((t) => t.pnlUnit === unit) : [];
  return {
    trader,
    trades,
    wl,
    winRate: wl.closed ? wl.wins / wl.closed : null,
    unit,
    units: unitsUsed(trades),
    stats: inUnit.length ? statsFor(inUnit) : null,
    curve: curveFor(inUnit).map((p) => p.equity),
    last: trades.length ? trades.reduce((a, t) => (t.date > a ? t.date : a), trades[0].date) : null,
    weakShare: evidenceMix(trades).weakShare,
  };
}

const traderHref = (id: string) => ({ pathname: "/tracker", query: { id } });

export function Overview() {
  const traders = useStore((s) => s.trackedTraders);
  const trades = useStore((s) => s.trackedTrades);
  const currency = useStore((s) => s.profile.currency);
  const [formOpen, setFormOpen] = useState(false);
  const [sort, setSort] = useState<SortKey>("recent");

  const rows = useMemo(() => traders.map((t) => buildRow(t, trades.filter((x) => x.traderId === t.id))), [traders, trades]);
  const sorted = useMemo(() => {
    const r = [...rows];
    const nullLast = (a: number | null, b: number | null) => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : b - a);
    if (sort === "winrate") r.sort((a, b) => nullLast(a.winRate, b.winRate) || b.wl.closed - a.wl.closed);
    if (sort === "trades") r.sort((a, b) => b.trades.length - a.trades.length);
    if (sort === "recent") r.sort((a, b) => (b.last ?? "").localeCompare(a.last ?? "") || b.trader.createdAt.localeCompare(a.trader.createdAt));
    if (sort === "pnl") r.sort((a, b) => (a.unit && b.unit ? UNITS.indexOf(a.unit) - UNITS.indexOf(b.unit) : a.unit ? -1 : b.unit ? 1 : 0) || nullLast(a.stats?.totalPnl ?? null, b.stats?.totalPnl ?? null));
    return r;
  }, [rows, sort]);

  const mix = evidenceMix(trades.filter((t) => traders.some((x) => x.id === t.traderId)));
  const mixedUnits = new Set(sorted.map((r) => r.unit).filter(Boolean)).size > 1;

  const addBtn = (label: string, big?: boolean) => (
    <Button variant="primary" onClick={() => setFormOpen(true)} className={big ? "h-11 px-5" : "h-10"}>
      <Plus className="h-4 w-4" /> {label}
    </Button>
  );

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Track" title="Trader Tracker" subtitle="Follow the traders you watch on YouTube, X, Discord or anywhere else, log the trades they post, and see what their record really looks like once the losses are counted too." actions={traders.length ? addBtn("Add trader") : undefined} />

      {traders.length === 0 ? (
        <EmptyHero onAdd={() => setFormOpen(true)} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Mini icon={<Users className="h-3.5 w-3.5" />} label="Traders followed" value={String(traders.length)} sub={`${rows.filter((r) => r.trades.length).length} with trades logged`} />
            <Mini icon={<NotebookPen className="h-3.5 w-3.5" />} label="Trades logged" value={String(mix.n)} sub={`${trades.filter((t) => t.result === "open" && traders.some((x) => x.id === t.traderId)).length} still open`} />
            <Mini icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Verified" value={mix.n ? fmtPct(mix.counts.verified / mix.n) : "—"} sub={`${mix.counts.verified} of ${mix.n} trades`} tone="text-emerald" />
            <Mini icon={<AlertTriangle className="h-3.5 w-3.5" />} label="Weak evidence" value={mix.n ? fmtPct(mix.weakShare) : "—"} sub="Screenshot or claimed only" tone={mix.weakShare > 0.5 ? "text-amber" : undefined} />
          </div>

          <Card
            padded={false}
            title={
              <span className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber" /> Leaderboard
              </span>
            }
            subtitle={mixedUnits ? "P&L is shown in each trader's most-used unit and never mixed across units." : "P&L is shown in each trader's most-used unit."}
            action={<Tabs size="sm" value={sort} onChange={setSort} tabs={[{ id: "recent", label: "Recent" }, { id: "winrate", label: "Win rate" }, { id: "pnl", label: "P&L" }, { id: "trades", label: "Trades" }]} />}
          >
            {sort === "pnl" && mixedUnits && <p className="-mt-2 px-5 pb-3 text-[11px] text-amber">Sorted by unit first, then P&amp;L: a % figure can&apos;t be ranked against a money figure.</p>}
            {/* Desktop table */}
            <div className="hidden lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-line bg-panel-2/40 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="py-2 pl-5 font-semibold">#</th>
                    <th className="py-2 font-semibold">Trader</th>
                    <th className="py-2 text-right font-semibold">Trades</th>
                    <th className="py-2 text-right font-semibold">Win rate</th>
                    <th className="py-2 text-right font-semibold">Net P&amp;L</th>
                    <th className="py-2 text-right font-semibold">PF</th>
                    <th className="py-2 pl-6 font-semibold">Curve</th>
                    <th className="py-2 font-semibold">Evidence</th>
                    <th className="py-2 pr-5 text-right font-semibold">Last trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {sorted.map((r, i) => (
                    <DesktopRow key={r.trader.id} r={r} rank={i + 1} currency={currency} />
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <ul className="divide-y divide-line border-t border-line lg:hidden">
              {sorted.map((r, i) => (
                <MobileRow key={r.trader.id} r={r} rank={i + 1} currency={currency} />
              ))}
            </ul>
          </Card>

          <Compare rows={rows} currency={currency} />

          <HonestyPanel />
        </>
      )}

      <TraderForm open={formOpen} onClose={() => setFormOpen(false)} trader={null} />
    </div>
  );
}

function Mini({ icon, label, value, sub, tone }: { icon: React.ReactNode; label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="card p-4">
      <div className="label flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <div className={cn("kpi mt-1.5 text-xl sm:text-2xl", tone)}>{value}</div>
      <div className="mt-0.5 truncate text-xs text-muted">{sub}</div>
    </div>
  );
}

function WinRateCell({ r }: { r: TraderRow }) {
  if (r.winRate === null) return <span className="text-faint">—</span>;
  return (
    <span className="relative z-10 inline-flex items-center gap-1.5">
      {r.wl.closed < 20 && (
        <Tip text={`Only ${r.wl.closed} closed trade${r.wl.closed === 1 ? "" : "s"}. Too few to tell skill from luck.`}>
          <AlertTriangle className="h-3.5 w-3.5 text-amber" aria-label="Small sample" />
        </Tip>
      )}
      <span className="tabular-nums">{fmtPct(r.winRate)}</span>
    </span>
  );
}

function DesktopRow({ r, rank, currency }: { r: TraderRow; rank: number; currency: "GBP" | "USD" | "EUR" }) {
  const PIcon = platformIcon(r.trader.platform);
  return (
    <tr className="group relative transition hover:bg-panel-2/50">
      <td className="py-3 pl-5 text-xs tabular-nums text-faint">{rank}</td>
      <td className="py-3">
        <Link prefetch={false} href={traderHref(r.trader.id)} className="flex items-center gap-3 rounded-lg after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50">
          <Avatar trader={r.trader} size="sm" />
          <span className="min-w-0">
            <span className="block truncate font-semibold group-hover:text-ink">{r.trader.name}</span>
            <span className="flex items-center gap-1 truncate text-xs text-muted">
              <PIcon className="h-3 w-3" /> {[r.trader.handle, r.trader.platform].filter(Boolean).join(" · ")}
            </span>
          </span>
        </Link>
      </td>
      <td className="py-3 text-right tabular-nums text-muted">
        {r.trades.length}
        {r.wl.open > 0 && <span className="block text-[10px] text-faint">{r.wl.open} open</span>}
      </td>
      <td className="py-3 text-right">
        <WinRateCell r={r} />
        {r.wl.closed > 0 && <span className="block text-[10px] tabular-nums text-faint">{r.wl.wins}W · {r.wl.losses}L</span>}
      </td>
      <td className={cn("py-3 text-right font-semibold tabular-nums", pnlTone(r.stats?.totalPnl ?? 0))}>
        {r.stats && r.unit ? fmtUnit(r.stats.totalPnl, r.unit, currency) : <span className="font-normal text-faint">—</span>}
        {r.unit && <span className="block text-[10px] font-normal text-faint">{r.units.length > 1 ? `in ${unitShort(r.unit, currency)} · +${r.units.length - 1} unit${r.units.length > 2 ? "s" : ""}` : `in ${unitShort(r.unit, currency)}`}</span>}
      </td>
      <td className="py-3 text-right tabular-nums text-muted">{r.stats ? fmtPf(r.stats.profitFactor, r.stats.wins) : "—"}</td>
      <td className="py-3 pl-6">
        <Sparkline values={r.curve} label={`${r.trader.name} cumulative P&L`} />
      </td>
      <td className="w-36 py-3 pr-4">
        <EvidenceBar trades={r.trades} />
        <span className={cn("mt-1 block text-[10px]", r.weakShare > 0.5 ? "text-amber" : "text-faint")}>{r.trades.length ? `${fmtPct(r.weakShare)} weak` : "no trades"}</span>
      </td>
      <td className="py-3 pr-5 text-right text-xs text-muted">{r.last ? relDays(r.last) : "—"}</td>
    </tr>
  );
}

function MobileRow({ r, rank, currency }: { r: TraderRow; rank: number; currency: "GBP" | "USD" | "EUR" }) {
  const PIcon = platformIcon(r.trader.platform);
  return (
    <li>
      <Link prefetch={false} href={traderHref(r.trader.id)} className="block px-4 py-4 transition active:bg-panel-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-electric/50">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar trader={r.trader} />
            <span className="absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-line bg-panel px-1 text-[10px] font-semibold tabular-nums text-muted">{rank}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{r.trader.name}</div>
            <div className="flex items-center gap-1 truncate text-xs text-muted">
              <PIcon className="h-3 w-3 shrink-0" /> <span className="truncate">{[r.trader.handle, r.trader.platform].filter(Boolean).join(" · ")}</span>
            </div>
          </div>
          <Sparkline values={r.curve} width={84} height={30} label={`${r.trader.name} cumulative P&L`} />
          <ChevronRight className="h-4 w-4 shrink-0 text-faint" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-line bg-panel-2/40 px-3 py-2.5">
          <div className="min-w-0">
            <div className="label text-[10px]">Net · {r.unit ? unitShort(r.unit, currency) : "—"}</div>
            <div className={cn("mt-0.5 truncate text-sm font-semibold tabular-nums", pnlTone(r.stats?.totalPnl ?? 0))}>{r.stats && r.unit ? fmtUnit(r.stats.totalPnl, r.unit, currency) : "—"}</div>
          </div>
          <div className="min-w-0">
            <div className="label text-[10px]">Win rate</div>
            <div className="mt-0.5 text-sm font-semibold">
              <WinRateCell r={r} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="label text-[10px]">Trades · PF</div>
            <div className="mt-0.5 truncate text-sm font-semibold tabular-nums">
              {r.trades.length} <span className="font-normal text-muted">· {r.stats ? fmtPf(r.stats.profitFactor, r.stats.wins) : "—"}</span>
            </div>
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-3">
          <EvidenceBar trades={r.trades} className="flex-1" />
          <span className={cn("shrink-0 text-[11px]", r.weakShare > 0.5 ? "text-amber" : "text-faint")}>{r.trades.length ? `${fmtPct(r.weakShare)} weak evidence` : "No trades yet"}</span>
          {r.last && <span className="shrink-0 text-[11px] text-faint">· {relDays(r.last)}</span>}
        </div>
      </Link>
    </li>
  );
}

/* ---------------- Compare ---------------- */

function Compare({ rows, currency }: { rows: TraderRow[]; currency: "GBP" | "USD" | "EUR" }) {
  const eligible = rows.filter((r) => r.wl.closed > 0);
  const [picked, setPicked] = useState<string[] | null>(null);
  const selected = (picked ?? eligible.slice(0, 2).map((r) => r.trader.id)).filter((id) => eligible.some((r) => r.trader.id === id));
  const chosen = selected.map((id) => eligible.find((r) => r.trader.id === id)!);
  const shared = UNITS.filter((u) => chosen.length > 0 && chosen.every((r) => closedOf(r.trades).some((t) => t.pnlUnit === u)));
  const [unitPick, setUnitPick] = useState<Unit | null>(null);
  const unit = unitPick && shared.includes(unitPick) ? unitPick : (shared.find((u) => chosen.some((r) => r.unit === u)) ?? shared[0] ?? null);

  const toggle = (id: string) => {
    const cur = selected;
    if (cur.includes(id)) setPicked(cur.filter((x) => x !== id));
    else if (cur.length < 3) setPicked([...cur, id]);
  };

  const seriesFor = (r: TraderRow, u: Unit): CompareSeries => ({ id: r.trader.id, name: r.trader.name, colour: accentVar(r.trader.colour), points: curveFor(closedOf(r.trades).filter((t) => t.pnlUnit === u)).map((p) => p.equity) });

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-electric" /> Compare
        </span>
      }
      subtitle="Pick 2–3 traders. Curves are cumulative P&L by trade number, in one unit at a time."
    >
      {eligible.length < 2 ? (
        <Empty icon={<LineIcon className="h-7 w-7" />} title="Need two traders with closed trades" body="Comparison appears once at least two traders each have a trade with a result." />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Traders to compare">
            {eligible.map((r) => {
              const on = selected.includes(r.trader.id);
              const full = !on && selected.length >= 3;
              return (
                <button
                  key={r.trader.id}
                  type="button"
                  aria-pressed={on}
                  disabled={full}
                  onClick={() => toggle(r.trader.id)}
                  className={cn("inline-flex min-h-[40px] items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50 disabled:opacity-40", on ? "border-faint/60 bg-panel-2 text-ink" : "border-line text-muted hover:text-ink")}
                >
                  <span className="h-7 w-7 [&>span]:h-7 [&>span]:w-7 [&>span]:rounded-full [&>span]:text-[10px]">
                    <Avatar trader={r.trader} size="sm" />
                  </span>
                  {r.trader.name}
                  {on && <span className="h-2 w-2 rounded-full" style={{ background: accentVar(r.trader.colour) }} />}
                </button>
              );
            })}
          </div>

          {chosen.length < 2 ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">Select at least two traders.</p>
          ) : unit ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {shared.length > 1 ? <Tabs size="sm" value={unit} onChange={(u) => setUnitPick(u)} tabs={shared.map((u) => ({ id: u, label: unitName(u, currency) }))} /> : <Badge tone="electric">All in {unitName(unit, currency)}</Badge>}
                <span className="text-[11px] text-faint">Only closed trades logged in {unitShort(unit, currency)} are drawn.</span>
              </div>
              <CompareLines series={chosen.map((r) => seriesFor(r, unit))} format={(v) => fmtUnit(v, unit, currency, false)} />
              <CompareTable chosen={chosen} unit={unit} currency={currency} />
            </>
          ) : (
            <>
              <p className="flex items-start gap-1.5 text-xs text-amber">
                <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0" /> These traders were logged in different units, so their curves can&apos;t share an axis. Each is shown in its own unit.
              </p>
              <div className={cn("grid gap-3", chosen.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2")}>
                {chosen.map((r) => (
                  <div key={r.trader.id} className="rounded-xl border border-line p-3">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold">{r.trader.name}</span>
                      <Badge>{r.unit ? unitName(r.unit, currency) : "—"}</Badge>
                    </div>
                    {r.unit && <CompareLines height={200} series={[seriesFor(r, r.unit)]} format={(v) => fmtUnit(v, r.unit!, currency, false)} />}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

function CompareTable({ chosen, unit, currency }: { chosen: TraderRow[]; unit: Unit; currency: "GBP" | "USD" | "EUR" }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {chosen.map((r) => {
        const closed = closedOf(r.trades).filter((t) => t.pnlUnit === unit);
        const s = statsFor(closed);
        return (
          <div key={r.trader.id} className="rounded-xl border border-line bg-panel-2/40 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: accentVar(r.trader.colour) }} />
              {r.trader.name}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="label text-[10px]">Net</div>
                <div className={cn("font-semibold tabular-nums", pnlTone(s.totalPnl))}>{fmtUnit(s.totalPnl, unit, currency)}</div>
              </div>
              <div>
                <div className="label text-[10px]">Trades</div>
                <div className="font-semibold tabular-nums">{s.count}</div>
              </div>
              <div>
                <div className="label text-[10px]">Win rate</div>
                <div className="font-semibold tabular-nums">
                  {fmtPct(s.winRate)}
                  {s.count < 20 && <span className="ml-1 text-[10px] font-normal text-amber">small n</span>}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Empty state ---------------- */

function EmptyHero({ onAdd }: { onAdd: () => void }) {
  const steps = [
    { n: "1", title: "Add a trader", body: "A YouTuber, someone on X or Discord, an eToro account, a friend. Name, platform and a link." },
    { n: "2", title: "Log what they post", body: "Wins and the losses you spot. P&L in money, %, R or pips, with how sure you are it happened." },
    { n: "3", title: "See the real record", body: "Win rate with its uncertainty, profit factor, drawdown and an honest sample-size verdict." },
  ];
  return (
    <div className="space-y-5">
      <section className="card relative overflow-hidden px-5 py-10 text-center sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-40 [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div className="pointer-events-none absolute -top-28 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald/15 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <div className="mx-auto flex w-fit -space-x-3">
            {(["emerald", "electric", "violet"] as const).map((c, i) => (
              <span key={c} className={cn("flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-panel ring-1 ring-inset", c === "emerald" ? "bg-emerald/15 text-emerald ring-emerald/30" : c === "electric" ? "bg-electric/15 text-electric ring-electric/30" : "bg-violet/15 text-violet ring-violet/30")} style={{ transform: `rotate(${(i - 1) * 8}deg)` }} aria-hidden>
                {i === 1 ? <Trophy className="h-5 w-5" /> : <Users className="h-5 w-5" />}
              </span>
            ))}
          </div>
          <h2 className="mt-6 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Keep score on the traders you follow</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">Social feeds show the wins. Here you write down every trade you see them take, mark how much evidence there is, and let the numbers decide whether they&apos;re worth listening to. Nothing is pre-filled: it starts empty and only shows what you log.</p>
          <div className="mt-6 flex justify-center">
            <Button variant="primary" onClick={onAdd} className="h-12 px-6 text-sm">
              <Plus className="h-4 w-4" /> Add your first trader
            </Button>
          </div>
        </div>
        <ol className="relative mx-auto mt-10 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="rounded-xl border border-line bg-panel-2/50 p-4">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald/15 text-xs font-semibold text-emerald">{s.n}</span>
              <h3 className="mt-2 text-sm font-semibold">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <HonestyPanel />
    </div>
  );
}
