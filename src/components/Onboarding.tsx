"use client";

import { useState } from "react";
import { useStore } from "@/store";
import { Button, Field, Modal, Select, cn } from "@/components/ui";
import type { Currency, StudyPlan } from "@/store/types";

export function Onboarding() {
  const s = useStore();
  const [open, setOpen] = useState(true);
  const [name, setName] = useState("");
  const [mins, setMins] = useState<StudyPlan>(30);
  const [cur, setCur] = useState<Currency>("GBP");
  const [acct, setAcct] = useState("10000");
  const finish = () => {
    s.setProfile({ name: name.trim(), dailyMinutes: mins, currency: cur, onboarded: true, startDate: new Date().toISOString() });
    s.setPlan({ accountSize: Math.max(100, Number(acct) || 10000) });
    setOpen(false);
  };
  return (
    <Modal open={open} onClose={finish} title="Welcome to TradeMaster AI" footer={<Button variant="primary" onClick={finish}>Start my 90-day programme</Button>}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-muted">
          This is your personal trading academy. It measures <strong className="text-ink">educational progress and discipline</strong>, not profit. It will not promise you'll become profitable. It will make you knowledgeable, honest about evidence and careful with risk.
        </p>
        <Field label="What should I call you?">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name (optional)" />
        </Field>
        <Field group label="Daily study time" hint="Your daily checklist and roadmap are sized to this. You can change it any time.">
          <div className="grid grid-cols-4 gap-2">
            {([15, 30, 60, 120] as StudyPlan[]).map((m) => (
              <button key={m} onClick={() => setMins(m)} className={cn("rounded-lg border px-2 py-2.5 text-sm font-medium transition", mins === m ? "border-emerald bg-emerald/10 text-emerald" : "border-line text-muted hover:text-ink")}>
                {m} min
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Currency">
            <Select value={cur} onChange={(v) => setCur(v as Currency)} options={["GBP", "USD", "EUR"].map((c) => ({ value: c, label: c }))} />
          </Field>
          <Field label="Paper account size" hint="Simulated; used for position sizing.">
            <input className="input" inputMode="decimal" value={acct} onChange={(e) => setAcct(e.target.value)} />
          </Field>
        </div>
        <p className="text-[11px] leading-relaxed text-faint">Your progress is saved in this browser. Configure Supabase in Settings to sync it to an account. Education only; not financial advice.</p>
      </div>
    </Modal>
  );
}
