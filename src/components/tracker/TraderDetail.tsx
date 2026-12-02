"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, ExternalLink, Pencil, Plus, Scale, Trash2, Upload, UserX } from "lucide-react";
import { useStore } from "@/store";
import type { TrackedTrade, TrackedTrader } from "@/store/types";
import { Badge, Button, Card, cn, Empty, fmtPct, Modal, Notice, Stat, Tabs } from "@/components/ui";
import { BarList, EquityCurve } from "@/components/charts/Charts";
import { groupStats, winRateInterval } from "@/lib/engine/stats";
import { CsvImport } from "./CsvImport";
import { downloadText, slug, tradesToCsv } from "./csv";
import { HonestyPanel } from "./HonestyPanel";
import { QuickAdd } from "./QuickAdd";
import { TradeForm } from "./TradeForm";
import { TradeHistory } from "./TradeHistory";
import { TraderForm } from "./TraderForm";
import { ACCENT_CLS, accentOf, Avatar, closedOf, curveFor, EVIDENCE, EVIDENCE_ORDER, evidenceMix, EvidenceBar, fmtDate, fmtPf, fmtUnit, platformIcon, sampleVerdict, traderLink, statsFor, unitName, unitShort, unitsUsed, winLoss, type Unit } from "./shared";

export function TraderDetail({ id }: { id: string }) {
  const trader = useStore((s) => s.trackedTraders.find((t) => t.id === id));
  if (!trader)
    return (
      <div className="space-y-5">
        <BackLink />
        <Card>
          <Empty
            icon={<UserX className="h-8 w-8" />}
            title="Trader not found"
            body="They may have been deleted, or this link came from another device whose data hasn't synced here."
            action={
              <Link prefetch={false} href="/tracker" className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald px-4 text-sm font-medium text-black">
                Back to all traders
              </Link>
            }
          />
        </Card>
      </div>
    );
  return <Detail trader={trader} />;
}

function BackLink() {
  return (
    <Link prefetch={false} href="/tracker" className="-ml-2 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-muted transition hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> All traders
    </Link>
  );
}

