import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  safelist: [
    { pattern: /^(text|bg|border|ring)-(emerald|electric|violet|bear|bull|amber|muted)$/ },
    { pattern: /^(bg|border)-(emerald|electric|violet|bear|amber)\/(10|15|20|25|30)$/ },
  ],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        panel: v("panel"),
        "panel-2": v("panel-2"),
        line: v("line"),
        ink: v("ink"),
        muted: v("muted"),
        faint: v("faint"),
        emerald: { DEFAULT: v("emerald"), soft: v("emerald-soft") },
        electric: { DEFAULT: v("electric"), soft: v("electric-soft") },
        violet: { DEFAULT: v("violet"), soft: v("violet-soft") },
        bull: v("bull"),
        bear: v("bear"),
        amber: v("amber"),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"],
      },
      borderRadius: { xl: "14px", "2xl": "18px" },
      boxShadow: {
        card: "0 1px 0 0 rgb(255 255 255 / 0.03) inset, 0 8px 24px -12px rgb(0 0 0 / 0.5)",
        glow: "0 0 0 1px rgb(var(--emerald) / 0.35), 0 8px 30px -8px rgb(var(--emerald) / 0.35)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "fade-up": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
        pulseDot: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.35" } },
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
        "fade-up": "fade-up .35s ease-out both",
        "pulse-dot": "pulseDot 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
