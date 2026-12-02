"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, ExternalLink, Search } from "lucide-react";
import { useStore, uid } from "@/store";
import type { TrackedTrader } from "@/store/types";
import { Button, cn, Field, Modal, Select } from "@/components/ui";
import { ACCENT_CLS, ACCENT_NAME, ACCENTS, accentOf, Avatar, parseProfileInput, PLATFORMS, platformIcon, profileUrlFor, safeUrl, searchLinksFor, type Accent } from "./shared";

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
  const profileLink = safeUrl(f.url.trim()) ?? profileUrlFor(f.platform, f.handle);
  const PIcon = platformIcon(f.platform);

  function save() {
    setError(null);
    const name = f.name.trim();
    if (!name) return setError("Give the trader a name so you can find them again.");
    if (name.length > 60) return setError("Keep the name under 60 characters.");
    const url = f.url.trim() || profileUrlFor(f.platform, f.handle) || "";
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
        {/* check you've got the right person */}
        {(f.name.trim().length >= 2 || profileLink) && (
          <div className="space-y-2 rounded-xl border border-electric/25 bg-electric/[.05] p-3">
            {profileLink && (
              <a href={profileLink} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2.5 rounded-lg border border-electric/40 bg-panel px-3 py-2 text-sm font-medium text-electric transition hover:bg-electric/10">
                <PIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">Open {f.handle.trim() || "profile"} on {f.platform}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            )}
            {f.name.trim().length >= 2 && (
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted">
                  <Search className="h-3 w-3" /> Find &ldquo;{f.name.trim()}&rdquo; to check it&apos;s the right person:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {searchLinksFor(f.name).map((l) => (
                    <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 text-xs font-medium text-muted transition hover:border-faint hover:text-ink">
                      <l.icon className="h-3.5 w-3.5" /> {l.label}
                    </a>
                  ))}
                </div>
                <p className="mt-1.5 text-[10px] leading-snug text-faint">Opens a search in a new tab. Copy their @handle (or profile link) into the Handle box below, then tap &ldquo;Open … on {f.platform}&rdquo; to confirm.</p>
              </div>
            )}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name *">
            <input className="input h-11 sm:h-10" autoFocus maxLength={60} placeholder="e.g. Sam the scalper" value={f.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Handle" hint="Type their @handle, or paste their profile link here.">
            <input
              className="input h-11 sm:h-10"
              placeholder="@handle or profile link"
              value={f.handle}
              onChange={(e) => {
                const parsed = parseProfileInput(e.target.value);
                if (parsed) setF((p) => ({ ...p, handle: parsed.handle ?? p.handle, platform: parsed.platform ?? p.platform, url: parsed.url ?? p.url }));
                else set("handle", e.target.value);
              }}
            />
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
