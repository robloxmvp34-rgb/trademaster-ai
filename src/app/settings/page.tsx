"use client";
import { BASE } from "@/lib/base";

import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AlertTriangle, Bot, CalendarClock, CandlestickChart, CheckCircle2, Cloud, CloudDownload, CloudUpload, Database, Download, Share2, LogOut, Mail, PlaySquare, Trash2, Upload, User as UserIcon, XCircle } from "lucide-react";
import { useStore, snapshot } from "@/store";
import type { AppState, Currency, StudyPlan } from "@/store/types";
import { useIntegrations, type Integrations } from "@/lib/integrations";
import { Badge, Button, Card, cn, Field, Modal, Notice, PageHeader, Select, Skeleton, Toggle } from "@/components/ui";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { applyPulledState, autoSyncPreference, deleteCloudData, lastSeenCloudVersion, pullState, pushState, startAutoSync, stopAutoSync, syncStatus, validateAppState, type SyncStatus } from "@/lib/supabase/sync";

const FALLBACK_ZONES = ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Amsterdam", "Europe/Zurich", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Asia/Tokyo", "Asia/Hong_Kong", "Asia/Singapore", "Asia/Dubai", "Asia/Kolkata", "Australia/Sydney", "Pacific/Auckland", "Africa/Johannesburg", "UTC"];

function timeZones() {
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
    const all = intl.supportedValuesOf?.("timeZone");
    if (all?.length) return Array.from(new Set(["Europe/London", ...all, "UTC"]));
  } catch {
    /* older browsers */
  }
  return FALLBACK_ZONES;
}

function Seg<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-panel-2 p-0.5">
      {options.map((o) => (
        <button key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/50", value === o.id ? "bg-panel text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const integ = useIntegrations();
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Tools" title="Settings" subtitle="Your profile, connected services and your data. Everything is stored in this browser unless you choose to sign in and sync to the cloud." />
      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-5">
          <ProfileCard />
          <DataCard cloud={integ.supabase && supabaseConfigured()} />
          <CloudCard integ={integ} />
        </div>
        <div className="space-y-5">
          <IntegrationsCard integ={integ} />
        </div>
      </div>
    </div>
  );
}

/* ---------------- Profile ---------------- */
function ProfileCard() {
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const zones = useMemo(timeZones, []);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(iv);
  }, []);
  let localTime = "";
  try {
    localTime = new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone, weekday: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(now);
  } catch {
    localTime = "Invalid time zone";
  }
  const startDate = profile.startDate ? profile.startDate.slice(0, 10) : "";

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-emerald" /> Profile
        </span>
      }
      subtitle="Changes save automatically"
      glow="emerald"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input className="input" value={profile.name} onChange={(e) => setProfile({ name: e.target.value })} placeholder="What should we call you?" maxLength={60} autoComplete="given-name" />
        </Field>
        <Field label="Programme start date" hint="Used for your roadmap and weekly targets.">
          <input
            type="date"
            className="input"
            value={startDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => {
              if (!e.target.value) return;
              setProfile({ startDate: new Date(e.target.value + "T12:00:00").toISOString() });
            }}
          />
        </Field>
        <div className="sm:col-span-2">
          <div className="mb-1.5 text-xs font-medium text-muted">Daily study plan</div>
          <Seg<StudyPlan>
            label="Daily study plan"
            value={profile.dailyMinutes}
            onChange={(v) => setProfile({ dailyMinutes: v })}
            options={[
              { id: 15, label: "15 min" },
              { id: 30, label: "30 min" },
              { id: 60, label: "60 min" },
              { id: 120, label: "120 min" },
            ]}
          />
        </div>
        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Currency</div>
          <Seg<Currency> label="Currency" value={profile.currency} onChange={(v) => setProfile({ currency: v })} options={(["GBP", "USD", "EUR"] as const).map((c) => ({ id: c, label: c }))} />
        </div>
        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Theme</div>
          <Seg<"dark" | "light">
            label="Theme"
            value={profile.theme}
            onChange={(v) => setProfile({ theme: v })}
            options={[
              { id: "dark", label: "Dark" },
              { id: "light", label: "Light" },
            ]}
          />
        </div>
        <Field label="Time zone" hint={`Now: ${localTime}. Session clocks and daily streaks use this zone.`} className="sm:col-span-2">
          <Select ariaLabel="Time zone" value={zones.includes(profile.timezone) ? profile.timezone : "Europe/London"} onChange={(v) => setProfile({ timezone: v })} options={zones.map((z) => ({ value: z, label: z === "Europe/London" ? "Europe/London (UK, default)" : z.replace(/_/g, " ") }))} />
        </Field>
      </div>
    </Card>
  );
}

