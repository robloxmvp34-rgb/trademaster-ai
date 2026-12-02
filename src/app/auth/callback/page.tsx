"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button, Card, PageHeader } from "@/components/ui";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";

/** Landing page for the email magic link. The Supabase client exchanges the code in the URL on load. */
export default function AuthCallback() {
  const router = useRouter();
  const [state, setState] = useState<{ kind: "working" | "ok" | "error"; msg: string }>({ kind: "working", msg: "Completing sign-in…" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabaseConfigured()) return setState({ kind: "error", msg: "Cloud accounts are not configured on this deployment." });
      const params = new URLSearchParams(window.location.search + "&" + window.location.hash.replace(/^#/, ""));
      const err = params.get("error_description") || params.get("error");
      if (err) return setState({ kind: "error", msg: err });
      const sb = await getSupabase();
      if (!sb) return setState({ kind: "error", msg: "Could not load the sign-in client." });
      const { data, error } = await sb.auth.getSession();
      if (cancelled) return;
      if (error || !data.session) return setState({ kind: "error", msg: error?.message ?? "The sign-in link is invalid or has expired. Request a new one from Settings, in the same browser." });
      setState({ kind: "ok", msg: `Signed in as ${data.session.user.email ?? "your account"}. Redirecting to Settings…` });
      setTimeout(() => router.replace("/settings#cloud"), 1200);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader eyebrow="Account" title="Signing you in" />
      <Card>
        <div className="flex items-start gap-3" role="status" aria-live="polite">
          {state.kind === "working" && <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-electric" />}
          {state.kind === "ok" && <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald" />}
          {state.kind === "error" && <XCircle className="mt-0.5 h-5 w-5 text-bear" />}
          <p className="text-sm text-muted">{state.msg}</p>
        </div>
        {state.kind === "error" && (
          <Button className="mt-4" variant="secondary" href="/settings">
            Back to Settings
          </Button>
        )}
      </Card>
    </div>
  );
}