function Detail({ trader }: { trader: TrackedTrader }) {
  const router = useRouter();
  const all = useStore((s) => s.trackedTrades);
  const currency = useStore((s) => s.profile.currency);
  const deleteTrader = useStore((s) => s.deleteTrader);
  const deleteTrade = useStore((s) => s.deleteTrackedTrade);
  const trades = useMemo(() => all.filter((t) => t.traderId === trader.id), [all, trader.id]);

  const [editTrader, setEditTrader] = useState(false);
  const [confirmTrader, setConfirmTrader] = useState(false);
  const [tradeForm, setTradeForm] = useState<{ open: boolean; trade: TrackedTrade | null }>({ open: false, trade: null });
  const [confirmTrade, setConfirmTrade] = useState<TrackedTrade | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [unitPick, setUnitPick] = useState<Unit | null>(null);
  const [group, setGroup] = useState<"instrument" | "month">("instrument");

  const closed = useMemo(() => closedOf(trades), [trades]);
  const units = useMemo(() => unitsUsed(closed), [closed]);
  const unit: Unit | null = unitPick && units.includes(unitPick) ? unitPick : (units[0] ?? null);
  const inUnit = useMemo(() => (unit ? closed.filter((t) => t.pnlUnit === unit) : []), [closed, unit]);
  const stats = useMemo(() => statsFor(inUnit), [inUnit]);
  const curve = useMemo(() => curveFor(inUnit), [inUnit]);
  const wl = winLoss(trades);
  const interval = winRateInterval(stats.wins, stats.count);
  const verdict = sampleVerdict(wl.closed);
  const mix = evidenceMix(trades);
  const fmt = (x: number, signed = true) => (unit ? fmtUnit(x, unit, currency, signed) : "—");

  const breakdown = useMemo(() => {
    if (group === "instrument") return groupStats(inUnit.map((t) => ({ date: t.date, pnl: t.pnl, instrument: t.instrument })), (t) => t.instrument).slice(0, 12);
    const g = groupStats(inUnit.map((t) => ({ date: t.date, pnl: t.pnl })), (t) => t.date.slice(0, 7));
    return g.sort((a, b) => a.key.localeCompare(b.key)).slice(-12);
  }, [inUnit, group]);
  const barData = breakdown.map((g) => ({ key: group === "month" ? new Date(`${g.key}-01T12:00:00`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) : g.key, net: Math.round(g.totalPnl * 100) / 100, n: g.count }));

  const PIcon = platformIcon(trader.platform);
  const link = traderLink(trader);
  const a = ACCENT_CLS[accentOf(trader.colour)];

  const exportCsv = () => downloadText(`tracker-${slug(trader.name)}-${new Date().toISOString().slice(0, 10)}.csv`, tradesToCsv(trades));

  return (
    <div className="space-y-5">
      <BackLink />

      {/* Profile header */}
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className={cn("pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full blur-3xl", a.glow)} />
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(60%_80%_at_100%_0%,black,transparent)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <Avatar trader={trader} size="lg" />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">{trader.name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {trader.handle &&
                  (link ? (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="mr-1 text-sm text-electric hover:underline">
                      {trader.handle}
                    </a>
                  ) : (
                    <span className="mr-1 text-sm text-muted">{trader.handle}</span>
                  ))}
                {trader.platform &&
                  (link ? (
                    <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Open ${trader.name} on ${trader.platform}`}>
                      <Badge tone="electric">
                        <PIcon className="h-3 w-3" /> {trader.platform} <ExternalLink className="h-3 w-3" />
                      </Badge>
                    </a>
                  ) : (
                    <Badge tone="electric">
                      <PIcon className="h-3 w-3" /> {trader.platform}
                    </Badge>
                  ))}
                {trader.style && <Badge>{trader.style}</Badge>}
                {link && (
                  <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1 rounded-md px-1.5 text-xs text-electric hover:underline">
                    Profile <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              {trader.notes && <p className="mt-2.5 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-muted">{trader.notes}</p>}
              <p className="mt-2 text-[11px] text-faint">Following since {fmtDate(trader.createdAt)}</p>
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
            <Button variant="primary" onClick={() => setTradeForm({ open: true, trade: null })} className="col-span-2 h-11 sm:h-10">
              <Plus className="h-4 w-4" /> Add trade
            </Button>
            <Button variant="secondary" onClick={exportCsv} disabled={!trades.length} className="h-11 sm:h-10" aria-label="Export trades as CSV">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button variant="secondary" onClick={() => setImportOpen(true)} className="h-11 sm:h-10" aria-label="Import trades from CSV">
              <Upload className="h-4 w-4" /> Import CSV
            </Button>
            <Button variant="secondary" onClick={() => setEditTrader(true)} className="h-11 sm:h-10">
              <Pencil className="h-4 w-4" /> Edit
            </Button>
            <Button variant="ghost" onClick={() => setConfirmTrader(true)} className="h-11 border border-line hover:border-bear/40 hover:text-bear sm:h-10">
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>
      </section>

      <QuickAdd trader={trader} />

      {trades.length > 0 && (
        <Notice tone={verdict.tone} title={verdict.title} icon={<Scale className="h-4 w-4" />}>
          {verdict.text}
          {wl.closed > 0 && (
            <span className="mt-1 block text-faint">
              Win rate {fmtPct(wl.wins / wl.closed)} ({wl.wins} of {wl.closed}); a 95% range for the true rate is {fmtPct(winRateInterval(wl.wins, wl.closed).low)} to {fmtPct(winRateInterval(wl.wins, wl.closed).high)}.
              {mix.weakShare > 0 && ` ${fmtPct(mix.weakShare)} of logged trades have weak evidence.`}
            </span>
          )}
        </Notice>
      )}

      {trades.length === 0 ? (
        <Card>
          <Empty icon={<Plus className="h-8 w-8" />} title={`No trades logged for ${trader.name} yet`} body="Add the trades you see them post or call, including the losses. Statistics, the equity curve and the breakdowns appear once a trade has a result." action={<Button variant="primary" className="h-11" onClick={() => setTradeForm({ open: true, trade: null })}><Plus className="h-4 w-4" /> Add the first trade</Button>} />
        </Card>
      ) : (
        <>
          {/* Unit switcher */}
          {units.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {units.length > 1 ? (
                <Tabs value={unit!} onChange={(u) => setUnitPick(u)} tabs={units.map((u) => ({ id: u, label: `${unitName(u, currency)} · ${closed.filter((t) => t.pnlUnit === u).length}` }))} />
              ) : (
                <Badge tone="electric">All closed trades in {unitName(unit!, currency)}</Badge>
              )}
              {units.length > 1 && <p className="text-xs text-faint">Statistics are per unit. Different units are never added together.</p>}
              {unit === "percent" && <p className="text-xs text-faint">Percentages are summed, not compounded.</p>}
            </div>
          )}

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Trades" value={String(trades.length)} sub={`${wl.wins}W · ${wl.losses}L · ${wl.breakeven}BE · ${wl.open} open`} />
            <Kpi label={`Net P&L · ${unit ? unitShort(unit, currency) : "—"}`} value={stats.count ? fmt(stats.totalPnl) : "—"} tone={stats.totalPnl > 0 ? "emerald" : stats.totalPnl < 0 ? "bear" : undefined} sub={`${stats.count} closed in this unit`} />
            <Kpi label="Win rate" value={stats.count ? fmtPct(stats.winRate) : "—"} sub={stats.count ? `95%: ${fmtPct(interval.low)}–${fmtPct(interval.high)}` : "No closed trades"} tip="Wilson 95% interval: the range the true win rate plausibly sits in, given this sample." warn={stats.count > 0 && stats.count < 20} />
            <Kpi label="Profit factor" value={stats.count ? fmtPf(stats.profitFactor, stats.wins) : "—"} sub="Gross win ÷ gross loss" />
            <Kpi label="Expectancy" value={stats.count ? fmt(stats.expectancy) : "—"} sub="Average per closed trade" tone={stats.expectancy > 0 ? "emerald" : stats.expectancy < 0 ? "bear" : undefined} />
            <Kpi label="Avg win / loss" pair value={<Pair a={stats.wins ? fmt(stats.avgWin) : "—"} b={stats.losses ? fmt(-stats.avgLoss) : "—"} />} sub={stats.wins && stats.losses ? `Ratio ${(stats.avgWin / stats.avgLoss).toFixed(2)} : 1` : "Needs wins and losses"} />
            <Kpi label="Best / worst" pair value={<Pair a={stats.wins ? fmt(stats.largestWin) : "—"} b={stats.losses ? fmt(stats.largestLoss) : "—"} />} sub="Single trades" />
            <Kpi label="Max drawdown" value={stats.count ? fmt(-stats.maxDrawdown, false) : "—"} tone={stats.maxDrawdown > 0 ? "bear" : undefined} sub={`Longest losing streak: ${stats.longestLosingStreak}`} />
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-3">
            <div className="min-w-0 space-y-5 xl:col-span-2">
              <Card title="Equity curve" subtitle={unit ? `Cumulative P&L in ${unitName(unit, currency)}, by trade number. Closed trades only, starting from 0.` : "Closed trades only"}>
                {inUnit.length ? <EquityCurve data={curve} baseline={0} currency={unit === "currency" ? (currency === "GBP" ? "£" : currency === "EUR" ? "€" : "$") : ""} height={260} /> : <Empty title="No closed trades yet" body="The curve starts once a trade has a result." />}
              </Card>
              <Card title="Breakdown" subtitle={`Net P&L in ${unit ? unitShort(unit, currency) : "—"}. Groups under 5 trades are anecdotes, not patterns.`} action={<Tabs size="sm" value={group} onChange={setGroup} tabs={[{ id: "instrument", label: "Instrument" }, { id: "month", label: "Month" }]} />}>
                {barData.length ? (
                  <>
                    <BarList data={barData} valueKey="net" height={Math.max(120, barData.length * 34 + 24)} format={(v) => fmt(v)} />
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-faint">
                      {breakdown.map((g, i) => (
                        <span key={g.key}>
                          {barData[i].key}: {g.count} trade{g.count === 1 ? "" : "s"} · {fmtPct(g.winRate)} win
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted">No closed trades to break down yet.</p>
                )}
              </Card>
            </div>
            <Card title="Evidence quality" subtitle="How much of this record you could actually check">
              <EvidenceBar trades={trades} className="h-2.5" />
              <ul className="mt-4 space-y-3">
                {EVIDENCE_ORDER.map((e) => (
                  <li key={e} className="flex items-center justify-between gap-3 text-sm">
                    <Badge tone={EVIDENCE[e].tone}>{EVIDENCE[e].label}</Badge>
                    <span className="tabular-nums text-muted">
                      {mix.counts[e]} <span className="text-faint">· {mix.n ? fmtPct(mix.counts[e] / mix.n) : "—"}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className={cn("mt-4 rounded-lg border px-3 py-2 text-xs leading-relaxed", mix.weakShare > 0.5 ? "border-amber/30 bg-amber/[.07] text-amber" : "border-line text-muted")}>
                {fmtPct(mix.weakShare)} of {trader.name}&apos;s logged trades rest on a screenshot or a claim alone.{mix.weakShare > 0.5 && " Treat every figure on this page as unproven."}
              </p>
            </Card>
          </div>
        </>
      )}

      {trades.length > 0 && <TradeHistory trades={trades} currency={currency} onEdit={(t) => setTradeForm({ open: true, trade: t })} onDelete={setConfirmTrade} onImage={setLightbox} />}

      <HonestyPanel compact />

      <TradeForm open={tradeForm.open} onClose={() => setTradeForm({ open: false, trade: tradeForm.trade })} trader={trader} trade={tradeForm.trade} />
      <TraderForm open={editTrader} onClose={() => setEditTrader(false)} trader={trader} />
      <CsvImport open={importOpen} onClose={() => setImportOpen(false)} trader={trader} />

      <Modal
        open={confirmTrader}
        onClose={() => setConfirmTrader(false)}
        title={`Delete ${trader.name}?`}
        footer={
          <>
            <Button variant="ghost" className="h-10" onClick={() => setConfirmTrader(false)}>
              Keep
            </Button>
            <Button
              variant="danger"
              className="h-10"
              onClick={() => {
                router.replace("/tracker");
                deleteTrader(trader.id);
              }}
            >
              <Trash2 className="h-4 w-4" /> Delete trader and {trades.length} trade{trades.length === 1 ? "" : "s"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          {trader.name} and all {trades.length} logged trade{trades.length === 1 ? "" : "s"} (including screenshots) will be removed permanently. {trades.length > 0 && "Export a CSV first if you might want them back."}
        </p>
      </Modal>

      <Modal
        open={!!confirmTrade}
        onClose={() => setConfirmTrade(null)}
        title="Delete this trade?"
        footer={
          <>
            <Button variant="ghost" className="h-10" onClick={() => setConfirmTrade(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              className="h-10"
              onClick={() => {
                if (confirmTrade) deleteTrade(confirmTrade.id);
                setConfirmTrade(null);
              }}
            >
              <Trash2 className="h-4 w-4" /> Delete trade
            </Button>
          </>
        }
      >
        {confirmTrade && (
          <p className="text-sm leading-relaxed text-muted">
            {confirmTrade.direction === "long" ? "Long" : "Short"} {confirmTrade.instrument} on {fmtDate(confirmTrade.date, true)} ({confirmTrade.result === "open" ? "open" : fmtUnit(confirmTrade.pnl, confirmTrade.pnlUnit, currency)}) will be removed permanently.
          </p>
        )}
      </Modal>

      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title="Screenshot" wide>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {lightbox && <img src={lightbox} alt="Trade screenshot at full size" className="w-full rounded-lg" />}
      </Modal>

      <p className="pb-2 text-center text-[11px] text-faint">These are other people&apos;s trades as you logged them. Past results, especially self-reported ones, don&apos;t predict future results. Not financial advice.</p>
    </div>
  );
}

function Pair({ a, b }: { a: string; b: string }) {
  return (
    <span className="flex flex-col text-base leading-tight sm:text-lg xl:flex-row xl:items-baseline xl:gap-1.5 2xl:text-xl">
      <span className="truncate text-bull">{a}</span>
      <span className="hidden text-faint xl:inline">/</span>
      <span className="truncate text-bear">{b}</span>
    </span>
  );
}

function Kpi({ label, value, sub, tone, tip, warn, pair }: { label: string; value: React.ReactNode; sub?: string; tone?: "emerald" | "electric" | "violet" | "amber" | "bear"; tip?: string; warn?: boolean; pair?: boolean }) {
  return (
    <div className="card min-w-0 p-4">
      <Stat label={label} value={pair ? value : <span className="block truncate text-xl sm:text-2xl">{value}</span>} sub={sub} tone={tone} tip={tip} />
      {warn && <div className="mt-1.5"><Badge tone="amber">small sample</Badge></div>}
    </div>
  );
}
