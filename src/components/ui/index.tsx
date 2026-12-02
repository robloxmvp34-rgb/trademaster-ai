"use client";

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion, AnimatePresence } from "framer-motion";
import { X, Info, Loader2 } from "lucide-react";
import Link from "next/link";
import { forwardRef, useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

/* ---------------- Button ---------------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "electric";
const variants: Record<Variant, string> = {
  primary: "bg-emerald text-black hover:brightness-110 shadow-[0_0_0_1px_rgb(var(--emerald)/.4),0_6px_20px_-8px_rgb(var(--emerald)/.7)]",
  electric: "bg-electric text-white hover:brightness-110",
  secondary: "bg-panel-2 text-ink border border-line hover:border-faint/60",
  outline: "border border-line text-ink hover:bg-panel-2",
  ghost: "text-muted hover:text-ink hover:bg-panel-2",
  danger: "bg-bear/90 text-white hover:bg-bear",
};
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  href?: string;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = "secondary", size = "md", loading, className, children, href, disabled, ...p }, ref) {
  const cls = cn(
    "inline-flex select-none items-center justify-center gap-2 rounded-lg font-medium transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50",
    size === "sm" && "h-8 px-3 text-xs",
    size === "md" && "h-9 px-4 text-sm",
    size === "lg" && "h-11 px-5 text-sm",
    size === "icon" && "h-9 w-9",
    variants[variant],
    className,
  );
  if (href)
    return (
      <Link prefetch={false} href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button ref={ref} className={cls} disabled={disabled || loading} {...p}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

/* ---------------- Card ---------------- */
export function Card({ className, children, title, action, subtitle, glow, padded = true }: { className?: string; children?: ReactNode; title?: ReactNode; action?: ReactNode; subtitle?: ReactNode; glow?: "emerald" | "electric" | "violet"; padded?: boolean }) {
  return (
    <section
      className={cn(
        "card relative overflow-hidden",
        glow === "emerald" && "bg-[radial-gradient(120%_80%_at_0%_0%,rgb(var(--emerald)/.10),transparent_55%)]",
        glow === "electric" && "bg-[radial-gradient(120%_80%_at_0%_0%,rgb(var(--electric)/.12),transparent_55%)]",
        glow === "violet" && "bg-[radial-gradient(120%_80%_at_0%_0%,rgb(var(--violet)/.12),transparent_55%)]",
        padded && "p-5",
        className,
      )}
    >
      {(title || action) && (
        <header className={cn("mb-4 flex flex-wrap items-start justify-between gap-3", !padded && "px-5 pt-5")}>
          <div>
            {title && <h3 className="text-sm font-semibold tracking-tight text-ink">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {action && <div className="min-w-0 max-w-full">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/* ---------------- Badge ---------------- */
const tones = {
  emerald: "bg-emerald/10 text-emerald border-emerald/25",
  electric: "bg-electric/10 text-electric border-electric/25",
  violet: "bg-violet/10 text-violet border-violet/25",
  bear: "bg-bear/10 text-bear border-bear/25",
  amber: "bg-amber/10 text-amber border-amber/25",
  muted: "bg-panel-2 text-muted border-line",
};
export type Tone = keyof typeof tones;
export function Badge({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium", tones[tone], className)}>{children}</span>;
}

/* ---------------- Progress ---------------- */
export function Progress({ value, tone = "emerald", className, height = 6 }: { value: number; tone?: "emerald" | "electric" | "violet" | "amber" | "bear"; className?: string; height?: number }) {
  const v = Math.max(0, Math.min(100, value));
  const bg = { emerald: "bg-emerald", electric: "bg-electric", violet: "bg-violet", amber: "bg-amber", bear: "bg-bear" }[tone];
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-panel-2", className)} style={{ height }} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={cn("h-full rounded-full", bg)} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} />
    </div>
  );
}

export function ProgressRing({ value, size = 92, stroke = 8, tone = "emerald", label, sub }: { value: number | null; size?: number; stroke?: number; tone?: "emerald" | "electric" | "violet" | "amber"; label?: ReactNode; sub?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = value === null ? 0 : Math.max(0, Math.min(100, value));
  const color = `rgb(var(--${tone}))`;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(var(--line))" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (v / 100) * c }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-lg font-semibold tabular-nums">{label ?? (value === null ? "—" : `${Math.round(v)}%`)}</span>
        {sub && <span className="text-[10px] uppercase tracking-wider text-faint">{sub}</span>}
      </div>
    </div>
  );
}

/* ---------------- Tabs ---------------- */
export function Tabs<T extends string>({ tabs, value, onChange, className, size = "md" }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string; size?: "sm" | "md" }) {
  const id = useId();
  return (
    <div className={cn("inline-flex max-w-full overflow-x-auto rounded-lg border border-line bg-panel-2 p-0.5 scrollbar-thin", className)} role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cn("relative whitespace-nowrap rounded-md font-medium transition", size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm", value === t.id ? "text-ink" : "text-muted hover:text-ink")}>
          {value === t.id && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-md bg-panel shadow-card ring-1 ring-line" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />}
          <span className="relative">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", bounce: 0.12, duration: 0.4 }}
            className={cn("card flex max-h-[92vh] w-full flex-col rounded-b-none sm:rounded-2xl", wide ? "sm:max-w-4xl" : "sm:max-w-lg")}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-sm font-semibold">{title}</h2>
              <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-panel-2 hover:text-ink" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 scrollbar-thin">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Tooltip ---------------- */
export function Tip({ text, children, className }: { text: ReactNode; children?: ReactNode; className?: string }) {
  const [o, setO] = useState(false);
  return (
    <span className={cn("relative inline-flex", className)} onMouseEnter={() => setO(true)} onMouseLeave={() => setO(false)} onFocus={() => setO(true)} onBlur={() => setO(false)}>
      {children ?? (
        <button type="button" className="text-faint hover:text-muted" aria-label="More information">
          <Info className="h-3.5 w-3.5" />
        </button>
      )}
      <AnimatePresence>
        {o && (
          <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-lg border border-line bg-panel px-3 py-2 text-xs font-normal normal-case leading-relaxed tracking-normal text-muted shadow-xl">
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ---------------- Form fields ---------------- */
/** Form field. Use `group` for button groups/radios: a <label> wrapper would forward label clicks to the first button. */
export function Field({ label, children, hint, className, group }: { label: ReactNode; children: ReactNode; hint?: ReactNode; className?: string; group?: boolean }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={cn("block", className)} role={group ? "group" : undefined}>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-faint">{hint}</span>}
    </Tag>
  );
}

export function Select({ value, onChange, options, className, ariaLabel }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string; ariaLabel?: string }) {
  return (
    <select aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} className={cn("input appearance-none bg-[length:12px] bg-[right_10px_center] bg-no-repeat pr-8", className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%23888'%3E%3Cpath d='M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z'/%3E%3C/svg%3E\")" }}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-sm text-muted">
      <span className={cn("relative h-5 w-9 rounded-full transition", checked ? "bg-emerald" : "bg-line")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </span>
      {label}
    </button>
  );
}

/* ---------------- Misc ---------------- */
export function Stat({ label, value, sub, tone, tip, icon }: { label: ReactNode; value: ReactNode; sub?: ReactNode; tone?: "emerald" | "electric" | "violet" | "bear" | "amber"; tip?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="label flex items-center gap-1.5">
        {icon}
        {label}
        {tip && <Tip text={tip} />}
      </div>
      <div className={cn("kpi mt-1.5", tone && `text-${tone}`)}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
      {icon && <div className="mb-3 text-faint">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-panel-2", className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="label mb-2 text-emerald">{eyebrow}</div>}
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({ tone = "electric", title, children, icon }: { tone?: "electric" | "amber" | "violet" | "bear" | "emerald"; title?: ReactNode; children: ReactNode; icon?: ReactNode }) {
  const c = { electric: "border-electric/30 bg-electric/[.06]", amber: "border-amber/30 bg-amber/[.07]", violet: "border-violet/30 bg-violet/[.07]", bear: "border-bear/30 bg-bear/[.07]", emerald: "border-emerald/30 bg-emerald/[.06]" }[tone];
  const t = { electric: "text-electric", amber: "text-amber", violet: "text-violet", bear: "text-bear", emerald: "text-emerald" }[tone];
  return (
    <div className={cn("flex gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed text-muted", c)}>
      <div className={cn("mt-0.5 shrink-0", t)}>{icon ?? <Info className="h-4 w-4" />}</div>
      <div>
        {title && <div className={cn("mb-0.5 text-[13px] font-semibold", t)}>{title}</div>}
        {children}
      </div>
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">{children}</kbd>;
}

export const fmtPct = (x: number | null | undefined, d = 0) => (x === null || x === undefined || Number.isNaN(x) ? "—" : `${(x * 100).toFixed(d)}%`);
export const fmtMoney = (x: number, cur: "GBP" | "USD" | "EUR" = "GBP") => new Intl.NumberFormat("en-GB", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(x);
