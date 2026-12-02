"use client";

import { Copy, Dices, EyeOff, ImageOff } from "lucide-react";
import { Badge, cn } from "@/components/ui";
import { EVIDENCE, EVIDENCE_ORDER } from "./shared";

const POINTS = [
  { icon: EyeOff, tone: "text-bear", title: "Winners get posted, losers get hidden", body: "Survivorship and cherry-picking: you mostly see the trades people choose to show. A feed full of wins says more about what they post than how they trade. Log the losses you notice too." },
  { icon: ImageOff, tone: "text-amber", title: "Screenshots can be faked", body: "P&L screenshots are trivial to edit, crop or take on a demo account. Only a broker statement or a third-party verified record is close to proof." },
  { icon: Dices, tone: "text-electric", title: "Small samples mean nothing", body: "Ten trades, even twenty, can't separate skill from luck. A 70% win rate over 10 trades is consistent with a true rate anywhere from about 40% to 90%." },
  { icon: Copy, tone: "text-violet", title: "Copying is not having their edge", body: "You'll enter late, at a different price, with different size and without their exits. Even a genuinely good trader's results don't transfer to someone copying the call." },
];

export function HonestyPanel({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <section className={cn("card relative overflow-hidden p-5", className)} aria-labelledby="tt-honesty">
      <div className="pointer-events-none absolute -right-20 -top-24 h-60 w-60 rounded-full bg-amber/10 blur-3xl" />
      <div className="relative">
        <div className="label mb-1 text-amber">Read before you trust anyone</div>
        <h2 id="tt-honesty" className="font-display text-lg font-semibold tracking-tight">
          What a tracked record can and can&apos;t tell you
        </h2>
        <div className={cn("mt-4 grid gap-3", compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4")}>
          {POINTS.map((p) => (
            <div key={p.title} className="rounded-xl border border-line bg-panel-2/50 p-3.5">
              <p.icon className={cn("h-4 w-4", p.tone)} />
              <h3 className="mt-2 text-[13px] font-semibold leading-snug">{p.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{p.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-line p-3.5">
          <div className="label mb-2">Evidence badges on every trade</div>
          <ul className="grid gap-2 sm:grid-cols-3">
            {EVIDENCE_ORDER.map((e) => (
              <li key={e} className="text-xs leading-relaxed text-muted">
                <Badge tone={EVIDENCE[e].tone}>{EVIDENCE[e].label}</Badge>
                <span className="mt-1 block">{EVIDENCE[e].desc}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-faint">“Weak evidence” in the tracker means screenshot or claimed only. Nothing here is investment advice.</p>
        </div>
      </div>
    </section>
  );
}