/* ---------------- Integrations ---------------- */
const INTEGRATIONS: { key: keyof Omit<Integrations, "demo" | "loaded">; name: string; icon: React.ReactNode; env: string[]; enables: string; without: string }[] = [
  { key: "supabase", name: "Supabase (accounts & sync)", icon: <Database className="h-4 w-4" />, env: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"], enables: "Email sign-in and cloud backup of your progress across devices.", without: "Everything works; data stays in this browser. Use Export to back it up." },
  { key: "ai", name: "AI mentor", icon: <Bot className="h-4 w-4" />, env: ["ANTHROPIC_API_KEY"], enables: "Conversational mentor and AI-generated study material from videos.", without: "The mentor gives offline, rule-based answers from the course content." },
  { key: "youtube", name: "YouTube Data API", icon: <PlaySquare className="h-4 w-4" />, env: ["YOUTUBE_API_KEY"], enables: "Video durations, publish dates and channel search.", without: "Pasted links still import the title and creator via YouTube's public oEmbed endpoint." },
  { key: "marketData", name: "Public market data", icon: <CandlestickChart className="h-4 w-4" />, env: ["ENABLE_PUBLIC_MARKET_DATA"], enables: "Real historical crypto OHLC for replay and backtesting (no key needed).", without: "Charts use clearly labelled synthetic data." },
  { key: "calendar", name: "Economic calendar", icon: <CalendarClock className="h-4 w-4" />, env: ["FINNHUB_API_KEY"], enables: "Live scheduled releases for the next 7 days (the endpoint may need a paid Finnhub plan).", without: "Session clocks work; the calendar shows an illustrative guide to event types, not live dates." },
];

function IntegrationsCard({ integ }: { integ: Integrations }) {
  return (
    <Card title="Integrations" subtitle="Server-side status. Keys are never sent to your browser." glow="electric" action={integ.loaded ? <Badge tone={integ.demo ? "amber" : "emerald"}>{integ.demo ? "Demonstration mode" : "Connected"}</Badge> : null}>
      {!integ.loaded ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : (
        <ul className="space-y-2">
          {INTEGRATIONS.map((i) => {
            const on = integ[i.key];
            return (
              <li key={i.key} className="rounded-xl border border-line bg-panel-2/50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className={on ? "text-emerald" : "text-faint"}>{i.icon}</span>
                    {i.name}
                  </div>
                  {on ? (
                    <Badge tone="emerald">
                      <CheckCircle2 className="h-3 w-3" /> Configured
                    </Badge>
                  ) : (
                    <Badge tone="muted">
                      <XCircle className="h-3 w-3" /> Not configured
                    </Badge>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{on ? i.enables : i.without}</p>
                {!on && (
                  <p className="mt-1 text-[11px] text-faint">
                    To enable, set{" "}
                    {i.env.map((e, j) => (
                      <span key={e}>
                        {j > 0 && " and "}
                        <code className="break-all rounded bg-panel px-1 py-0.5 font-mono text-[10px] text-ink">{i.key === "marketData" ? `${e}=true` : e}</code>
                      </span>
                    ))}{" "}
                    in the server environment, then restart. {i.enables}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* ---------------- Data ---------------- */
function counts(s: AppState) {
  return [
    { k: "Trades", v: s.journal?.length ?? 0 },
    { k: "Notes", v: s.notes?.length ?? 0 },
    { k: "Videos", v: s.videos?.length ?? 0 },
    { k: "Mistakes", v: s.mistakes?.length ?? 0 },
    { k: "Events", v: s.activity?.length ?? 0 },
    { k: "Backtests", v: s.backtests?.length ?? 0 },
    { k: "XP", v: s.xp ?? 0 },
  ];
}

function DataCard({ cloud }: { cloud: boolean }) {
  const importState = useStore((s) => s.importState);
  const resetAll = useStore((s) => s.resetAll);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ state: AppState; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!cloud) return;
    getSupabase().then(async (sb) => {
      if (!sb) return;
      const { data } = await sb.auth.getSession();
      setSignedIn(!!data.session);
    });
  }, [cloud, delOpen]);

  const exportJson = () => {
    const data = snapshot();
    const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString(), app: "TradeMaster AI" }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trademaster-ai-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDone("Export downloaded.");
  };

  /** Phones: open the system Share sheet (AirDrop, WhatsApp, email, Drive…). Computers: download the file. */
  const sendToDevice = async () => {
    setError(null);
    const name = `trademaster-progress-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify({ ...snapshot(), exportedAt: new Date().toISOString(), app: "TradeMaster AI" })], name, { type: "application/json" });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "My TradeMaster progress", text: "Open TradeMaster on your other device → Settings → Import progress, and choose this file." });
        setDone("Sent. On your other device: Settings → Import progress → choose the file.");
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    exportJson();
    setDone("Progress file downloaded. Send it to your other device (email, AirDrop, Drive), then use Import progress there.");
  };

  const onFile = async (f: File | undefined) => {
    setError(null);
    setDone(null);
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) return setError("That file is larger than 50 MB and is unlikely to be a TradeMaster export.");
    try {
      const parsed = JSON.parse(await f.text()) as unknown;
      const v = validateAppState(parsed);
      if (!v.ok) return setError(v.error);
      setPending({ state: v.state, name: f.name });
    } catch {
      setError("The file is not valid JSON.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const doDelete = async () => {
    setDeleting(true);
    setError(null);
    stopAutoSync();
    if (cloud && signedIn) {
      const r = await deleteCloudData();
      if (!r.ok) {
        setDeleting(false);
        setError(`Cloud deletion failed: ${r.error}. Local data has not been deleted.`);
        setDelOpen(false);
        return;
      }
    }
    resetAll();
    setDeleting(false);
    setDelOpen(false);
    setTyped("");
    setDone(cloud && signedIn ? "All local and cloud data deleted. Auto-sync is off." : "All local data deleted.");
  };

  useStore(); // re-render the counts when data changes
  const current = snapshot();
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Database className="h-4 w-4 text-electric" /> Your data
        </span>
      }
      subtitle="Stored in this browser's local storage. Export regularly if you are not using cloud sync."
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
        {counts(current).map((c) => (
          <div key={c.k} className="rounded-lg bg-panel-2 px-2 py-2 text-center">
            <div className="font-display text-base font-semibold tabular-nums">{c.v.toLocaleString("en-GB")}</div>
            <div className="truncate text-[10px] text-faint">{c.k}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Button variant="primary" onClick={sendToDevice}>
          <Share2 className="h-4 w-4" /> Send to my other device
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" /> Import progress
        </Button>
        <Button variant="secondary" onClick={exportJson}>
          <Download className="h-4 w-4" /> Download backup
        </Button>
        <Button variant="danger" onClick={() => setDelOpen(true)}>
          <Trash2 className="h-4 w-4" /> Delete all my data
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json,text/plain" className="sr-only" aria-label="Choose a JSON export to import" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      <div aria-live="polite" className="mt-3 space-y-2">
        {error && (
          <Notice tone="bear" icon={<AlertTriangle className="h-4 w-4" />}>
            {error}
          </Notice>
        )}
        {done && (
          <Notice tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />}>
            {done}
          </Notice>
        )}
      </div>

      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        title="Replace your data with this import?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!pending) return;
                importState(pending.state);
                setDone(`Imported ${pending.name}.`);
                setPending(null);
              }}
            >
              Overwrite and import
            </Button>
          </>
        }
      >
        {pending && (
          <div className="space-y-3 text-sm">
            <p className="text-muted">
              <span className="font-medium text-ink">{pending.name}</span> will replace everything currently in this browser. Export first if you might want it back.
            </p>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-faint">
                  <th className="pb-1 text-left font-medium">Item</th>
                  <th className="pb-1 text-right font-medium">Current</th>
                  <th className="pb-1 text-right font-medium">Import</th>
                </tr>
              </thead>
              <tbody>
                {counts(current).map((c, i) => (
                  <tr key={c.k} className="border-t border-line/70">
                    <td className="py-1.5 text-muted">{c.k}</td>
                    <td className="py-1.5 text-right tabular-nums">{c.v}</td>
                    <td className="py-1.5 text-right font-medium tabular-nums">{counts(pending.state)[i].v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <Modal
        open={delOpen}
        onClose={() => {
          setDelOpen(false);
          setTyped("");
        }}
        title="Delete all my data"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDelOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={typed !== "DELETE"} loading={deleting} onClick={doDelete}>
              <Trash2 className="h-4 w-4" /> Delete permanently
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-muted">
          <p>
            This permanently erases your progress, journal, notes, videos, mistakes and trading plan from this browser
            {cloud && signedIn ? <strong className="text-ink">, and your cloud copy in Supabase</strong> : null}. It cannot be undone.
          </p>
          <Field label={<>Type <span className="font-mono text-ink">DELETE</span> to confirm</>}>
            <input className="input font-mono" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          </Field>
        </div>
      </Modal>
    </Card>
  );
}

/* ---------------- Cloud sync ---------------- */
function CloudCard({ integ }: { integ: Integrations }) {
  const configured = integ.supabase && supabaseConfigured();
  if (!integ.loaded)
    return (
      <Card title="Cloud sync">
        <Skeleton className="h-24" />
      </Card>
    );
  if (!configured)
    return (
      <section id="cloud" className="scroll-mt-20">
        <Card
          title={
            <span className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-faint" /> Cloud sync
            </span>
          }
          subtitle="Not available on this deployment"
        >
          <Notice tone="amber" title="Supabase not configured">
            {integ.supabase && !supabaseConfigured()
              ? "The server reports Supabase settings, but this browser bundle was built without them. Restart the dev server or rebuild so the NEXT_PUBLIC_ variables are included."
              : "Sign-in and cloud backup need NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, plus the table from supabase/schema.sql. Until then your data lives only in this browser; use Export JSON to back it up."}
          </Notice>
        </Card>
      </section>
    );
  return <CloudSync />;
}

function CloudSync() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "bear" | "emerald" | "amber"; text: string } | null>(null);
  const [auto, setAuto] = useState(false);
  const [st, setSt] = useState<SyncStatus>(syncStatus.get());
  const [conflict, setConflict] = useState<string | null>(null);
  const [pullConfirm, setPullConfirm] = useState<{ state: AppState; updatedAt: string } | null>(null);

  useEffect(() => syncStatus.on(setSt), []);
  useEffect(() => {
    setAuto(autoSyncPreference());
    let unsub: (() => void) | undefined;
    getSupabase().then(async (sb) => {
      if (!sb) return setReady(true);
      const { data } = await sb.auth.getSession();
      setUser(data.session?.user ?? null);
      setReady(true);
      if (data.session && autoSyncPreference()) startAutoSync();
      const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
      unsub = () => sub.subscription.unsubscribe();
    });
    return () => unsub?.();
  }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const sb = await getSupabase();
    if (!sb) return;
    setBusy("send");
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}${BASE}/auth/callback` } });
    setBusy(null);
    if (error) setMsg({ tone: "bear", text: error.message });
    else setSent(true);
  };

  const signOut = async () => {
    const sb = await getSupabase();
    stopAutoSync();
    setAuto(false);
    await sb?.auth.signOut();
    setMsg({ tone: "emerald", text: "Signed out. Your local data is unchanged." });
  };

  const push = async (force = false) => {
    setBusy("push");
    setMsg(null);
    const r = await pushState({ force });
    setBusy(null);
    if (r.ok) {
      setConflict(null);
      setMsg({ tone: "emerald", text: "Your data was pushed to the cloud." });
    } else if ("conflict" in r && r.conflict) setConflict(r.cloudUpdatedAt);
    else setMsg({ tone: "bear", text: "error" in r ? r.error : "Push failed." });
  };

  const pull = async () => {
    setBusy("pull");
    setMsg(null);
    const r = await pullState();
    setBusy(null);
    if (r.ok) setPullConfirm({ state: r.state, updatedAt: r.updatedAt });
    else setMsg({ tone: r.empty ? "amber" : "bear", text: r.error });
  };

  const last = lastSeenCloudVersion();

  return (
    <section id="cloud" className="scroll-mt-20">
      <Card
        title={
          <span className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-violet" /> Cloud sync
          </span>
        }
        subtitle="Supabase · your whole progress snapshot, protected by row-level security"
        glow="violet"
        action={user ? <Badge tone="emerald">Signed in</Badge> : ready ? <Badge tone="muted">Signed out</Badge> : null}
      >
        {!ready ? (
          <Skeleton className="h-24" />
        ) : !user ? (
          sent ? (
            <Notice tone="emerald" icon={<Mail className="h-4 w-4" />} title="Check your email">
              We sent a sign-in link to <span className="text-ink">{email}</span>. Open it in this browser to finish signing in.{" "}
              <button className="underline underline-offset-2 hover:text-ink" onClick={() => setSent(false)}>
                Use a different email
              </button>
            </Notice>
          ) : (
            <form onSubmit={send} className="space-y-3">
              <Field label="Email address" hint="We email you a one-time magic link. No password.">
                <input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
              </Field>
              <Button type="submit" variant="primary" loading={busy === "send"} disabled={!email.includes("@")}>
                <Mail className="h-4 w-4" /> Send magic link
              </Button>
            </form>
          )
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel-2/50 px-3 py-2.5">
              <div className="min-w-0">
                <div className="label">Signed in as</div>
                <div className="truncate text-sm font-medium">{user.email}</div>
              </div>
              <Button size="sm" variant="ghost" onClick={signOut}>
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => push(false)} loading={busy === "push"}>
                <CloudUpload className="h-4 w-4" /> Push to cloud
              </Button>
              <Button variant="secondary" onClick={pull} loading={busy === "pull"}>
                <CloudDownload className="h-4 w-4" /> Pull from cloud
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Toggle
                checked={auto}
                onChange={(v) => {
                  setAuto(v);
                  if (v) startAutoSync();
                  else stopAutoSync();
                }}
                label="Auto-sync (push 5 s after changes)"
              />
            </div>
            <div className="text-[11px] leading-relaxed text-faint" aria-live="polite">
              {st.state === "syncing" ? st.message : st.state === "error" ? <span className="text-bear">Last sync failed: {st.message}</span> : st.state === "conflict" ? <span className="text-amber">Auto-sync paused: {st.message}</span> : last ? `Cloud version last seen on this device: ${new Date(last).toLocaleString("en-GB")}` : "This device has not synced yet."}
              <br />
              Auto-sync runs while the app is open in this tab. If the cloud has newer data from another device, pushes pause and ask you first.
            </div>
          </div>
        )}
        {msg && (
          <div className="mt-3">
            <Notice tone={msg.tone}>{msg.text}</Notice>
          </div>
        )}
      </Card>

      <Modal
        open={!!conflict}
        onClose={() => setConflict(null)}
        title="Cloud has newer data"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConflict(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setConflict(null);
                pull();
              }}
            >
              <CloudDownload className="h-4 w-4" /> Review cloud copy
            </Button>
            <Button variant="danger" onClick={() => push(true)} loading={busy === "push"}>
              Overwrite cloud
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          The cloud copy was updated {conflict ? <strong className="text-ink">{new Date(conflict).toLocaleString("en-GB")}</strong> : null}, after this device last synced (probably from another device). Pushing now would replace it with this browser&apos;s data. Sync uses last-write-wins: nothing is merged.
        </p>
      </Modal>

      <Modal
        open={!!pullConfirm}
        onClose={() => setPullConfirm(null)}
        title="Replace local data with the cloud copy?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPullConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!pullConfirm) return;
                applyPulledState(pullConfirm.state, pullConfirm.updatedAt);
                setPullConfirm(null);
                setMsg({ tone: "emerald", text: "Cloud data loaded into this browser." });
              }}
            >
              Replace local data
            </Button>
          </>
        }
      >
        {pullConfirm && (
          <div className="space-y-3 text-sm text-muted">
            <p>
              Cloud copy saved <strong className="text-ink">{new Date(pullConfirm.updatedAt).toLocaleString("en-GB")}</strong>. Everything in this browser will be replaced.
            </p>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-faint">
                  <th className="pb-1 text-left font-medium">Item</th>
                  <th className="pb-1 text-right font-medium">This browser</th>
                  <th className="pb-1 text-right font-medium">Cloud</th>
                </tr>
              </thead>
              <tbody>
                {counts(snapshot()).map((c, i) => (
                  <tr key={c.k} className="border-t border-line/70">
                    <td className="py-1.5">{c.k}</td>
                    <td className="py-1.5 text-right tabular-nums">{c.v}</td>
                    <td className="py-1.5 text-right font-medium tabular-nums text-ink">{counts(pullConfirm.state)[i].v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </section>
  );
}
