"use client";

import { useMemo, useState } from "react";
import { BookOpenCheck, Camera, FileWarning, Filter, NotebookPen, Pencil, Plus, Scale, Trash2, X } from "lucide-react";
import { useStore } from "@/store";
import type { JournalTrade } from "@/store/types";
import { Badge, Button, Card, cn, Empty, fmtMoney, fmtPct, Modal, Notice, PageHeader, Select, Stat, Tabs } from "@/components/ui";
import { EquityCurve } from "@/components/charts/Charts";
import { computeStats, equityCurve, evidenceVerdict, groupStats, winRateInterval, WEEKDAYS, type TradeLike } from "@/lib/engine/stats";
import { TradeForm } from "@/components/journal/TradeForm";
import { WeeklyReview } from "@/components/journal/WeeklyReview";
import { fmtNum, fmtR, RESULT_TONE, RISKY_EMOTIONS, SESSIONS, strategyLabel } from "@/components/journal/shared";

type Book = "paper" | "real";
type Group = "strategy" | "session" | "instrument" | "weekday";

const toLike = (t: JournalTrade): TradeLike & { id: string } => ({ id: t.id, date: t.date, pnl: t.pnl, r: t.rMultiple, strategy: strategyLabel(t.strategy), session: t.session, instrument: t.instrument, followedPlan: t.followedPlan });

