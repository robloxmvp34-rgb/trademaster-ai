"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Lazily created browser Supabase client. Returns null when the public env vars are absent,
 * and only loads @supabase/supabase-js on first use, so nothing here can crash an
 * unconfigured deployment.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

export const supabaseConfigured = () => URL.length > 0 && ANON.length > 0;

let client: SupabaseClient | null = null;
let pending: Promise<SupabaseClient | null> | null = null;

export function getSupabase(): Promise<SupabaseClient | null> {
  if (client) return Promise.resolve(client);
  if (!supabaseConfigured() || typeof window === "undefined") return Promise.resolve(null);
  pending ??= import("@supabase/supabase-js")
    .then(({ createClient }) => {
      client = createClient(URL, ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
      return client;
    })
    .catch((e) => {
      console.error("Supabase client failed to load", e);
      pending = null;
      return null;
    });
  return pending;
}
