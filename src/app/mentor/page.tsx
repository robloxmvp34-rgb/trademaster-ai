"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bot, Send, ImagePlus, Trash2, User, X, Sparkles, ShieldAlert, Square } from "lucide-react";
import { useStore } from "@/store";
import { api } from "@/lib/base";
import { learnerContext, offlineReply } from "@/lib/engine/mentor";
import { useIntegrations } from "@/lib/integrations";
import { compressImage } from "@/lib/image";
import { Markdown } from "@/components/Markdown";
import { Badge, Button, Notice, PageHeader, Skeleton, cn } from "@/components/ui";

const PROMPTS = [
  "What should I work on this week?",
  "Review my journal and challenge my habits",
  "Explain fair value gaps with a chart example",
  "Quiz me on my weakest concept",
  "Help me write a trading plan for one strategy",
  "Why might a liquidity sweep setup fail?",
  "Compare London breakout vs opening range breakout",
];

function MentorInner() {
  const s = useStore();
  const integ = useIntegrations();
  const params = useSearchParams();
  const [input, setInput] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [s.mentor.length, streaming]);
  useEffect(() => {
    const ask = params.get("ask");
    if (ask && !asked.current && integ.loaded) {
      asked.current = true;
      send(ask);
    }
  }, [params, integ.loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async (text: string) => {
    const content = text.trim();
    if (!content && !image) return;
    if (busy) return;
    const img = image;
    setInput("");
    setImage(null);
    s.addMentorMessage({ role: "user", content: content || "Please analyse this chart.", image: img ?? undefined });
    s.log("mentor", 2);
    if (!integ.ai) {
      setBusy(true);
      setTimeout(() => {
        s.addMentorMessage({ role: "assistant", content: img ? "Chart screenshot analysis needs the AI mentor (set `ANTHROPIC_API_KEY` on the server). In offline mode I can explain concepts, review your journal and plan, and point you to drills.\n\n" + offlineReply(useStore.getState(), content) : offlineReply(useStore.getState(), content), source: "offline" });
        setBusy(false);
      }, 250);
      return;
    }
    setBusy(true);
    setStreaming("");
    const ctl = new AbortController();
    abort.current = ctl;
    let acc = "";
    try {
      // only the last image is sent, to keep requests small
      const history = useStore.getState().mentor.slice(-20);
      const lastImgIdx = history.map((m) => !!m.image).lastIndexOf(true);
      const r = await fetch(api("/api/mentor"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctl.signal,
        body: JSON.stringify({ context: learnerContext(useStore.getState()), messages: history.map((m, i) => ({ role: m.role, content: m.content, image: i === lastImgIdx ? m.image : undefined })) }),
      });
      if (!r.ok || !r.body) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error ?? `Mentor unavailable (${r.status})`);
      }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setStreaming(acc);
      }
      s.addMentorMessage({ role: "assistant", content: acc || "_No response._", source: "ai" });
    } catch (e) {
      if ((e as Error).name === "AbortError") s.addMentorMessage({ role: "assistant", content: (acc || "") + "\n\n_(stopped)_", source: "ai" });
      else s.addMentorMessage({ role: "assistant", content: `_${(e as Error).message}_\n\nFalling back to offline mode:\n\n${offlineReply(useStore.getState(), content)}`, source: "offline" });
    } finally {
      setStreaming(null);
      setBusy(false);
      abort.current = null;
    }
  };

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col">
      <PageHeader
        eyebrow="Personal mentor"
        title="AI Mentor"
        subtitle="Explains concepts, reviews your journal and simulated trades, finds your weak spots and challenges your assumptions. Supportive but demanding. Never a signal service."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={integ.ai ? "emerald" : "amber"}>{integ.ai ? "AI connected" : "Offline mentor"}</Badge>
            {s.mentor.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => confirm("Clear the whole conversation?") && s.clearMentor()}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>
            )}
          </div>
        }
      />
      {!integ.ai && integ.loaded && (
        <div className="mb-3">
          <Notice tone="amber" title="Running in offline mode">
            No AI is configured, so replies are rule-based: they come from the academy content and your own progress data. Set <code className="font-mono">ANTHROPIC_API_KEY</code> on the server for open conversation, personalised quizzes and chart-screenshot analysis.
          </Notice>
        </div>
      )}
      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-5 overflow-y-auto p-4 scrollbar-thin sm:p-6">
          {s.mentor.length === 0 && !streaming && (
            <div className="mx-auto max-w-xl py-8 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-emerald/30 to-electric/30 text-emerald">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold">How can I help you improve today?</h2>
              <p className="mt-1 text-sm text-muted">I can see your progress, mistakes and journal, so ask me anything about your learning.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {PROMPTS.map((p) => (
                  <button key={p} onClick={() => send(p)} className="chip hover:border-faint hover:text-ink">
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
          {s.mentor.map((m) => (
            <Bubble key={m.id} role={m.role} content={m.content} image={m.image} source={m.source} />
          ))}
          {streaming !== null && <Bubble role="assistant" content={streaming || "…"} source="ai" live />}
          {busy && streaming === null && <Bubble role="assistant" content="…" live />}
          <div ref={endRef} />
        </div>
        <div className="border-t border-line p-3">
          {image && (
            <div className="relative mb-2 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="Chart to analyse" className="h-20 rounded-lg border border-line" />
              <button onClick={() => setImage(null)} className="absolute -right-2 -top-2 rounded-full bg-panel p-0.5 text-muted ring-1 ring-line" aria-label="Remove image">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <label className={cn("grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-line text-muted hover:text-ink", !integ.ai && "opacity-50")} title={integ.ai ? "Attach a chart screenshot" : "Screenshot analysis needs the AI mentor"}>
              <ImagePlus className="h-4 w-4" />
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={!integ.ai} onChange={async (e) => e.target.files?.[0] && setImage(await compressImage(e.target.files[0], 1600, 0.85))} />
            </label>
            <textarea
              className="input max-h-40 min-h-[40px] flex-1 resize-none"
              rows={1}
              placeholder="Ask about a concept, your trades, your plan…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
            />
            {busy && abort.current ? (
              <Button size="icon" variant="secondary" onClick={() => abort.current?.abort()} aria-label="Stop">
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button size="icon" variant="primary" onClick={() => send(input)} disabled={busy || (!input.trim() && !image)} aria-label="Send">
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-faint">
            <ShieldAlert className="h-3 w-3" /> Educational guidance only, not financial advice. The mentor explains uncertainty and will not give live trade signals.
          </p>
        </div>
      </div>
    </div>
  );
}

function Bubble({ role, content, image, source, live }: { role: "user" | "assistant"; content: string; image?: string; source?: "ai" | "offline"; live?: boolean }) {
  const me = role === "user";
  return (
    <div className={cn("flex gap-3", me && "flex-row-reverse")}>
      <div className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", me ? "bg-electric/15 text-electric" : "bg-emerald/15 text-emerald")}>{me ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
      <div className={cn("min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed", me ? "bg-electric/10 text-ink" : "bg-panel-2/70 text-muted")}>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Attached chart" className="mb-2 max-h-60 rounded-lg" />
        )}
        {me ? <p className="whitespace-pre-wrap">{content}</p> : <Markdown text={content} />}
        {!me && source && !live && (
          <div className="mt-2 flex items-center gap-1 text-[10px] uppercase tracking-wider text-faint">
            {source === "ai" ? <Sparkles className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
            {source === "ai" ? "AI mentor" : "Offline mentor"}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MentorPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <MentorInner />
    </Suspense>
  );
}