export default function JournalPage() {
  const journal = useStore((s) => s.journal);
  const deleteTrade = useStore((s) => s.deleteTrade);
  const plan = useStore((s) => s.plan);
  const currency = useStore((s) => s.profile.currency);
  const money = (x: number) => fmtMoney(x, currency);

  const [book, setBook] = useState<Book>("paper");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JournalTrade | null>(null);
  const [viewing, setViewing] = useState<JournalTrade | null>(null);
  const [confirm, setConfirm] = useState<JournalTrade | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [group, setGroup] = useState<Group>("strategy");
  const [fStrategy, setFStrategy] = useState("");
  const [fSession, setFSession] = useState("");
  const [fInstrument, setFInstrument] = useState("");
  const [fResult, setFResult] = useState("");

  const simulated = book === "paper";
  const bookLabel = simulated ? "Simulated / paper" : "Real (manually logged)";
  const trades = useMemo(() => journal.filter((t) => t.simulated === simulated).sort((a, b) => b.date.localeCompare(a.date)), [journal, simulated]);
  const closed = useMemo(() => trades.filter((t) => t.result !== "open"), [trades]);

  const stats = useMemo(() => computeStats(closed.map(toLike), plan.accountSize), [closed, plan.accountSize]);
  const curve = useMemo(() => equityCurve(closed.map(toLike), plan.accountSize), [closed, plan.accountSize]);
  const rs = useMemo(() => closed.map((t) => t.rMultiple).filter((r): r is number => typeof r === "number"), [closed]);
  const interval = winRateInterval(stats.wins, stats.count);
  const verdict = evidenceVerdict(stats.count, stats.expectancyR, rs);

  const groups = useMemo(() => {
    const list = closed.map(toLike);
    const key = (t: TradeLike) => (group === "strategy" ? t.strategy : group === "session" ? t.session : group === "instrument" ? t.instrument : WEEKDAYS[new Date(t.date).getDay()]);
    const g = groupStats(list, key);
    if (group === "weekday") g.sort((a, b) => ((WEEKDAYS.indexOf(a.key) + 6) % 7) - ((WEEKDAYS.indexOf(b.key) + 6) % 7));
    return g;
  }, [closed, group]);

  const options = useMemo(
    () => ({
      strategies: [...new Set(trades.map((t) => t.strategy))].map((s) => ({ value: s, label: strategyLabel(s) })),
      instruments: [...new Set(trades.map((t) => t.instrument))].sort(),
    }),
    [trades],
  );
  const filtered = trades.filter((t) => (!fStrategy || t.strategy === fStrategy) && (!fSession || t.session === fSession) && (!fInstrument || t.instrument === fInstrument) && (!fResult || t.result === fResult));
  const filtersOn = !!(fStrategy || fSession || fInstrument || fResult);
  const otherCount = journal.length - trades.length;

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (t: JournalTrade) => {
    setViewing(null);
    setEditing(t);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Track"
        title="Trading Journal"
        subtitle="Log every trade honestly: the reasoning, the emotions and the mistakes. Paper and real trades are kept in separate books and are never mixed in the statistics."
        actions={
          <Button variant="primary" onClick={openNew}>
            <Plus className="h-4 w-4" /> Log trade
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={book}
          onChange={(v) => {
            setBook(v);
            setFStrategy("");
            setFSession("");
            setFInstrument("");
            setFResult("");
          }}
          tabs={[
            { id: "paper", label: `Simulated / paper · ${journal.filter((t) => t.simulated).length}` },
            { id: "real", label: `Real · ${journal.filter((t) => !t.simulated).length}` },
          ]}
        />
        <p className="text-xs text-faint">
          Showing the <span className="text-muted">{bookLabel.toLowerCase()}</span> book only{otherCount ? ` · ${otherCount} trade(s) in the other book are excluded` : ""}.
        </p>
      </div>

      {trades.length === 0 ? (
        <Card>
          <Empty
            icon={<NotebookPen className="h-8 w-8" />}
            title={simulated ? "No simulated trades yet" : "No real trades logged yet"}
            body={
              simulated
                ? "Paper trades from your practice sessions, replays or a demo account go here. Statistics appear once you have closed trades; nothing is pre-filled."
                : "Log trades from your live account by hand. They are tracked separately from paper trades so that practice never inflates or hides your real results."
            }
            action={
              <Button variant="primary" onClick={openNew}>
                <Plus className="h-4 w-4" /> Log your first trade
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Sample-size honesty */}
          <Notice tone={verdict.level === "promising" ? "emerald" : verdict.level === "negative" ? "bear" : verdict.level === "insufficient" ? "amber" : "electric"} title={stats.count === 0 ? "No closed trades yet" : `Sample size: ${stats.count} closed trade${stats.count === 1 ? "" : "s"}`} icon={<Scale className="h-4 w-4" />}>
            {stats.count === 0 ? "Open trades are listed below but are not counted in any statistic until they are closed." : verdict.text}
            {stats.count > 0 && (
              <span className="mt-1 block text-faint">
                Win rate {fmtPct(interval.p)}; a 95% range for the true win rate is {fmtPct(interval.low)} to {fmtPct(interval.high)}.
              </span>
            )}
          </Notice>

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Net P&L" value={money(stats.totalPnl)} tone={stats.totalPnl > 0 ? "emerald" : stats.totalPnl < 0 ? "bear" : undefined} sub={`${stats.wins}W · ${stats.losses}L · ${stats.breakeven}BE`} />
            <Kpi label="Win rate" value={fmtPct(stats.count ? stats.winRate : null)} sub={stats.count ? `95%: ${fmtPct(interval.low)}–${fmtPct(interval.high)}` : "No closed trades"} tip="The range shows how uncertain the win rate is at this sample size (Wilson interval)." />
            <Kpi label="Profit factor" value={stats.profitFactor === null ? (stats.wins ? "∞" : "—") : stats.profitFactor.toFixed(2)} sub="Gross win ÷ gross loss" />
            <Kpi label="Expectancy" value={stats.count ? money(stats.expectancy) : "—"} sub={`${fmtR(stats.expectancyR)} per trade`} tone={stats.expectancy > 0 ? "emerald" : stats.expectancy < 0 ? "bear" : undefined} />
            <Kpi label="Average win" value={stats.wins ? money(stats.avgWin) : "—"} sub={stats.wins ? `Largest ${money(stats.largestWin)}` : "No wins yet"} />
            <Kpi label="Average loss" value={stats.losses ? money(-stats.avgLoss) : "—"} sub={stats.losses ? `Largest ${money(stats.largestLoss)}` : "No losses yet"} />
            <Kpi label="Max drawdown" value={stats.count ? money(-stats.maxDrawdown) : "—"} sub={stats.maxDrawdownPct !== null && stats.count ? `${fmtPct(stats.maxDrawdownPct, 1)} of peak · streak ${stats.longestLosingStreak}L` : "Peak to trough"} tone={stats.maxDrawdown > 0 ? "bear" : undefined} />
            <Kpi label="Rule adherence" value={fmtPct(stats.ruleAdherence)} sub="Closed trades on plan" tone={stats.ruleAdherence !== null && stats.ruleAdherence < 0.8 ? "amber" : "violet"} />
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-3">
            <div className="min-w-0 space-y-5 xl:col-span-2">
            <Card title="Equity curve" subtitle={`Closed ${bookLabel.toLowerCase()} trades, starting from your plan account size of ${money(plan.accountSize)}`}>
              {closed.length ? <EquityCurve data={curve} baseline={plan.accountSize} currency={currency === "GBP" ? "£" : currency === "EUR" ? "€" : "$"} height={260} /> : <Empty title="No closed trades" body="The curve starts drawing once a trade has an exit and a result." />}
            </Card>
          {/* Breakdown */}
            <Card
              title="Performance breakdown"
              subtitle="Closed trades only. Small groups are unreliable: treat anything under 20 trades as anecdotal."
            >
              <Tabs className="mb-4" size="sm" value={group} onChange={setGroup} tabs={[{ id: "strategy", label: "Strategy" }, { id: "session", label: "Session" }, { id: "instrument", label: "Instrument" }, { id: "weekday", label: "Weekday" }]} />
              {groups.length === 0 ? (
                <p className="text-sm text-muted">No closed trades to break down yet.</p>
              ) : (
                <Breakdown rows={groups} money={money} />
              )}
            </Card>
            </div>
            <WeeklyReview trades={trades} bookLabel={bookLabel} />
          </div>
        </>
      )}

      {/* Trade list */}
      {trades.length > 0 && (
        <Card
          padded={false}
          title={`Trades · ${filtered.length}${filtersOn ? ` of ${trades.length}` : ""}`}
          subtitle="Select a trade to see the full entry."
          action={
            filtersOn ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFStrategy("");
                  setFSession("");
                  setFInstrument("");
                  setFResult("");
                }}
              >
                <X className="h-3.5 w-3.5" /> Clear filters
              </Button>
            ) : (
              <Filter className="h-4 w-4 text-faint" />
            )
          }
        >
          <div className="grid grid-cols-2 gap-2 px-5 pb-4 md:grid-cols-4">
            <Select ariaLabel="Filter by strategy" value={fStrategy} onChange={setFStrategy} options={[{ value: "", label: "All strategies" }, ...options.strategies]} />
            <Select ariaLabel="Filter by session" value={fSession} onChange={setFSession} options={[{ value: "", label: "All sessions" }, ...SESSIONS.map((s) => ({ value: s, label: s }))]} />
            <Select ariaLabel="Filter by instrument" value={fInstrument} onChange={setFInstrument} options={[{ value: "", label: "All instruments" }, ...options.instruments.map((s) => ({ value: s, label: s }))]} />
            <Select ariaLabel="Filter by result" value={fResult} onChange={setFResult} options={[{ value: "", label: "All results" }, { value: "win", label: "Wins" }, { value: "loss", label: "Losses" }, { value: "breakeven", label: "Breakeven" }, { value: "open", label: "Open" }]} />
          </div>
          {filtered.length === 0 ? (
            <div className="px-5 pb-5">
              <Empty title="No trades match these filters" />
            </div>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {filtered.map((t) => (
                <TradeRow key={t.id} t={t} money={money} onView={() => setViewing(t)} onEdit={() => openEdit(t)} onDelete={() => setConfirm(t)} onImage={setLightbox} />
              ))}
            </ul>
          )}
        </Card>
      )}

      <TradeForm open={formOpen} onClose={() => setFormOpen(false)} trade={editing} defaultSimulated={simulated} />

      <TradeDetail trade={viewing} onClose={() => setViewing(null)} money={money} onEdit={openEdit} onDelete={(t) => (setViewing(null), setConfirm(t))} onImage={setLightbox} />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Delete this trade?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirm) deleteTrade(confirm.id);
                setConfirm(null);
              }}
            >
              <Trash2 className="h-4 w-4" /> Delete trade
            </Button>
          </>
        }
      >
        {confirm && (
          <p className="text-sm leading-relaxed text-muted">
            {confirm.direction === "long" ? "Long" : "Short"} {confirm.instrument} on {new Date(confirm.date).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} will be removed permanently, including its screenshots. Mistakes already recorded from it stay in My Mistakes.
          </p>
        )}
      </Modal>

      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title="Screenshot" wide>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {lightbox && <img src={lightbox} alt="Trade screenshot at full size" className="w-full rounded-lg" />}
      </Modal>

      <p className="pb-2 text-center text-[11px] text-faint">Journal data is stored only in this browser. Statistics describe your past trades; they are not a forecast and not financial advice.</p>
    </div>
  );
}

