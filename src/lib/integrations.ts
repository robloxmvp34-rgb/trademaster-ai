"use client";

import { useEffect, useState } from "react";

export interface Integrations {
  supabase: boolean;
  ai: boolean;
  youtube: boolean;
  marketData: boolean;
  calendar: boolean;
  demo: boolean;
  loaded: boolean;
}

const fallback: Integrations = { supabase: false, ai: false, youtube: false, marketData: false, calendar: false, demo: true, loaded: false };
let cache: Integrations | null = null;
let inflight: Promise<Integrations> | null = null;

function load() {
  inflight ??= fetch("/api/status")
    .then((r) => r.json())
    .then((j) => (cache = { ...j, demo: !j.supabase && !j.ai && !j.youtube, loaded: true }) as Integrations)
    .catch(() => (cache = { ...fallback, loaded: true }));
  return inflight;
}

export function useIntegrations(): Integrations {
  const [s, setS] = useState<Integrations>(cache ?? fallback);
  useEffect(() => {
    if (!cache) load().then(setS);
  }, []);
  return s;
}
