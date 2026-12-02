"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarCheck2, CheckCircle2 } from "lucide-react";
import type { JournalTrade } from "@/store/types";
import { CONCEPT_MAP } from "@/lib/content";
import { Badge, Card, cn, fmtPct, Progress } from "@/components/ui";
import { fmtR, REMEDY, RISKY_EMOTIONS } from "./shared";

/** Weekly review for one book: last 7 days, recurring problems ranked, concrete exercises. */
export function WeeklyReview({ trades, bookLabel }: { trades: JournalTrade[]; bookLabel: string }) {
  const since = Date.now() - 7 * 86400000;
  const week = trades.filter((t) => new Date(t.date).getTime() >= since);
  const closed = week.filter((t) => t.result !== "open");
  const rs = closed.map((t) => t.rMultiple).filter((r): r is number => typeof r === "number");
  const netR = rs.reduce((a, b) => a + b, 0);
  const adherence = week.length ? week.filter((t) => t.followedPlan).length / week.length : null;

  const counts = new Map<string, number>();
  const bump = (k: string) => counts.set(k, (counts.get(k) ?? 0) + 1);
  for (const t of week) {
    t.mistakes.forEach(bump);
    if (RISKY_EMOTIONS.has(t.emotion)) bump(`emotion: ${t.emotion}`);
    if (!t.followedPlan) bump("outside plan");
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = ranked[0]?.[1] ?? 1;
  const seenConcepts = new Set<string>();
  const exercises = ranked
    .filter(([k]) => REMEDY[k] && !seenConcepts.has(REMEDY[k].conceptId) && !!seenConcepts.add(REMEDY[k].conceptId))
    .slice(0, 3)
    .map(([k, n]) => ({ key: k, n, ...REMEDY[k], concept: CONCEPT_MAP.get(REMEDY[k].conceptId) }));

  return (
    <Card title="Weekly review" subtitle={`${bookLabel} · last 7 days`} glow="violet" action={<CalendarCheck2 className="h-4 w-4 text-violet" />}>
      {week.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted">No trades in this book during the last 7 days. A week without trades is fine if no valid setups appeared; the review fills in automatically as you journal.</p>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="Trades" value={String(week.length)} sub={`${closed.length} closed`} />
            <Mini label="Net R" value={rs.length ? fmtR(netR, 1) : "—"} tone={rs.length ? (netR >= 0 ? "text-bull" : "text-bear") : undefined} sub={`${rs.length} with R`} />
            <Mini label="Plan" value={fmtPct(adherence)} tone={adherence !== null && adherence < 0.8 ? "text-amber" : "text-emerald"} sub="adherence" />
          </div>

          <div>
            <div className="label mb-2">Recurring problems</div>
            {ranked.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <CheckCircle2 className="h-4 w-4 text-emerald" /> No mistakes or risky emotional states logged this week.
              </p>
            ) : (
              <ul className="space-y-2">
                {ranked.slice(0, 5).map(([k, n]) => (
                  <li key={k}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-ink">{k === "outside plan" ? "Traded outside the plan" : k.startsWith("emotion: ") ? `Felt ${k.slice(9)}` : k[0].toUpperCase() + k.slice(1)}</span>
                      <span className="tabular-nums text-muted">×{n}</span>
                    </div>
                    <Progress value={(n / top) * 100} tone={n >= 3 ? "bear" : "amber"} height={4} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {exercises.length > 0 && (
            <div>
              <div className="label mb-2">Recommended exercises</div>
              <ul className="space-y-2">
                {exercises.map((e) => (
                  <li key={e.key} className="rounded-xl border border-line bg-panel-2/60 p-3">
                    <p className="text-xs leading-relaxed text-muted">{e.why}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {e.concept && (
                        <Link prefetch={false} href={`/academy/${e.concept.id}`} className="inline-flex items-center gap-1 rounded-md border border-violet/30 bg-violet/10 px-2 py-1 text-[11px] font-medium text-violet hover:bg-violet/20">
                          Lesson: {e.concept.title} <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )}
                      <Link prefetch={false} href={e.practice.href} className="inline-flex items-center gap-1 rounded-md border border-electric/30 bg-electric/10 px-2 py-1 text-[11px] font-medium text-electric hover:bg-electric/20">
                        {e.practice.label} <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {adherence !== null && adherence < 1 && (
            <p className="text-xs text-muted">
              <Badge tone="amber">Focus</Badge> <span className={cn("ml-1")}>{week.length - week.filter((t) => t.followedPlan).length} trade(s) broke the plan this week. Results from those trades say nothing about your strategy.</span>
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

function Mini({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel-2/60 px-2 py-2.5">
      <div className="label">{label}</div>
      <div className={cn("mt-0.5 font-display text-lg font-semibold tabular-nums", tone)}>{value}</div>
      <div className="text-[11px] text-faint">{sub}</div>
    </div>
  );
}