function Kpi({ label, value, sub, tone, tip }: { label: string; value: React.ReactNode; sub?: string; tone?: "emerald" | "electric" | "violet" | "amber" | "bear"; tip?: string }) {
  return (
    <div className="card p-4">
      <Stat label={label} value={<span className="text-xl sm:text-2xl">{value}</span>} sub={sub} tone={tone} tip={tip} />
    </div>
  );
}

function Breakdown({ rows, money }: { rows: (ReturnType<typeof groupStats>[number])[]; money: (x: number) => string }) {
  const maxAbs = Math.max(...rows.map((r) => Math.abs(r.totalPnl)), 1);
  return (
    <div className="-mx-5 overflow-x-auto px-5 scrollbar-thin">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-faint">
            <th className="pb-2 font-semibold">Group</th>
            <th className="pb-2 text-right font-semibold">Trades</th>
            <th className="pb-2 text-right font-semibold">Win rate</th>
            <th className="pb-2 text-right font-semibold">Exp. R</th>
            <th className="pb-2 text-right font-semibold">PF</th>
            <th className="w-[34%] pb-2 pl-4 font-semibold">Net P&amp;L</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="max-w-[180px] truncate py-2 pr-2 font-medium">
                {r.key}
                {r.count < 5 && <span className="ml-1.5 text-[10px] font-normal text-faint">small sample</span>}
              </td>
              <td className="py-2 text-right tabular-nums text-muted">{r.count}</td>
              <td className="py-2 text-right tabular-nums">{fmtPct(r.winRate)}</td>
              <td className={cn("py-2 text-right tabular-nums", (r.expectancyR ?? 0) > 0 ? "text-bull" : (r.expectancyR ?? 0) < 0 ? "text-bear" : "text-muted")}>{fmtR(r.expectancyR)}</td>
              <td className="py-2 text-right tabular-nums text-muted">{r.profitFactor === null ? (r.wins ? "∞" : "—") : r.profitFactor.toFixed(2)}</td>
              <td className="py-2 pl-4">
                <div className="flex items-center gap-2">
                  <div className="relative h-2 flex-1 rounded-full bg-panel-2">
                    <div className="absolute inset-y-0 left-1/2 w-px bg-line" />
                    <div className={cn("absolute inset-y-0 rounded-full", r.totalPnl >= 0 ? "left-1/2 bg-bull" : "right-1/2 bg-bear")} style={{ width: `${(Math.abs(r.totalPnl) / maxAbs) * 50}%` }} />
                  </div>
                  <span className={cn("w-24 text-right text-xs tabular-nums", r.totalPnl >= 0 ? "text-bull" : "text-bear")}>{money(r.totalPnl)}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Thumb({ src, label, onImage }: { src?: string; label: string; onImage: (s: string) => void }) {
  if (!src) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onImage(src);
      }}
      className="group relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-line"
      aria-label={`View ${label} screenshot`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
    </button>
  );
}

