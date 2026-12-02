import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { aiClient, AI_MODEL, FALLBACK, MENTOR_SYSTEM } from "@/lib/server/ai";
import { CONCEPTS } from "@/lib/content";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const CATALOGUE = CONCEPTS.map((c) => `${c.id}: ${c.title}`).join("\n");

interface InMsg {
  role: "user" | "assistant";
  content: string;
  image?: string; // data URL
}

function toParam(m: InMsg): Anthropic.Beta.BetaMessageParam {
  if (m.role === "user" && m.image) {
    const match = /^data:(image\/(?:png|jpeg|gif|webp));base64,(.+)$/.exec(m.image);
    if (match)
      return {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: match[1] as "image/png", data: match[2] } },
          { type: "text", text: m.content || "Please analyse this chart educationally." },
        ],
      };
  }
  return { role: m.role, content: m.content };
}

export async function POST(req: NextRequest) {
  const client = aiClient();
  if (!client) return NextResponse.json({ error: "AI mentor not configured. Set ANTHROPIC_API_KEY on the server." }, { status: 503 });
  let body: { messages: InMsg[]; context?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const msgs = (body.messages ?? []).filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-30);
  if (!msgs.length || msgs[0].role !== "user") return NextResponse.json({ error: "Conversation must start with a user message." }, { status: 400 });
  if (JSON.stringify(msgs).length > 8_000_000) return NextResponse.json({ error: "Request too large (images are limited to a few MB)." }, { status: 413 });

  const stream = client.beta.messages.stream({
    model: AI_MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "medium" },
    system: [
      { type: "text", text: `${MENTOR_SYSTEM}\n\nConcept catalogue (id: title):\n${CATALOGUE}`, cache_control: { type: "ephemeral" } },
      { type: "text", text: `Learner context (from their saved progress, generated just now):\n${(body.context ?? "No progress data yet.").slice(0, 12000)}` },
    ],
    messages: msgs.map(toParam),
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      stream.on("text", (t) => controller.enqueue(encoder.encode(t)));
      try {
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode("\n\n_I can't help with that request. Let's keep this educational: try rephrasing it as a learning question._"));
        if (final.stop_reason === "max_tokens") controller.enqueue(encoder.encode("\n\n_(Response truncated: ask me to continue.)_"));
      } catch (e) {
        const msg = e instanceof Anthropic.RateLimitError ? "The AI service is rate-limited right now; please try again shortly." : e instanceof Anthropic.AuthenticationError ? "The server's ANTHROPIC_API_KEY was rejected." : e instanceof Anthropic.APIError ? `AI service error (${e.status}).` : "The AI request failed.";
        controller.enqueue(encoder.encode(`\n\n_${msg}_`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(readable, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Model": AI_MODEL } });
}
