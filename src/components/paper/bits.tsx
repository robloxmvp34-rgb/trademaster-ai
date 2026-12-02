"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/components/ui";

/** Parse a user-typed number ("1,234.5" or "1234,5" → number). Empty / invalid → null. */
export function num(v: string): number | null {
  const t = v.trim().replace(/\s/g, "");
  if (!t) return null;
  const norm = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  const n = Number(norm);
  return Number.isFinite(n) ? n : null;
}

/** Segmented control with phone-friendly tap targets. */
export function Seg<T extends string>({ value, onChange, options, label, className, size = "md" }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode; tone?: "bull" | "bear" | "electric" }[]; label: string; className?: string; size?: "sm" | "md" }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-1 rounded-xl border border-line bg-panel-2 p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.id === value;
        const tone = o.tone ?? "electric";
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50",
              size === "md" ? "h-10 text-sm" : "h-8 text-xs",
              !on && "text-muted hover:text-ink",
              on && tone === "bull" && "bg-bull text-black shadow-[0_6px_18px_-8px_rgb(var(--bull)/.8)]",
              on && tone === "bear" && "bg-bear text-white shadow-[0_6px_18px_-8px_rgb(var(--bear)/.8)]",
              on && tone === "electric" && "bg-panel text-ink shadow-card ring-1 ring-line",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Labelled numeric input with an optional trailing unit. */
export function NumField({ label, value, onChange, placeholder, unit, hint, invalid, className, id: idProp, disabled }: { label: ReactNode; value: string; onChange: (v: string) => void; placeholder?: string; unit?: ReactNode; hint?: ReactNode; invalid?: boolean; className?: string; id?: string; disabled?: boolean }) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-xs font-medium text-muted">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          className={cn("input h-11 tabular-nums", unit ? "pr-12" : undefined, invalid && "border-bear/60 focus:border-bear/70 focus:ring-bear/20")}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          disabled={disabled}
        />
        {unit && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-faint">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-[11px] leading-snug text-faint">{hint}</div>}
    </div>
  );
}

export function LiveDot({ ok }: { ok: boolean }) {
  return (
    <span className="relative inline-flex h-2 w-2">
      {ok && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" />}
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", ok ? "bg-emerald" : "bg-bear")} />
    </span>
  );
}

export const pnlTone = (x: number) => (x > 0.004 ? "text-bull" : x < -0.004 ? "text-bear" : "text-muted");
export const signed = (s: string, x: number) => (x > 0.004 ? `+${s}` : s);
