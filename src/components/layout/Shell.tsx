"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { Award, CandlestickChart, Flame, Menu, Moon, Search, Sparkles, Sun, X, AlertTriangle } from "lucide-react";
import { useStore, toastBus } from "@/store";
import { NAV } from "./nav";
import { cn, Kbd, Skeleton } from "@/components/ui";
import { streak, xpLevel } from "@/lib/engine/learning";
import { CONCEPTS, STRATEGIES } from "@/lib/content";
import { useIntegrations } from "@/lib/integrations";
import { initCloudSync } from "@/lib/supabase/sync";
import { Celebration } from "@/components/Celebration";
import { UpdateCheck } from "@/components/UpdateCheck";
import { BASE } from "@/lib/base";

/* ---------- hydration gate: localStorage state only exists on the client ---------- */
function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setH(true));
    if (useStore.persist.hasHydrated()) setH(true);
    return unsub;
  }, []);
  return h;
}

/* ---------- active study timer: counts time only while the tab is visible and the user is active ---------- */
function useStudyTimer() {
  const add = useStore((s) => s.addStudySeconds);
  const last = useRef(Date.now());
  useEffect(() => {
    const bump = () => (last.current = Date.now());
    const evs = ["mousemove", "keydown", "pointerdown", "scroll", "touchstart"];
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const iv = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - last.current < 120000) add(15);
    }, 15000);
    return () => {
      clearInterval(iv);
      evs.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [add]);
}

function ThemeSync() {
  const theme = useStore((s) => s.profile.theme);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  return null;
}

