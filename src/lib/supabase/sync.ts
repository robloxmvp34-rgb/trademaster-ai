"use client";

import { initialState, snapshot, useStore } from "@/store";
import type { AppState } from "@/store/types";
import { getSupabase, supabaseConfigured } from "./client";

/**
 * Whole-state cloud sync to the `user_state` table (see supabase/schema.sql).
 * Strategy: last-write-wins, but a push first checks the cloud row's `updated_at` against the
 * version this device last saw, and reports a conflict instead of overwriting newer cloud data.
 */

const LAST_KEY = "tm-cloud-last-seen"; // cloud updated_at this device last pushed/pulled
const AUTO_KEY = "tm-cloud-autosync";
const TABLE = "user_state";
const OPTIONAL_TABLES = ["journal_trades", "quiz_attempts", "notes"]; // normalised tables, if created

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* storage unavailable */
    }
  },
};

export type SyncStatus = { state: "idle" | "syncing" | "ok" | "conflict" | "error" | "off"; at?: string; message?: string };
let status: SyncStatus = { state: "idle" };
const listeners = new Set<(s: SyncStatus) => void>();
function setStatus(s: SyncStatus) {
  status = s;
  listeners.forEach((l) => l(s));
}
export const syncStatus = {
  get: () => status,
  on(l: (s: SyncStatus) => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export const lastSeenCloudVersion = () => ls.get(LAST_KEY);

async function currentUser() {
  const sb = await getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.user ? { sb, user: data.session.user } : null;
}

export async function fetchCloudMeta(): Promise<{ updatedAt: string } | null> {
  const ctx = await currentUser();
  if (!ctx) return null;
  const { data, error } = await ctx.sb.from(TABLE).select("updated_at").eq("user_id", ctx.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { updatedAt: data.updated_at as string } : null;
}

export type PushResult = { ok: true; updatedAt: string } | { ok: false; conflict: true; cloudUpdatedAt: string } | { ok: false; conflict?: false; error: string };

export async function pushState(opts: { force?: boolean } = {}): Promise<PushResult> {
  const ctx = await currentUser();
  if (!ctx) return { ok: false, error: "Not signed in." };
  setStatus({ state: "syncing", message: "Pushing to cloud…" });
  try {
    if (!opts.force) {
      const meta = await fetchCloudMeta();
      const seen = ls.get(LAST_KEY);
      // Cloud has a version this device has never seen (or a newer one): don't overwrite silently.
      if (meta && (!seen || new Date(meta.updatedAt).getTime() > new Date(seen).getTime() + 1)) {
        setStatus({ state: "conflict", at: new Date().toISOString(), message: `Cloud data was updated ${new Date(meta.updatedAt).toLocaleString("en-GB")}, after this device last synced.` });
        return { ok: false, conflict: true, cloudUpdatedAt: meta.updatedAt };
      }
    }
    const { data, error } = await ctx.sb
      .from(TABLE)
      .upsert({ user_id: ctx.user.id, state: snapshot(), updated_at: new Date().toISOString() }, { onConflict: "user_id" })
      .select("updated_at")
      .single();
    if (error) throw new Error(error.message);
    const at = data.updated_at as string;
    ls.set(LAST_KEY, at);
    setStatus({ state: "ok", at, message: "Pushed to cloud" });
    return { ok: true, updatedAt: at };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Push failed";
    setStatus({ state: "error", at: new Date().toISOString(), message: msg });
    return { ok: false, error: msg };
  }
}

export type PullResult = { ok: true; state: AppState; updatedAt: string } | { ok: false; empty?: boolean; error: string };

/** Downloads the cloud snapshot. Does NOT apply it; call applyPulledState after confirming. */
export async function pullState(): Promise<PullResult> {
  const ctx = await currentUser();
  if (!ctx) return { ok: false, error: "Not signed in." };
  setStatus({ state: "syncing", message: "Pulling from cloud…" });
  const { data, error } = await ctx.sb.from(TABLE).select("state, updated_at").eq("user_id", ctx.user.id).maybeSingle();
  if (error) {
    setStatus({ state: "error", at: new Date().toISOString(), message: error.message });
    return { ok: false, error: error.message };
  }
  if (!data) {
    setStatus({ state: "idle" });
    return { ok: false, empty: true, error: "There is no cloud copy yet. Push from this device first." };
  }
  const v = validateAppState(data.state);
  if (!v.ok) {
    setStatus({ state: "error", at: new Date().toISOString(), message: v.error });
    return { ok: false, error: v.error };
  }
  setStatus({ state: "idle" });
  return { ok: true, state: v.state, updatedAt: data.updated_at as string };
}

export function applyPulledState(state: AppState, updatedAt: string) {
  suppressNext = true;
  useStore.getState().importState(state);
  ls.set(LAST_KEY, updatedAt);
  setStatus({ state: "ok", at: updatedAt, message: "Pulled from cloud" });
}

export async function deleteCloudData(): Promise<{ ok: boolean; error?: string }> {
  const ctx = await currentUser();
  if (!ctx) return { ok: true };
  const { error } = await ctx.sb.from(TABLE).delete().eq("user_id", ctx.user.id);
  for (const t of OPTIONAL_TABLES) {
    // These tables are optional; ignore "relation does not exist" style errors.
    await ctx.sb.from(t).delete().eq("user_id", ctx.user.id).then(
      () => undefined,
      () => undefined,
    );
  }
  ls.set(LAST_KEY, null);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/* ---------------- Validation ---------------- */
const ARRAY_KEYS: (keyof AppState)[] = ["activity", "mistakes", "journal", "backtests", "notes", "videos", "channels", "favouriteStrategies", "practice", "exams", "mentor"];
const OBJECT_KEYS: (keyof AppState)[] = ["profile", "plan", "concepts", "srs", "achievements", "studyLog", "checklistOverrides"];

/** Minimal shape check for imported or downloaded state. */
export function validateAppState(x: unknown): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!x || typeof x !== "object" || Array.isArray(x)) return { ok: false, error: "The file is not a TradeMaster AI data object." };
  const o = x as Record<string, unknown>;
  if (typeof o.version !== "number") return { ok: false, error: "Missing 'version' number." };
  for (const k of OBJECT_KEYS) if (k in o && (typeof o[k] !== "object" || o[k] === null || Array.isArray(o[k]))) return { ok: false, error: `'${k}' should be an object.` };
  for (const k of ARRAY_KEYS) if (k in o && !Array.isArray(o[k])) return { ok: false, error: `'${k}' should be a list.` };
  if (!o.profile || !o.plan) return { ok: false, error: "Missing 'profile' or 'plan'." };
  if ("xp" in o && typeof o.xp !== "number") return { ok: false, error: "'xp' should be a number." };
  const base = initialState();
  // Fill nested defaults so older exports don't leave holes.
  const state = { ...base, ...o, profile: { ...base.profile, ...(o.profile as object) }, plan: { ...base.plan, ...(o.plan as object) } } as AppState;
  const known = Object.keys(base);
  for (const k of Object.keys(state)) if (!known.includes(k)) delete (state as unknown as Record<string, unknown>)[k];
  return { ok: true, state };
}

/* ---------------- Auto-sync ---------------- */
let unsub: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let suppressNext = false;
const PERSISTED = Object.keys(initialState()) as (keyof AppState)[];

export const autoSyncPreference = () => ls.get(AUTO_KEY) === "1";

/** Starts a debounced (5 s) push after any change to persisted data. Safe to call repeatedly. */
export function startAutoSync() {
  ls.set(AUTO_KEY, "1");
  if (unsub || !supabaseConfigured()) return;
  unsub = useStore.subscribe((s, prev) => {
    if (!PERSISTED.some((k) => s[k] !== prev[k])) return;
    if (suppressNext) {
      suppressNext = false;
      return;
    }
    if (status.state === "conflict") return; // wait for the user to resolve
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      timer = null;
      if (await currentUser()) await pushState();
    }, 5000);
  });
}

export function stopAutoSync() {
  ls.set(AUTO_KEY, null);
  unsub?.();
  unsub = null;
  if (timer) clearTimeout(timer);
  timer = null;
}

/** Call once on app start (e.g. from the Shell) to resume auto-sync on every page. */
export function initCloudSync() {
  if (typeof window !== "undefined" && supabaseConfigured() && autoSyncPreference()) startAutoSync();
}
