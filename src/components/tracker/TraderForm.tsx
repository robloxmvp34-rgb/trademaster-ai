"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { useStore, uid } from "@/store";
import type { TrackedTrader } from "@/store/types";
import { Button, cn, Field, Modal, Select } from "@/components/ui";
import { ACCENT_CLS, ACCENT_NAME, ACCENTS, accentOf, Avatar, PLATFORMS, safeUrl, type Accent } from "./shared";

type Form = { name: string; handle: string; platform: string; url: string; style: string; notes: string; colour: Accent };

const blank = (i: number): Form => ({ name: "", handle: "", platform: "YouTube", url: "", style: "", notes: "", colour: ACCENTS[i % ACCENTS.length] });
const fromTrader = (t: TrackedTrader): Form => ({ name: t.name, handle: t.handle ?? "", platform: t.platform || "Other", url: t.url ?? "", style: t.style ?? "", notes: t.notes, colour: accentOf(t.colour) });

export function TraderForm({ open, onClose, trader, onSaved }: { open: boolean; onClose: () => void; trader: TrackedTrader | null; onSaved?: (t: TrackedTrader) => void }) {
  const upsertTrader = useStore((s) => s.upsertTrader);
  const count = useStore((s) => s.trackedTraders.length);
  const [f, setF] = useState<Form>(() => (trader ? fromTrader(trader) : blank(count)));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setF(trader ? fromTrader(trader) : blank(count));
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trader?.id]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  function save() {
    setError(null);
    const name = f.name.trim();
    if (!name) return setError("Give the trader a name so you can find them again.");
    if (name.length > 60) return setError("Keep the name under 60 characters.");
    const url = f.url.trim();
    if (url && !safeUrl(url)) return setError("The profile link doesn't look like a web address. Use something like https://youtube.com/@name.");
    const t: TrackedTrader = {
      id: trader?.id ?? uid(),
      name,
      handle: f.handle.trim() || undefined,
      platform: f.platform,
      url: url ? (safeUrl(url) ?? undefined) : undefined,
      style: f.style.trim() || undefined,
      notes: f.notes.trim(),
      colour: f.colour,
      createdAt: trader?.createdAt ?? new Date().toISOString(),
    };
    upsertTrader(t);
    onSaved?.(t);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={trader ? `Edit ${trader.name}` : "Add a trader to follow"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} className="h-10">
            Cancel
          </Button>
          <Button variant="primary" onClick={save} className="h-10">
            {trader ? "Save changes" : "Add trader"}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="flex items-center gap-3 rounded-xl border border-line bg-panel-2/60 p-3">
          <Avatar trader={{ name: f.name || "?", colour: f.colour }} />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{f.name.trim() || "New trader"}</div>
            <div className="truncate text-xs text-muted">{[f.handle.trim(), f.platform].filter(Boolean).join(" · ")}</div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name *">
            <input className="input h-11 sm:h-10" autoFocus maxLength={60} placeholder="e.g. Sam the scalper" value={f.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Handle">
            <input className="input h-11 sm:h-10" placeholder="@handle" value={f.handle} onChange={(e) => set("handle", e.target.value)} />
          </Field>
          <Field label="Platform">
            <Select ariaLabel="Platform" className="h-11 sm:h-10" value={f.platform} onChange={(v) => set("platform", v)} options={PLATFORMS.map((p) => ({ value: p.value, label: p.label }))} />
          </Field>
          <Field label="Profile link">
            <input className="input h-11 sm:h-10" inputMode="url" placeholder="https://…" value={f.url} onChange={(e) => set("url", e.target.value)} />
          </Field>
          <Field label="Style" className="sm:col-span-2" hint="How they trade, in your words: e.g. London-session FX scalper, swing trades indices.">
            <input className="input h-11 sm:h-10" maxLength={80} placeholder="e.g. ICT scalper, NAS100" value={f.style} onChange={(e) => set("style", e.target.value)} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <textarea className="input min-h-[84px] resize-y" placeholder="Why you're following them, what they sell, anything that affects how much to trust their posts…" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-muted">Colour</legend>
          <div className="flex flex-wrap gap-2.5">
            {ACCENTS.map((a) => (
              <button
                key={a}
                type="button"
                aria-label={ACCENT_NAME[a]}
                aria-pressed={f.colour === a}
                onClick={() => set("colour", a)}
                className={cn("flex h-10 w-10 items-center justify-center rounded-full ring-offset-2 ring-offset-panel transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/60", ACCENT_CLS[a].dot, f.colour === a ? cn("ring-2", ACCENT_CLS[a].ring) : "opacity-70 hover:opacity-100")}
              >
                {f.colour === a && <Check className="h-4 w-4 text-black/80" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className="flex items-start gap-1.5 text-xs text-bear" role="alert">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