/* ---------- toasts ---------- */
function Toasts() {
  const [items, setItems] = useState<{ id: string; title: string; body?: string; kind: string }[]>([]);
  useEffect(
    () =>
      toastBus.on((t) => {
        if (t.kind === "achievement" || t.kind === "levelup" || t.kind === "mastery") return; // shown by <Celebration />
        setItems((x) => [...x.slice(-3), t]);
        setTimeout(() => setItems((x) => x.filter((y) => y.id !== t.id)), t.kind === "warning" ? 6000 : 2200);
      }),
    [],
  );
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }} className={cn("card pointer-events-auto flex items-start gap-3 px-4 py-3", t.kind === "achievement" && "shadow-glow")}>
            <div className={cn("mt-0.5 rounded-md p-1.5", t.kind === "achievement" ? "bg-amber/15 text-amber" : t.kind === "warning" ? "bg-bear/15 text-bear" : "bg-emerald/15 text-emerald")}>
              {t.kind === "achievement" ? <Award className="h-4 w-4" /> : t.kind === "warning" ? <AlertTriangle className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">{t.title}</div>
              {t.body && <div className="mt-0.5 text-xs text-muted">{t.body}</div>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- global search ---------- */
function useSearchIndex() {
  const notes = useStore((s) => s.notes);
  const videos = useStore((s) => s.videos);
  return useMemo(
    () => [
      ...NAV.map((n) => ({ kind: "Page", title: n.label, sub: "", href: n.href, text: n.label })),
      ...CONCEPTS.map((c) => ({ kind: "Lesson", title: c.title, sub: `Level ${c.level} · ${c.module}`, href: `/academy/${c.id}`, text: `${c.title} ${c.short} ${c.keyTerms.map((k) => k.term).join(" ")}` })),
      ...STRATEGIES.map((s) => ({ kind: "Strategy", title: s.name, sub: `${s.family} · ${s.difficulty}`, href: `/strategies/${s.id}`, text: `${s.name} ${s.family} ${s.markets.join(" ")}` })),
      ...videos.map((v) => ({ kind: "Video", title: v.title, sub: v.channel, href: `/videos/watch?id=${v.id}`, text: `${v.title} ${v.channel} ${v.topics.join(" ")}` })),
      ...notes.map((n) => ({ kind: "Note", title: n.title || "Untitled note", sub: n.tags.join(", "), href: `/notes?id=${n.id}`, text: `${n.title} ${n.body} ${n.tags.join(" ")}` })),
    ],
    [notes, videos],
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const router = useRouter();
  const index = useSearchIndex();
  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return index.filter((i) => i.kind === "Page").slice(0, 10);
    return index
      .map((i) => {
        const t = i.text.toLowerCase();
        const title = i.title.toLowerCase();
        if (!terms.every((x) => t.includes(x))) return null;
        const score = terms.reduce((a, x) => a + (title.startsWith(x) ? 5 : title.includes(x) ? 3 : 1), 0);
        return { ...i, score };
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
  }, [q, index]);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    if (open) setQ("");
  }, [open]);
  const go = (href: string) => {
    router.push(href);
    onClose();
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} className="card w-full max-w-xl overflow-hidden" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 text-faint" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => Math.min(results.length - 1, s + 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => Math.max(0, s - 1));
                  }
                  if (e.key === "Enter" && results[sel]) go(results[sel].href);
                  if (e.key === "Escape") onClose();
                }}
                placeholder="Search lessons, strategies, videos, notes…"
                className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
              />
              <Kbd>Esc</Kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-1.5 scrollbar-thin">
              {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No results for “{q}”</li>}
              {results.map((r, i) => (
                <li key={r.kind + r.href}>
                  <button onMouseEnter={() => setSel(i)} onClick={() => go(r.href)} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", i === sel && "bg-panel-2")}>
                    <span className="w-16 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-faint">{r.kind}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{r.title}</span>
                      {r.sub && <span className="block truncate text-xs text-muted">{r.sub}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- sidebar ---------- */
function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const groups = ["Learn", "Practise", "Track", "Tools"] as const;
  const xp = useStore((s) => s.xp);
  const lvl = xpLevel(xp);
  const integ = useIntegrations();
  return (
    <div className="flex h-full flex-col">
      <Link prefetch={false} href="/" onClick={onNavigate} className="flex items-center gap-2.5 px-5 pb-5 pt-5">
        <div className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-emerald to-electric text-black">
          <CandlestickChart className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </div>
        <div className="leading-tight">
          <div className="font-display text-[15px] font-semibold tracking-tight">TradeMaster</div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald">AI Academy</div>
        </div>
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 scrollbar-thin" aria-label="Main">
        {groups.map((g) => (
          <div key={g}>
            <div className="label mb-1.5 px-2">{g}</div>
            <ul className="space-y-0.5">
              {NAV.filter((n) => n.group === g).map((n) => {
                const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link prefetch={false} href={n.href} onClick={onNavigate} className={cn("group relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition", active ? "bg-panel-2 text-ink" : "text-muted hover:bg-panel-2/60 hover:text-ink")} aria-current={active ? "page" : undefined}>
                      {active && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-emerald" />}
                      <n.icon className={cn("h-4 w-4 shrink-0", active ? "text-emerald" : "text-faint group-hover:text-muted")} />
                      {n.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-xl border border-line bg-panel-2/60 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium">Level {lvl.level}</span>
          <span className="tabular-nums text-muted">{xp.toLocaleString()} XP</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald to-electric" style={{ width: `${lvl.progress * 100}%` }} />
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-faint">
          <span className={cn("h-1.5 w-1.5 rounded-full", integ.demo ? "bg-amber" : "bg-emerald")} />
          {integ.demo ? "Demonstration mode" : "Integrations connected"}
        </div>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  useStudyTimer();
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const path = usePathname();
  const s = useStore();
  const st = hydrated ? streak(s) : { current: 0 };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((x) => !x);
      }
      if (e.key === "/" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  useEffect(() => setMobile(false), [path]);
  useEffect(() => {
    if (hydrated) initCloudSync();
  }, [hydrated]);
  // installable app + offline support (production builds only)
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(`${BASE}/sw.js`, { scope: `${BASE}/` })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const urls = [location.href, ...performance.getEntriesByType("resource").map((r) => r.name)];
        reg.active?.postMessage({ type: "cache-urls", urls });
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <ThemeSync />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line bg-panel/70 backdrop-blur lg:block">
        <SidebarContent />
      </aside>
      <AnimatePresence>
        {mobile && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 w-[272px] border-r border-line bg-panel lg:hidden" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", bounce: 0, duration: 0.3 }}>
              <button className="absolute right-3 top-5 rounded-md p-1 text-muted" onClick={() => setMobile(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
              <SidebarContent onNavigate={() => setMobile(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-md sm:px-6">
          <button className="rounded-md p-1.5 text-muted hover:bg-panel-2 lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <button onClick={() => setSearch(true)} className="flex h-9 min-w-0 flex-1 max-w-md items-center gap-2 rounded-lg border border-line bg-panel px-3 text-sm text-faint transition hover:border-faint/50">
            <Search className="h-4 w-4" />
            <span className="flex-1 truncate text-left">Search concepts, strategies, videos…</span>
            <span className="hidden sm:inline">
              <Kbd>⌘K</Kbd>
            </span>
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <div className="hidden items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs sm:flex" title="Daily learning streak">
              <Flame className={cn("h-3.5 w-3.5", st.current > 0 ? "text-amber" : "text-faint")} />
              <span className="font-semibold tabular-nums">{st.current}</span>
              <span className="text-muted">day streak</span>
            </div>
            <button onClick={() => s.setProfile({ theme: s.profile.theme === "dark" ? "light" : "dark" })} className="rounded-lg p-2 text-muted hover:bg-panel-2 hover:text-ink" aria-label="Toggle theme">
              {s.profile.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          {hydrated ? (
            <motion.div key={path} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}>
              {children}
            </motion.div>
          ) : (
            <div className="space-y-4">
              <Skeleton className="h-10 w-72" />
              <div className="grid gap-4 md:grid-cols-3">
                <Skeleton className="h-40" />
                <Skeleton className="h-40" />
                <Skeleton className="h-40" />
              </div>
              <Skeleton className="h-80" />
            </div>
          )}
        </main>
      </div>
      <CommandPalette open={search} onClose={() => setSearch(false)} />
      <Toasts />
      <Celebration />
      <UpdateCheck />
    </div>
  );
}