function TradeRow({ t, money, onView, onEdit, onDelete, onImage }: { t: JournalTrade; money: (x: number) => string; onView: () => void; onEdit: () => void; onDelete: () => void; onImage: (s: string) => void }) {
  const d = new Date(t.date);
  return (
    <li className="group relative flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 transition hover:bg-panel-2/50 md:flex-nowrap">
      <button type="button" onClick={onView} className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-electric/50" aria-label={`View ${t.direction} ${t.instrument} trade from ${d.toLocaleDateString("en-GB")}`} />
      <div className="pointer-events-none order-1 w-[68px] shrink-0 text-xs leading-tight md:order-none">
        <div className="font-medium tabular-nums text-ink">{d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</div>
        <div className="tabular-nums text-faint">{d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
      </div>
      <div className="pointer-events-none order-2 min-w-0 flex-1 md:order-none">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold">{t.instrument}</span>
          <Badge tone={t.direction === "long" ? "emerald" : "bear"}>{t.direction}</Badge>
          <Badge tone={RESULT_TONE[t.result]} className="capitalize">
            {t.result}
          </Badge>
          {!t.followedPlan && <Badge tone="amber">off-plan</Badge>}
        </div>
        <div className="mt-0.5 truncate text-xs text-muted">
          {strategyLabel(t.strategy)} · {t.session}
          {t.emotion && <span className={RISKY_EMOTIONS.has(t.emotion) ? "text-amber" : ""}> · {t.emotion}</span>}
          {t.mistakes.length > 0 && <span className="text-bear"> · {t.mistakes.length} mistake{t.mistakes.length > 1 ? "s" : ""}</span>}
        </div>
      </div>
      <div className="order-4 h-0 basis-full md:hidden" aria-hidden />
      <div className="relative order-5 flex shrink-0 gap-1.5 pl-[84px] md:order-none md:pl-0">
        <Thumb src={t.screenshotBefore} label="before" onImage={onImage} />
        <Thumb src={t.screenshotAfter} label="after" onImage={onImage} />
      </div>
      <div className="pointer-events-none order-6 ml-auto flex shrink-0 items-center gap-4 text-right md:order-none md:ml-0">
        <div className="w-14">
          <div className="label">R:R</div>
          <div className="text-xs tabular-nums text-muted">{t.rr === null ? "—" : t.rr.toFixed(1)}</div>
        </div>
        <div className="w-16">
          <div className="label">Result</div>
          <div className={cn("text-sm font-semibold tabular-nums", (t.rMultiple ?? 0) > 0 ? "text-bull" : (t.rMultiple ?? 0) < 0 ? "text-bear" : "text-muted")}>{t.result === "open" ? "open" : fmtR(t.rMultiple, 1)}</div>
        </div>
        <div className="w-24">
          <div className="label">P&amp;L</div>
          <div className={cn("text-sm font-semibold tabular-nums", t.pnl > 0 ? "text-bull" : t.pnl < 0 ? "text-bear" : "text-muted")}>{t.result === "open" ? "—" : money(t.pnl)}</div>
        </div>
      </div>
      <div className="relative order-3 -my-1 flex shrink-0 gap-0.5 md:order-none md:my-0 md:opacity-60 md:transition md:group-hover:opacity-100">
        <Button size="icon" variant="ghost" onClick={onEdit} aria-label={`Edit ${t.instrument} trade`}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="ghost" onClick={onDelete} aria-label={`Delete ${t.instrument} trade`} className="hover:text-bear">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}

function TradeDetail({ trade: t, onClose, money, onEdit, onDelete, onImage }: { trade: JournalTrade | null; onClose: () => void; money: (x: number) => string; onEdit: (t: JournalTrade) => void; onDelete: (t: JournalTrade) => void; onImage: (s: string) => void }) {
  return (
    <Modal
      open={!!t}
      onClose={onClose}
      wide
      title={t ? `${t.direction === "long" ? "Long" : "Short"} ${t.instrument} · ${new Date(t.date).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}
      footer={
        t && (
          <>
            <Button variant="ghost" onClick={() => onDelete(t)} className="mr-auto hover:text-bear">
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
            <Button variant="secondary" onClick={() => onEdit(t)}>
              <Pencil className="h-4 w-4" /> Edit
            </Button>
          </>
        )
      }
    >
      {t && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={t.simulated ? "electric" : "violet"}>{t.simulated ? "Simulated / paper" : "Real"}</Badge>
            <Badge tone={RESULT_TONE[t.result]} className="capitalize">
              {t.result}
            </Badge>
            <Badge>{strategyLabel(t.strategy)}</Badge>
            <Badge>{t.session}</Badge>
            <Badge tone={t.followedPlan ? "emerald" : "amber"}>{t.followedPlan ? "Followed plan" : "Broke plan"}</Badge>
            {t.source && t.source !== "manual" && <Badge>from {t.source}</Badge>}
          </div>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
            {[
              ["Entry", fmtNum(t.entry)],
              ["Stop", fmtNum(t.stop)],
              ["Target", t.target ? fmtNum(t.target) : "—"],
              ["Exit", t.exit === null ? "—" : fmtNum(t.exit)],
              ["Risk", `${t.riskPct}%`],
              ["Planned R:R", t.rr === null ? "—" : `1 : ${t.rr.toFixed(2)}`],
              ["R-multiple", fmtR(t.rMultiple)],
              ["P&L", t.result === "open" ? "—" : money(t.pnl)],
            ].map(([k, v]) => (
              <div key={k} className="bg-panel px-3 py-2.5">
                <div className="label">{k}</div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums">{v}</div>
              </div>
            ))}
          </div>
          {(t.screenshotBefore || t.screenshotAfter) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Before", t.screenshotBefore],
                ["After", t.screenshotAfter],
              ].map(([k, src]) =>
                src ? (
                  <button key={k} type="button" onClick={() => onImage(src)} className="overflow-hidden rounded-xl border border-line text-left" aria-label={`Enlarge ${k} screenshot`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`${k} screenshot`} className="h-44 w-full object-cover" />
                    <div className="flex items-center gap-1.5 bg-panel-2 px-3 py-1.5 text-xs text-muted">
                      <Camera className="h-3 w-3" /> {k}
                    </div>
                  </button>
                ) : null,
              )}
            </div>
          )}
          <DetailText icon={<BookOpenCheck className="h-3.5 w-3.5 text-emerald" />} label="Reason for entry" text={t.reason} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="label mb-1.5">Emotional state</div>
              {t.emotion ? <Badge tone={RISKY_EMOTIONS.has(t.emotion) ? "amber" : "emerald"}>{t.emotion}</Badge> : <span className="text-sm text-faint">Not recorded</span>}
            </div>
            <div>
              <div className="label mb-1.5">Mistakes</div>
              {t.mistakes.length ? (
                <div className="flex flex-wrap gap-1">
                  {t.mistakes.map((m) => (
                    <Badge key={m} tone="bear">
                      {m}
                    </Badge>
                  ))}
                </div>
              ) : (
                <span className="text-sm text-faint">None logged</span>
              )}
            </div>
          </div>
          <DetailText icon={<FileWarning className="h-3.5 w-3.5 text-violet" />} label="Lessons learned" text={t.lessons} />
        </div>
      )}
    </Modal>
  );
}

function DetailText({ icon, label, text }: { icon: React.ReactNode; label: string; text: string }) {
  return (
    <div>
      <div className="label mb-1.5 flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <p className={cn("whitespace-pre-wrap text-sm leading-relaxed", text ? "text-ink" : "text-faint")}>{text || "Nothing recorded."}</p>
    </div>
  );
}
