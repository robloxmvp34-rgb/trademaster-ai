"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Filter, Pencil, Search, Trash2, X } from "lucide-react";
import type { Currency, TrackedTrade } from "@/store/types";
import { Badge, Button, Card, cn, Empty, Select } from "@/components/ui";
import { EVIDENCE, fmtDate, fmtUnit, pnlTone, RESULT_LABEL, RESULT_TONE, safeUrl } from "./shared";

export function TradeHistory({ trades, currency, onEdit, onDelete, onImage }: { trades: TrackedTrade[]; currency: Currency; onEdit: (t: TrackedTrade) => void; onDelete: (t: TrackedTrade) => void; onImage: (src: string) => void }) {
  const [fInstrument, setFInstrument] = useState("");
  const [fResult, setFResult] = useState("");
  const [fEvidence, setFEvidence] = useState("");
  const [q, setQ] = useState("");

  const sorted = useMemo(() => [...trades].sort((a, b) => b.date.localeCompare(a.date)), [trades]);
  const instruments = useMemo(() => [...new Set(trades.map((t) => t.instrument))].sort(), [trades]);
  const needle = q.trim().toLowerCase();
  const filtered = sorted.filter(
    (t) =>
      (!fInstrument || t.instrument === fInstrument) &&
      (!fResult || t.result === fResult) &&
      (!fEvidence || t.evidence === fEvidence) &&
      (!needle || [t.instrument, t.notes, t.source, t.size, t.direction].some((x) => x.toLowerCase().includes(needle))),
  );
  const filtersOn = !!(fInstrument || fResult || fEvidence || needle);
  const clear = () => {
    setFInstrument("");
    setFResult("");
    setFEvidence("");
    setQ("");
  };

  return (
    <Card
      padded={false}
      title={`Trade history · ${filtered.length}${filtersOn ? ` of ${trades.length}` : ""}`}
      subtitle="Newest first. Open trades are listed but never counted in statistics."
      action={
        filtersOn ? (
          <Button size="sm" variant="ghost" onClick={clear} className="h-9">
            <X className="h-3.5 w-3.5" /> Clear filters
          </Button>
        ) : (
          <Filter className="h-4 w-4 text-faint" />
        )
      }
    >
      <div className="grid grid-cols-2 gap-2 px-5 pb-4 md:grid-cols-4">
        <label className="relative col-span-2 md:col-span-1">
          <span className="sr-only">Search trades</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input className="input h-11 pl-9 md:h-10" placeholder="Search notes, source…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Select ariaLabel="Filter by instrument" className="h-11 md:h-10" value={fInstrument} onChange={setFInstrument} options={[{ value: "", label: "All instruments" }, ...instruments.map((s) => ({ value: s, label: s }))]} />
        <Select ariaLabel="Filter by result" className="h-11 md:h-10" value={fResult} onChange={setFResult} options={[{ value: "", label: "All results" }, { value: "win", label: "Wins" }, { value: "loss", label: "Losses" }, { value: "breakeven", label: "Breakeven" }, { value: "open", label: "Open" }]} />
        <Select ariaLabel="Filter by evidence" className="col-span-2 h-11 md:col-span-1 md:h-10" value={fEvidence} onChange={setFEvidence} options={[{ value: "", label: "All evidence" }, { value: "verified", label: "Verified" }, { value: "screenshot", label: "Screenshot" }, { value: "claimed", label: "Claimed only" }]} />
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 pb-5">
          <Empty title={trades.length ? "No trades match these filters" : "No trades logged yet"} body={trades.length ? undefined : "Use Quick add above or the Add trade button. Log the losses you see as well as the wins."} />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-line bg-panel-2/40 text-left text-[11px] uppercase tracking-wider text-faint">
                  <th className="py-2 pl-5 font-semibold">Date</th>
                  <th className="py-2 font-semibold">Trade</th>
                  <th className="py-2 font-semibold">Entry → exit</th>
                  <th className="py-2 font-semibold">Size</th>
                  <th className="py-2 text-right font-semibold">P&amp;L</th>
                  <th className="py-2 pl-5 font-semibold">Evidence</th>
                  <th className="py-2 font-semibold">
                    <span className="sr-only">Screenshot</span>
                  </th>
                  <th className="py-2 pr-5 text-right font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filtered.map((t) => {
                  const href = safeUrl(t.source);
                  return (
                    <tr key={t.id} className="group align-middle transition hover:bg-panel-2/40">
                      <td className="whitespace-nowrap py-2.5 pl-5 text-xs tabular-nums">
                        <div className="font-medium text-ink">{fmtDate(t.date)}</div>
                        <div className="text-faint">{new Date(t.date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
                      </td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold">{t.instrument}</span>
                          <Badge tone={t.direction === "long" ? "emerald" : "bear"}>{t.direction}</Badge>
                          <Badge tone={RESULT_TONE[t.result]}>{RESULT_LABEL[t.result]}</Badge>
                        </div>
                        {t.notes && <div className="mt-0.5 max-w-[280px] truncate text-xs text-muted">{t.notes}</div>}
                      </td>
                      <td className="whitespace-nowrap py-2.5 text-xs tabular-nums text-muted">{t.entry === null && t.exit === null ? "—" : `${t.entry ?? "?"} → ${t.exit ?? "open"}`}</td>
                      <td className="max-w-[110px] truncate py-2.5 text-xs text-muted">{t.size || "—"}</td>
                      <td className={cn("whitespace-nowrap py-2.5 text-right font-semibold tabular-nums", pnlTone(t.result === "open" ? 0 : t.pnl))}>
                        {t.result === "open" ? <span className="font-normal text-electric">open</span> : fmtUnit(t.pnl, t.pnlUnit, currency)}
                      </td>
                      <td className="py-2.5 pl-5">
                        <div className="flex items-center gap-1.5">
                          <Badge tone={EVIDENCE[t.evidence].tone}>{EVIDENCE[t.evidence].short}</Badge>
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-faint hover:text-electric" aria-label={`Open source for ${t.instrument} trade`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            t.source && <span className="max-w-[120px] truncate text-[11px] text-faint" title={t.source}>{t.source}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5">{t.screenshot && <Thumb src={t.screenshot} onImage={onImage} label={t.instrument} />}</td>
                      <td className="whitespace-nowrap py-2.5 pr-5 text-right">
                        <Button size="icon" variant="ghost" onClick={() => onEdit(t)} aria-label={`Edit ${t.instrument} trade from ${fmtDate(t.date)}`}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => onDelete(t)} aria-label={`Delete ${t.instrument} trade from ${fmtDate(t.date)}`} className="hover:text-bear">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2.5 px-4 pb-4 md:hidden">
            {filtered.map((t) => {
              const href = safeUrl(t.source);
              return (
                <li key={t.id} className="rounded-xl border border-line bg-panel-2/30 p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold">{t.instrument}</span>
                        <Badge tone={t.direction === "long" ? "emerald" : "bear"}>{t.direction}</Badge>
                        <Badge tone={RESULT_TONE[t.result]}>{RESULT_LABEL[t.result]}</Badge>
                      </div>
                      <div className="mt-1 text-xs tabular-nums text-faint">{fmtDate(t.date, true)}</div>
                    </div>
                    <div className={cn("shrink-0 text-right text-base font-semibold tabular-nums", pnlTone(t.result === "open" ? 0 : t.pnl))}>{t.result === "open" ? <span className="text-sm font-medium text-electric">open</span> : fmtUnit(t.pnl, t.pnlUnit, currency)}</div>
                  </div>
                  {(t.entry !== null || t.exit !== null || t.size) && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      {(t.entry !== null || t.exit !== null) && (
                        <span className="tabular-nums">
                          {t.entry ?? "?"} → {t.exit ?? "open"}
                        </span>
                      )}
                      {t.size && <span>Size {t.size}</span>}
                    </div>
                  )}
                  {t.notes && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{t.notes}</p>}
                  <div className="mt-3 flex items-center gap-2">
                    <Badge tone={EVIDENCE[t.evidence].tone}>{EVIDENCE[t.evidence].short}</Badge>
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1 rounded-md px-1.5 text-xs text-faint hover:text-electric" aria-label={`Open source for ${t.instrument} trade`}>
                        <ExternalLink className="h-3.5 w-3.5" /> Source
                      </a>
                    )}
                    {t.screenshot && <Thumb src={t.screenshot} onImage={onImage} label={t.instrument} />}
                    <div className="ml-auto flex gap-1">
                      <Button variant="ghost" onClick={() => onEdit(t)} className="h-10 w-10 p-0" aria-label={`Edit ${t.instrument} trade from ${fmtDate(t.date)}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" onClick={() => onDelete(t)} className="h-10 w-10 p-0 hover:text-bear" aria-label={`Delete ${t.instrument} trade from ${fmtDate(t.date)}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}

function Thumb({ src, onImage, label }: { src: string; onImage: (s: string) => void; label: string }) {
  return (
    <button type="button" onClick={() => onImage(src)} className="group relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50" aria-label={`View ${label} screenshot`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
    </button>
  );
}
