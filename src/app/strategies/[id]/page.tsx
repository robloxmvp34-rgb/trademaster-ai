"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Crosshair,
  ExternalLink,
  FlaskConical,
  Layers,
  ListOrdered,
  LogIn,
  PlaySquare,
  RotateCcw,
  Scale,
  ShieldCheck,
  Star,
  Target,
  TriangleAlert,
  Youtube,
  Compass,
  CandlestickChart,
  GraduationCap,
  FileWarning,
} from "lucide-react";
import { useStore } from "@/store";
import { CONCEPT_MAP, STRATEGY_MAP } from "@/lib/content";
import { ytSearch } from "@/lib/content/channels";
import {
  conceptStatus,
  masteryOf,
  type ConceptStatus,
} from "@/lib/engine/learning";
import { ScenarioExample } from "@/components/charts/ScenarioExample";
import {
  Badge,
  Button,
  Card,
  cn,
  Empty,
  Notice,
  PageHeader,
  Progress,
  Tabs,
} from "@/components/ui";
import type { ChartExampleRef, Strategy } from "@/types/content";
import {
  DIFFICULTY_TONE,
  FAMILY_TONE,
  FocusButton,
  TraitBars,
  useFocus,
} from "@/components/strategies/shared";

const SECTIONS = [
  { id: "overview", label: "Overview", icon: BookOpen },
  { id: "fit", label: "Markets & conditions", icon: Compass },
  { id: "rules", label: "Rules", icon: ListOrdered },
  { id: "entry", label: "Entry, stops & targets", icon: LogIn },
  { id: "risk", label: "Risk management", icon: ShieldCheck },
  { id: "mistakes", label: "Common mistakes", icon: FileWarning },
  { id: "avoid", label: "When NOT to trade", icon: AlertOctagon },
  { id: "checklist", label: "Pre-trade checklist", icon: ClipboardCheck },
  { id: "examples", label: "Chart examples", icon: CandlestickChart },
  { id: "practice", label: "Practice", icon: Crosshair },
  { id: "backtest", label: "Backtest exercise", icon: FlaskConical },
  { id: "concepts", label: "Related lessons", icon: GraduationCap },
  { id: "videos", label: "Videos", icon: PlaySquare },
] as const;
const SECTION_IDS = SECTIONS.map((x) => x.id);

const STATUS_TONE: Record<
  ConceptStatus,
  "muted" | "electric" | "amber" | "emerald" | "violet"
> = {
  new: "muted",
  studying: "electric",
  weak: "amber",
  proficient: "emerald",
  mastered: "violet",
};
const STATUS_LABEL: Record<ConceptStatus, string> = {
  new: "New",
  studying: "Studying",
  weak: "Needs work",
  proficient: "Proficient",
  mastered: "Mastered",
};

const exampleLabel = (e: ChartExampleRef) =>
  `${e.direction === "bull" ? "Bullish" : "Bearish"} · ${e.outcome === "success" ? "winning" : "losing"}`;
const SCENARIO_LABEL = (k: string) =>
  k
    .replace(/-/g, " ")
    .replace(/\b(fvg|ifvg|bos|choch|ote|ma|rsi|vwap|pdh|pdl|sr)\b/gi, (m) =>
      m.toUpperCase(),
    );

export default function StrategyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const s = id ? STRATEGY_MAP.get(id) : undefined;

  if (!s)
    return (
      <div className="mx-auto max-w-xl py-16">
        <Empty
          icon={<FileWarning className="h-8 w-8" />}
          title="Strategy not found"
          body={`There is no strategy with the id “${id ?? ""}”. It may have been renamed. Browse the library to find what you were looking for.`}
          action={
            <Button variant="primary" href="/strategies">
              <ArrowLeft className="h-4 w-4" /> Back to the strategy library
            </Button>
          }
        />
      </div>
    );
  return <StrategyDetail s={s} />;
}

