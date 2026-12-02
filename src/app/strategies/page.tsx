"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Columns3, Crosshair, FlaskConical, Library, RotateCcw, Search, ShieldAlert, Star, X } from "lucide-react";
import { useStore } from "@/store";
import { STRATEGIES, STRATEGY_MAP } from "@/lib/content";
import { Badge, Button, Card, cn, Empty, Notice, PageHeader, Select, Toggle } from "@/components/ui";
import type { Strategy } from "@/types/content";
import { CompareModal } from "@/components/strategies/CompareModal";
import { ChipList, DIFFICULTY_RANK, DIFFICULTY_TONE, FAMILY_TONE, FocusButton, MARKET_BUCKETS, marketsOf, MAX_FOCUS, TF_BUCKETS, timeframesOf, TraitBars, useFocus } from "@/components/strategies/shared";

type Sort = "name" | "difficulty" | "complexity" | "screenTime";
const FAMILIES = Array.from(new Set(STRATEGIES.map((s) => s.family)));
const MAX_COMPARE = 3;

export default function StrategiesPage() {
  const favourites = useStore((s) => s.favouriteStrategies);
  const toggleFavourite = useStore((s) => s.toggleFavourite);
  const { focus, isFocus, toggle: toggleFocus, modal: focusModal } = useFocus();

  const [q, setQ] = useState("");
  const [family, setFamily] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [market, setMarket] = useState("all");
  const [tf, setTf] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("name");
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareLimitHit, setCompareLimitHit] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = STRATEGIES.filter((s) => {
      if (needle && ![s.name, ...s.overview, ...s.markets].join(" ").toLowerCase().includes(needle)) return false;
      if (family !== "all" && s.family !== family) return false;
      if (difficulty !== "all" && s.difficulty !== difficulty) return false;
      if (market !== "all" && !marketsOf(s).includes(market)) return false;
      if (tf !== "all" && !timeframesOf(s).includes(tf)) return false;
      if (favOnly && !favourites.includes(s.id)) return false;
      return true;
    });
    const by: Record<Sort, (a: Strategy, b: Strategy) => number> = {
      name: (a, b) => a.name.localeCompare(b.name, "en-GB"),
      difficulty: (a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] || a.name.localeCompare(b.name, "en-GB"),
      complexity: (a, b) => a.traits.complexity - b.traits.complexity || a.name.localeCompare(b.name, "en-GB"),
      screenTime: (a, b) => a.traits.screenTime - b.traits.screenTime || a.name.localeCompare(b.name, "en-GB"),
    };
    return [...list].sort(by[sort]);
  }, [q, family, difficulty, market, tf, favOnly, favourites, sort]);

  const activeFilters = [q, family !== "all", difficulty !== "all", market !== "all", tf !== "all", favOnly].filter(Boolean).length;
  const reset = () => {
    setQ("");
    setFamily("all");
    setDifficulty("all");
    setMarket("all");
    setTf("all");
    setFavOnly(false);
  };

  const toggleCompare = (id: string) => {
    setCompareLimitHit(false);
    setCompare((c) => {
      if (c.includes(id)) return c.filter((x) => x !== id);
      if (c.length >= MAX_COMPARE) {
        setCompareLimitHit(true);
        return c;
      }
      return [...c, id];
    });
  };

  const focusList = focus.map((id) => STRATEGY_MAP.get(id)).filter((s): s is Strategy => !!s);

  return (
    <div className={cn("space-y-5", compare.length > 0 && "pb-24")}>
      <PageHeader
        eyebrow="Strategy library"
        title="Strategies"
        subtitle={`${STRATEGIES.length} commonly taught approaches, described honestly: the rules, the risks and when not to use them. Pick one or two, then build your own evidence.`}
        actions={
          <Button variant="outline" onClick={() => setCompareOpen(true)} disabled={compare.length < 2}>
            <Columns3 className="h-4 w-4" /> Compare {compare.length > 0 && <span className="tabular-nums text-muted">{compare.length}/{MAX_COMPARE}</span>}
          </Button>
        }
      />

      {/* FOCUS */}
      <section className="card relative overflow-hidden p-5 sm:p-6" aria-labelledby="focus-h">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald/15 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center">
          <div>
            <div className="label flex items-center gap-1.5 text-emerald">
              <Crosshair className="h-3.5 w-3.5" /> Your focus
            </div>
            <h2 id="focus-h" className="mt-2 font-display text-xl font-semibold tracking-tight">
              {focusList.length === 0 ? "Choose one or two strategies to study deeply" : focusList.length === 1 ? "One strategy, studied properly" : "Two strategies, no more"}
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">Evidence comes from repetition on the same rules. Every switch resets your sample to zero, so the library caps your focus at {MAX_FOCUS}.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: MAX_FOCUS }, (_, i) => {
              const s = focusList[i];
              if (!s)
                return (
                  <div key={i} className="flex min-h-[72px] flex-col items-center justify-center rounded-xl border border-dashed sm:min-h-[120px] border-line p-4 text-center">
                    <span className="text-xs font-medium text-muted">Focus slot {i + 1} empty</span>
                    <span className="mt-1 text-[11px] text-faint">Use &ldquo;Set as focus&rdquo; on any card below</span>
                  </div>
                );
              return (
                <div key={s.id} className="flex min-h-[120px] flex-col rounded-xl border border-emerald/30 bg-emerald/[.05] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={FAMILY_TONE[s.family]}>{s.family}</Badge>
                        <Badge tone={DIFFICULTY_TONE[s.difficulty]}>{s.difficulty}</Badge>
                      </div>
                      <Link prefetch={false} href={`/strategies/${s.id}`} className="mt-2 block font-display font-semibold leading-tight hover:text-emerald">
                        {s.name}
                      </Link>
                    </div>
                    <button onClick={() => toggleFocus(s.id)} className="rounded p-1 text-faint hover:bg-panel-2 hover:text-ink" aria-label={`Remove ${s.name} from focus`}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                    <Button size="sm" variant="secondary" href={`/strategies/${s.id}`}>
                      Rules <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" href={`/backtesting?strategy=${s.id}`}>
                      <FlaskConical className="h-3.5 w-3.5" /> Backtest
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Notice tone="amber" icon={<ShieldAlert className="h-4 w-4" />} title="No win rates, on purpose">
        You will not find win rates, returns or profitability figures here, because none of these strategies has independently verified statistics. Figures quoted online are usually cherry-picked or unauditable. Build your own evidence in{" "}
        <Link prefetch={false} href="/backtesting" className="font-medium text-amber underline-offset-2 hover:underline">
          Backtesting
        </Link>{" "}
        before risking real money.
      </Notice>

      {/* TOOLBAR */}
      <Card padded={false} className="p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-[minmax(220px,1.6fr)_repeat(5,minmax(0,1fr))]">
          <label className="relative col-span-2 lg:col-span-1">
            <span className="sr-only">Search strategies</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, overview, markets…" className="input pl-9" type="search" />
          </label>
          <Select ariaLabel="Family" value={family} onChange={setFamily} options={[{ value: "all", label: "All families" }, ...FAMILIES.map((f) => ({ value: f, label: f }))]} />
          <Select ariaLabel="Difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: "all", label: "All levels" }, ...["Beginner", "Intermediate", "Advanced"].map((f) => ({ value: f, label: f }))]} />
          <Select ariaLabel="Market" value={market} onChange={setMarket} options={[{ value: "all", label: "All markets" }, ...MARKET_BUCKETS.map((b) => ({ value: b.id, label: b.label }))]} />
          <Select ariaLabel="Timeframe" value={tf} onChange={setTf} options={[{ value: "all", label: "All timeframes" }, ...TF_BUCKETS.map((b) => ({ value: b.id, label: b.label }))]} />
          <Select
            ariaLabel="Sort by"
            className="col-span-2 lg:col-span-1"
            value={sort}
            onChange={(v) => setSort(v as Sort)}
            options={[
              { value: "name", label: "Sort: Name" },
              { value: "difficulty", label: "Sort: Difficulty" },
              { value: "complexity", label: "Sort: Complexity" },
              { value: "screenTime", label: "Sort: Screen time" },
            ]}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-4">
            <Toggle checked={favOnly} onChange={setFavOnly} label={<span className="flex items-center gap-1.5">Favourites only {favourites.length > 0 && <span className="text-faint">({favourites.length})</span>}</span>} />
            <span className="text-xs text-muted" aria-live="polite">
              Showing <span className="font-medium tabular-nums text-ink">{filtered.length}</span> of {STRATEGIES.length}
            </span>
          </div>
          {activeFilters > 0 && (
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw className="h-3.5 w-3.5" /> Clear filters
            </Button>
          )}
        </div>
      </Card>

      {/* GRID */}
      {filtered.length === 0 ? (
        <Empty
          icon={<Library className="h-7 w-7" />}
          title={favOnly && favourites.length === 0 ? "No favourites yet" : "No strategies match these filters"}
          body={favOnly && favourites.length === 0 ? "Star a strategy to keep it here for quick access." : "Try a broader search or clear a filter."}
          action={
            <Button size="sm" variant="primary" onClick={reset}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <StrategyCard
              key={s.id}
              s={s}
              fav={favourites.includes(s.id)}
              onFav={() => toggleFavourite(s.id)}
              inFocus={isFocus(s.id)}
              onFocus={() => toggleFocus(s.id)}
              comparing={compare.includes(s.id)}
              compareDisabled={!compare.includes(s.id) && compare.length >= MAX_COMPARE}
              onCompare={() => toggleCompare(s.id)}
            />
          ))}
        </div>
      )}

      <p className="pb-2 text-center text-[11px] text-faint">Educational descriptions only. Nothing here is financial advice or a trading signal. Trading involves significant risk of loss.</p>

      {/* COMPARE TRAY */}
      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 px-4 py-3 backdrop-blur-md lg:left-auto lg:right-6 lg:bottom-6 lg:max-w-2xl lg:rounded-2xl lg:border lg:shadow-card">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label mr-1 hidden sm:inline">Compare</span>
            <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {compare.map((id) => (
                <span key={id} className="chip max-w-[11rem] text-ink">
                  <span className="truncate">{STRATEGY_MAP.get(id)?.name}</span>
                  <button onClick={() => toggleCompare(id)} aria-label={`Remove ${STRATEGY_MAP.get(id)?.name} from comparison`} className="text-faint hover:text-ink">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <Button size="sm" variant="ghost" onClick={() => setCompare([])}>
              Clear
            </Button>
            <Button size="sm" variant="primary" onClick={() => setCompareOpen(true)} disabled={compare.length < 2}>
              <Columns3 className="h-3.5 w-3.5" /> {compare.length < 2 ? "Pick one more" : `Compare ${compare.length}`}
            </Button>
          </div>
          {compareLimitHit && <p className="mt-1.5 text-[11px] text-amber">You can compare up to {MAX_COMPARE} strategies at once. Remove one to add another.</p>}
        </div>
      )}

      <CompareModal ids={compare} open={compareOpen} onClose={() => setCompareOpen(false)} onRemove={(id) => setCompare((c) => c.filter((x) => x !== id))} />
      {focusModal}
    </div>
  );
}

