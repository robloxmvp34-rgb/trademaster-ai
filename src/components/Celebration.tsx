"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, Crown, Gem, X } from "lucide-react";
import Link from "next/link";
import { toastBus, type ToastKind } from "@/store";

type Celebrate = { id: string; title: string; body?: string; kind: ToastKind };
const KINDS: ToastKind[] = ["achievement", "levelup", "mastery"];

const STYLE: Record<string, { icon: typeof Award; eyebrow: string; ring: string; text: string; colors: string[] }> = {
  achievement: { icon: Award, eyebrow: "Achievement unlocked", ring: "from-amber/40 to-amber/0", text: "text-amber", colors: ["--amber", "--emerald", "--electric"] },
  levelup: { icon: Crown, eyebrow: "Level up", ring: "from-violet/40 to-violet/0", text: "text-violet", colors: ["--violet", "--electric", "--emerald"] },
  mastery: { icon: Gem, eyebrow: "Mastery badge earned", ring: "from-emerald/40 to-emerald/0", text: "text-emerald", colors: ["--emerald", "--electric", "--amber"] },
};

/** Lightweight canvas confetti (no dependency). Skipped entirely for reduced-motion users. */
function useConfetti(active: boolean, colorVars: string[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!active || !ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = innerWidth * dpr;
    c.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement);
    const cols = colorVars.map((v) => `rgb(${css.getPropertyValue(v).trim().split(" ").join(",")})`);
    const parts = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120,
      y: innerHeight * 0.42,
      vx: (Math.random() - 0.5) * 13,
      vy: -Math.random() * 13 - 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      w: 5 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      c: cols[Math.floor(Math.random() * cols.length)],
    }));
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const fade = Math.max(0, 1 - (t - start) / 2600);
      for (const p of parts) {
        p.vy += 0.32;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        ctx.restore();
      }
      if (fade > 0) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, colorVars]);
  return ref;
}

export function Celebration() {
  const [queue, setQueue] = useState<Celebrate[]>([]);
  const cur = queue[0];
  const st = cur ? STYLE[cur.kind] : STYLE.achievement;
  const canvas = useConfetti(!!cur, st.colors);

  useEffect(() => toastBus.on((t) => KINDS.includes(t.kind) && setQueue((q) => (q.length > 4 ? q : [...q, t]))), []);
  useEffect(() => {
    if (!cur) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 4200);
    return () => clearTimeout(t);
  }, [cur]);
  const dismiss = () => setQueue((q) => q.slice(1));
  const Icon = st.icon;

  return (
    <AnimatePresence>
      {cur && (
        <motion.div key={cur.id} className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 px-6 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={dismiss} role="alertdialog" aria-live="assertive" aria-label={cur.title}>
          <canvas ref={canvas} className="pointer-events-none fixed inset-0 h-full w-full" />
          <motion.div initial={{ scale: 0.85, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ type: "spring", bounce: 0.35, duration: 0.6 }} className="card relative w-full max-w-sm overflow-hidden p-7 text-center" onClick={(e) => e.stopPropagation()}>
            <div className={`pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-gradient-to-b ${st.ring} blur-2xl`} />
            <button onClick={dismiss} className="absolute right-3 top-3 rounded-md p-1 text-faint hover:text-ink" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
            <motion.div initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", bounce: 0.5, delay: 0.1 }} className={`relative mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-line bg-panel-2 ${st.text}`}>
              <Icon className="h-10 w-10" strokeWidth={1.6} />
            </motion.div>
            <div className={`label relative mt-5 ${st.text}`}>{st.eyebrow}</div>
            <h2 className="relative mt-1.5 font-display text-xl font-semibold tracking-tight">{cur.title.replace(/^Achievement unlocked: /, "")}</h2>
            {cur.body && <p className="relative mt-2 text-sm leading-relaxed text-muted">{cur.body}</p>}
            <Link prefetch={false} href="/progress" onClick={dismiss} className="relative mt-5 inline-block text-xs font-medium text-electric hover:underline">
              View all achievements →
            </Link>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