function StrategyDetail({ s }: { s: Strategy }) {
  const fav = useStore((st) => st.favouriteStrategies.includes(s.id));
  const toggleFavourite = useStore((st) => st.toggleFavourite);
  const log = useStore((st) => st.log);
  const concepts = useStore((st) => st.concepts);
  const { isFocus, toggle: toggleFocus, modal: focusModal, focus } = useFocus();
  const inFocus = isFocus(s.id);
  const active = useActiveSection(SECTION_IDS);

  const firstPractice = s.practice[0];
  const practiceHref = (p: Strategy["practice"][number]) =>
    `/practice?mode=trade&scenario=${p.scenario}&direction=${p.direction}`;
  const onPractice = () => log("strategy_practice", 0);

  return (
    <div className="space-y-5">
      {/* HERO (acts as the page header) */}
      <section className="card relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(60%_80%_at_85%_10%,black,transparent)]" />
        <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet/15 blur-3xl" />
        <div className="relative">
          <Link
            href="/strategies"
            className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Strategy library
          </Link>
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <Badge tone={FAMILY_TONE[s.family]}>{s.family}</Badge>
                <Badge tone={DIFFICULTY_TONE[s.difficulty]}>
                  {s.difficulty}
                </Badge>
                {inFocus && (
                  <Badge tone="emerald">
                    <Crosshair className="h-3 w-3" /> One of your focus
                    strategies
                  </Badge>
                )}
              </div>
              <PageHeader
                eyebrow="Strategy"
                title={s.name}
                subtitle={<span className="line-clamp-3">{s.overview[0]}</span>}
              />
              <div className="-mt-2 flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  href={`/backtesting?strategy=${s.id}`}
                >
                  <FlaskConical className="h-4 w-4" /> Start backtest
                </Button>
                {firstPractice && (
                  <Link
                    href={practiceHref(firstPractice)}
                    onClick={onPractice}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-panel-2 px-4 text-sm font-medium text-ink transition hover:border-faint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50"
                  >
                    <Crosshair className="h-4 w-4" /> Practise on charts
                  </Link>
                )}
                <FocusButton
                  active={inFocus}
                  onClick={() => toggleFocus(s.id)}
                  size="md"
                />
                <Button
                  variant="ghost"
                  onClick={() => toggleFavourite(s.id)}
                  aria-pressed={fav}
                  className={cn(fav && "text-amber hover:text-amber")}
                >
                  <Star className={cn("h-4 w-4", fav && "fill-amber")} />{" "}
                  {fav ? "Favourited" : "Favourite"}
                </Button>
              </div>
              {!inFocus && focus.length >= 2 && (
                <p className="mt-2 text-[11px] text-faint">
                  You already have two focus strategies. Adding this one will
                  ask you to swap.
                </p>
              )}
            </div>
            <TraitBars
              traits={s.traits}
              className="rounded-xl border border-line bg-panel-2/70 p-4"
            />
          </div>
        </div>
      </section>

      {/* mobile section nav */}
      <nav
        aria-label="Sections"
        className="-mx-4 overflow-x-auto px-4 scrollbar-thin lg:hidden"
      >
        <div className="flex w-max gap-1.5">
          {SECTIONS.map((x) => (
            <a
              key={x.id}
              href={`#${x.id}`}
              className={cn(
                "chip whitespace-nowrap",
                x.id === "avoid" && "border-bear/30 text-bear",
                active === x.id && "border-electric/50 text-ink",
              )}
            >
              {x.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* desktop sticky nav */}
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="sticky top-20 space-y-0.5">
            {SECTIONS.map((x) => {
              const Icon = x.icon;
              const on = active === x.id;
              return (
                <li key={x.id}>
                  <a
                    href={`#${x.id}`}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition",
                      on ? "bg-panel-2 text-ink" : "text-muted hover:text-ink",
                      x.id === "avoid" && !on && "text-bear/90",
                    )}
                  >
                    {on && (
                      <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-emerald" />
                    )}
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        on
                          ? "text-emerald"
                          : x.id === "avoid"
                            ? "text-bear"
                            : "text-faint",
                      )}
                    />
                    {x.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-5">
          <Section id="overview" title="Overview" icon={BookOpen}>
            <div className="prose-tm max-w-3xl text-sm">
              {s.overview.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </Section>

          <Section
            id="fit"
            title="Suitable markets, timeframes & conditions"
            icon={Compass}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <FitBox title="Markets" items={s.markets} />
              <FitBox title="Timeframes" items={s.timeframes} mono />
              <FitBox title="Conditions" items={s.conditions} />
            </div>
          </Section>

          <Section
            id="rules"
            title="Step-by-step rules"
            icon={ListOrdered}
            subtitle="Follow them in order. If a step fails, the trade is off."
          >
            <ol className="relative space-y-0">
              {s.steps.map((step, i) => (
                <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < s.steps.length - 1 && (
                    <span
                      className="absolute left-[13px] top-7 bottom-0 w-px bg-line"
                      aria-hidden
                    />
                  )}
                  <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald/40 bg-emerald/10 font-mono text-xs font-semibold text-emerald">
                    {i + 1}
                  </span>
                  <p className="pt-1 text-sm leading-relaxed text-muted">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </Section>

          <Section
            id="entry"
            title="Entry, stop-loss & take-profit"
            icon={LogIn}
          >
            <div className="space-y-4">
              <div>
                <h3 className="label mb-2">Entry requirements</h3>
                <CheckList items={s.entry} tone="electric" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-bear/25 bg-bear/[.04] p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-bear">
                    <Scale className="h-3.5 w-3.5" /> Stop-loss considerations
                  </h3>
                  <Bullets items={s.stopLoss} />
                </div>
                <div className="rounded-xl border border-emerald/25 bg-emerald/[.04] p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-emerald">
                    <Target className="h-3.5 w-3.5" /> Take-profit
                    considerations
                  </h3>
                  <Bullets items={s.takeProfit} />
                </div>
              </div>
            </div>
          </Section>

          <Section id="risk" title="Risk management rules" icon={ShieldCheck}>
            <ul className="grid gap-2 md:grid-cols-2">
              {s.risk.map((r, i) => (
                <li
                  key={i}
                  className="flex gap-3 rounded-xl border border-line bg-panel-2/50 p-3 text-sm leading-relaxed text-muted"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                  {r}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
              Size every trade with your plan&rsquo;s risk limits.
              <Button size="sm" variant="ghost" href="/risk">
                Open risk calculators <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Section>

          <Section id="mistakes" title="Common mistakes" icon={FileWarning}>
            <ul className="space-y-2">
              {s.mistakes.map((m, i) => (
                <li
                  key={i}
                  className="flex gap-3 text-sm leading-relaxed text-muted"
                >
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                  {m}
                </li>
              ))}
            </ul>
          </Section>

          {/* WHEN NOT TO TRADE: deliberately loud */}
          <section
            id="avoid"
            className="scroll-mt-20 overflow-hidden rounded-2xl border border-bear/40 bg-[radial-gradient(120%_90%_at_0%_0%,rgb(var(--bear)/.14),transparent_60%)] shadow-card"
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-bear/25 px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bear/15 text-bear">
                <AlertOctagon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-bear">
                  When NOT to trade {s.name}
                </h2>
                <p className="text-xs text-muted">
                  If any of these apply, the correct decision is no trade.
                  Sitting out is a position.
                </p>
              </div>
            </div>
            <ul className="grid gap-px bg-bear/15 md:grid-cols-2">
              {s.avoid.map((a, i) => (
                <li
                  key={i}
                  className="flex gap-3 bg-panel px-5 py-3.5 text-sm leading-relaxed text-ink/90"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-bear/15 font-mono text-[10px] font-semibold text-bear">
                    ✕
                  </span>
                  {a}
                </li>
              ))}
              {s.avoid.length % 2 === 1 && (
                <li className="hidden bg-panel md:block" aria-hidden />
              )}
            </ul>
          </section>

          <PreTradeChecklist s={s} />

          <ExamplesSection examples={s.examples} />

          <Section
            id="practice"
            title="Practice scenarios"
            icon={Crosshair}
            subtitle="Simulated trades in the chart lab using this strategy's setups. Each launch is logged as strategy practice."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {s.practice.map((p, i) => (
                <Link
                  key={i}
                  href={practiceHref(p)}
                  onClick={onPractice}
                  className="group flex items-center gap-3 rounded-xl border border-line bg-panel-2/50 p-4 transition hover:border-electric/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50"
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      p.direction === "bull"
                        ? "bg-bull/10 text-bull"
                        : "bg-bear/10 text-bear",
                    )}
                  >
                    <CandlestickChart className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium capitalize group-hover:text-electric">
                      {SCENARIO_LABEL(p.scenario)}
                    </span>
                    <span className="block text-xs text-muted">
                      {p.direction === "bull" ? "Bullish" : "Bearish"} scenario
                      · trade mode
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-electric" />
                </Link>
              ))}
            </div>
          </Section>

          <Section
            id="backtest"
            title="Backtesting exercise"
            icon={FlaskConical}
            glow="electric"
            action={
              <Button
                size="sm"
                variant="primary"
                href={`/backtesting?strategy=${s.id}`}
              >
                Start backtest <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          >
            <ol className="grid gap-2 md:grid-cols-2">
              {s.backtestExercise.map((b, i) => (
                <li
                  key={i}
                  className="flex gap-3 rounded-xl border border-line bg-panel/60 p-3 text-sm leading-relaxed text-muted"
                >
                  <span className="font-mono text-xs font-semibold text-electric">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {b}
                </li>
              ))}
            </ol>
          </Section>

          <Section
            id="concepts"
            title="Related academy lessons"
            icon={GraduationCap}
            subtitle="Mastery comes from graded quizzes and chart exercises, not from reading."
          >
            <ul className="grid gap-2 sm:grid-cols-2">
              {s.relatedConcepts.map((cid) => {
                const c = CONCEPT_MAP.get(cid);
                if (!c) return null;
                const st = concepts[cid];
                const m = masteryOf(st);
                const status = conceptStatus(st);
                return (
                  <li key={cid}>
                    <Link
                      href={`/academy/${cid}`}
                      className="group block rounded-xl border border-line bg-panel-2/50 p-3.5 transition hover:border-violet/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium group-hover:text-violet">
                            {c.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-faint">
                            Level {c.level} · {c.module} · {c.minutes} min
                          </div>
                        </div>
                        <Badge tone={STATUS_TONE[status]}>
                          {STATUS_LABEL[status]}
                        </Badge>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <Progress
                          value={m}
                          tone="violet"
                          height={4}
                          className="flex-1"
                        />
                        <span className="shrink-0 whitespace-nowrap text-right text-[11px] tabular-nums text-muted">
                          {m}% mastery
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Section>

          <Section
            id="videos"
            title="Educational videos"
            icon={PlaySquare}
            subtitle="These open a YouTube search, not a specific video. Judge every source critically."
            action={
              <Button size="sm" variant="ghost" href="/videos">
                Video hub
              </Button>
            }
          >
            <ul className="grid gap-2 sm:grid-cols-2">
              {s.videoQueries.map((v) => (
                <li key={v}>
                  <a
                    href={ytSearch(v)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-xl border border-line bg-panel-2/50 p-3 transition hover:border-bear/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50"
                  >
                    <Youtube className="h-5 w-5 shrink-0 text-bear" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-faint">
                        Search YouTube
                      </span>
                      <span className="block truncate text-sm">{v}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-faint group-hover:text-ink" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </Section>

          <Notice tone="violet" title="Evidence note" icon={<Layers className="h-4 w-4" />}>
            {s.evidenceNote}
          </Notice>
          <p className="pb-2 text-center text-[11px] text-faint">
            Educational content only. Not financial advice or a trading signal.
            Trading involves significant risk of loss.
          </p>
        </div>
      </div>
      {focusModal}
    </div>
  );
}

/* ---------------- pieces ---------------- */

function Section({
  id,
  title,
  icon: Icon,
  subtitle,
  action,
  children,
  glow,
}: {
  id: string;
  title: string;
  icon: typeof BookOpen;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  glow?: "electric" | "violet" | "emerald";
}) {
  return (
    <div id={id} className="scroll-mt-20">
      <Card
        glow={glow}
        title={
          <span className="flex items-center gap-2 text-[15px]">
            <Icon className="h-4 w-4 text-emerald" />
            {title}
          </span>
        }
        subtitle={subtitle}
        action={action}
      >
        {children}
      </Card>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
          <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-faint" />
          {x}
        </li>
      ))}
    </ul>
  );
}

function CheckList({
  items,
  tone,
}: {
  items: string[];
  tone: "electric" | "emerald";
}) {
  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {items.map((x, i) => (
        <li
          key={i}
          className="flex gap-2.5 rounded-lg border border-line bg-panel-2/40 px-3 py-2.5 text-sm leading-relaxed text-muted"
        >
          <CheckCircle2
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0",
              tone === "electric" ? "text-electric" : "text-emerald",
            )}
          />
          {x}
        </li>
      ))}
    </ul>
  );
}

function FitBox({
  title,
  items,
  mono,
}: {
  title: string;
  items: string[];
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-panel-2/50 p-4">
      <h3 className="label mb-2.5">{title}</h3>
      <ul className="space-y-1.5">
        {items.map((x) => (
          <li
            key={x}
            className={cn(
              "text-sm leading-snug text-ink/90",
              mono && "font-mono text-[13px]",
            )}
          >
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PreTradeChecklist({ s }: { s: Strategy }) {
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  useEffect(() => setTicked(new Set()), [s.id]);
  const n = ticked.size;
  const total = s.checklist.length;
  const valid = n === total;
  const toggle = (i: number) =>
    setTicked((t) => {
      const next = new Set(t);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  return (
    <Section
      id="checklist"
      title="Pre-trade checklist"
      icon={ClipboardCheck}
      subtitle="Tick each condition honestly before every trade. Every box must be ticked."
      action={
        n > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setTicked(new Set())}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <ul className="space-y-1.5">
          {s.checklist.map((c, i) => {
            const on = ticked.has(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(i)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm leading-relaxed transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50",
                    on
                      ? "border-emerald/30 bg-emerald/[.06] text-ink"
                      : "border-line bg-panel-2/40 text-muted hover:border-faint/60",
                  )}
                >
                  {on ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
                  )}
                  {c}
                </button>
              </li>
            );
          })}
        </ul>
        <div
          aria-live="polite"
          className={cn(
            "flex flex-col justify-between rounded-xl border p-4 md:sticky md:top-20 md:self-start",
            valid
              ? "border-emerald/40 bg-emerald/[.07]"
              : "border-amber/30 bg-amber/[.05]",
          )}
        >
          <div>
            <div className="label">Setup valid?</div>
            <div
              className={cn(
                "mt-1 font-display text-2xl font-semibold",
                valid ? "text-emerald" : "text-amber",
              )}
            >
              {valid ? "Yes" : n === 0 ? "Not checked" : "Not yet"}
            </div>
            <Progress
              value={(n / total) * 100}
              tone={valid ? "emerald" : "amber"}
              className="mt-3"
              height={5}
            />
            <p className="mt-2 text-xs tabular-nums text-muted">
              {n} of {total} conditions met
            </p>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {valid
              ? "Every condition is met. Check your size against your plan, then execute exactly as written."
              : `${total - n} condition${total - n === 1 ? "" : "s"} missing. A partial setup is not a setup: no trade.`}
          </p>
        </div>
      </div>
    </Section>
  );
}

function ExamplesSection({ examples }: { examples: ChartExampleRef[] }) {
  const [tab, setTab] = useState<string>("all");
  const tabs = useMemo(
    () => [
      { id: "all", label: "All four" },
      ...examples.map((e, i) => ({ id: String(i), label: exampleLabel(e) })),
    ],
    [examples],
  );
  const shown =
    tab === "all"
      ? examples.map((e, i) => ({ e, i }))
      : [{ e: examples[Number(tab)], i: Number(tab) }];
  return (
    <Section
      id="examples"
      title="Chart examples"
      icon={CandlestickChart}
      subtitle="Synthetic, annotated scenarios: a winning and a losing example in each direction. Losing examples matter as much as winning ones."
    >
      <Tabs
        size="sm"
        tabs={tabs}
        value={tab}
        onChange={setTab}
        className="mb-4"
      />
      <div className={cn("grid gap-4", tab === "all" && "2xl:grid-cols-2")}>
        {shown.map(({ e, i }) => (
          <div
            key={i}
            className="min-w-0 rounded-xl border border-line bg-panel-2/30 p-3"
          >
            <div className="mb-2 flex items-center gap-2">
              <Badge tone={e.outcome === "success" ? "emerald" : "amber"}>
                {e.outcome === "success" ? "Winning example" : "Losing example"}
              </Badge>
            </div>
            <ScenarioExample
              example={e}
              height={tab === "all" ? 280 : 400}
              compact={tab === "all"}
            />
          </div>
        ))}
      </div>
    </Section>
  );
}

/* Highlights the section currently in view for the sticky nav. */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string>(ids[0]);
  useEffect(() => {
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((x): x is HTMLElement => !!x);
    if (!els.length) return;
    const onScroll = () => {
      const y = 120;
      let cur = ids[0];
      for (const el of els)
        if (el.getBoundingClientRect().top - y <= 0) cur = el.id;
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      )
        cur = els[els.length - 1].id;
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  return active;
}