function StrategyCard({ s, fav, onFav, inFocus, onFocus, comparing, compareDisabled, onCompare }: { s: Strategy; fav: boolean; onFav: () => void; inFocus: boolean; onFocus: () => void; comparing: boolean; compareDisabled: boolean; onCompare: () => void }) {
  return (
    <article className={cn("card card-hover group flex flex-col p-5", inFocus && "border-emerald/40 shadow-glow", comparing && !inFocus && "border-electric/50")}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={FAMILY_TONE[s.family]}>{s.family}</Badge>
          <Badge tone={DIFFICULTY_TONE[s.difficulty]}>{s.difficulty}</Badge>
          {inFocus && (
            <Badge tone="emerald">
              <Crosshair className="h-3 w-3" /> Focus
            </Badge>
          )}
        </div>
        <button onClick={onFav} aria-pressed={fav} aria-label={fav ? `Remove ${s.name} from favourites` : `Add ${s.name} to favourites`} className={cn("-m-1 rounded-md p-1 transition hover:bg-panel-2", fav ? "text-amber" : "text-faint hover:text-muted")}>
          <Star className={cn("h-4 w-4", fav && "fill-amber")} />
        </button>
      </header>

      <Link prefetch={false} href={`/strategies/${s.id}`} className="mt-3 font-display text-[17px] font-semibold leading-snug tracking-tight hover:text-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50">
        {s.name}
      </Link>
      <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-muted">{s.overview[0]}</p>

      <div className="mb-4 mt-3.5 space-y-2">
        <ChipList items={s.markets} max={3} />
        <div className="flex flex-wrap gap-1">
          {s.timeframes.map((t) => (
            <span key={t} className="rounded border border-line px-1.5 py-0.5 font-mono text-[10.5px] text-faint">
              {t}
            </span>
          ))}
        </div>
      </div>

      <TraitBars traits={s.traits} className="mt-auto rounded-xl border border-line bg-panel-2/50 p-3" dense />

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className={cn("flex cursor-pointer select-none items-center gap-2 text-xs text-muted", compareDisabled && "cursor-not-allowed opacity-50")}>
          <input type="checkbox" checked={comparing} disabled={compareDisabled} onChange={onCompare} className="h-3.5 w-3.5 rounded border-line accent-[rgb(var(--electric))]" />
          Compare
        </label>
        <div className="flex gap-1.5">
          <FocusButton active={inFocus} onClick={onFocus} />
          <Button size="sm" variant="secondary" href={`/strategies/${s.id}`} aria-label={`Open ${s.name}`}>
            Open <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </footer>
    </article>
  );
}
