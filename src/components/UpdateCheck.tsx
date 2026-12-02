"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { BASE, STATIC_HOSTING } from "@/lib/base";
import { flushSave } from "@/store";

const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";

/**
 * Keeps installed/home-screen copies up to date. Phones often resume a web app from memory
 * for days without reloading, so fixes never arrive. We compare this bundle's build id with
 * /version.json whenever the app opens or comes back to the foreground:
 *  - on resume or at start-up → reload straight away (nothing is lost; progress is saved first);
 *  - while in use → show a small "Update" bar so we never interrupt the learner.
 */
export function UpdateCheck() {
  const [available, setAvailable] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!STATIC_HOSTING || BUILD_ID === "dev") return;
    const reload = () => {
      flushSave();
      try {
        sessionStorage.setItem("tm-reloaded-for", String(Date.now()));
      } catch {
        /* ignore */
      }
      location.reload();
    };
    const check = async (auto: boolean) => {
      if (busy.current) return;
      busy.current = true;
      try {
        const r = await fetch(`${BASE}/version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) return;
        const { id } = (await r.json()) as { id?: string };
        if (!id || id === BUILD_ID) return;
        // avoid reload loops if the CDN is still serving an older page for a few minutes
        let recently = false;
        try {
          recently = Date.now() - Number(sessionStorage.getItem("tm-reloaded-for") ?? 0) < 120_000;
        } catch {
          /* ignore */
        }
        if (auto && !recently) reload();
        else setAvailable(true);
      } catch {
        /* offline: try again later */
      } finally {
        busy.current = false;
      }
    };
    check(true);
    const onVis = () => document.visibilityState === "visible" && check(true);
    document.addEventListener("visibilitychange", onVis);
    const iv = setInterval(() => check(false), 20 * 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(iv);
    };
  }, []);

  if (!available) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-[85] flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        onClick={() => {
          flushSave();
          location.reload();
        }}
        className="flex items-center gap-2 rounded-full border border-emerald/40 bg-panel px-4 py-2.5 text-sm font-medium text-emerald shadow-2xl"
      >
        <RefreshCw className="h-4 w-4" /> New version available · tap to update
      </button>
    </div>
  );
}
