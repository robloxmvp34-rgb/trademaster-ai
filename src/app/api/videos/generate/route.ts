import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { aiClient, AI_MODEL, FALLBACK } from "@/lib/server/ai";
import { CONCEPTS } from "@/lib/content";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "keyLessons", "takeaways", "mistakes", "terms", "timestamps", "conceptIds", "difficulty", "questions"],
  properties: {
    summary: { type: "string" },
    keyLessons: { type: "array", items: { type: "string" } },
    takeaways: { type: "array", items: { type: "string" } },
    mistakes: { type: "array", items: { type: "string" } },
    terms: { type: "array", items: { type: "object", additionalProperties: false, required: ["term", "def"], properties: { term: { type: "string" }, def: { type: "string" } } } },
    timestamps: { type: "array", items: { type: "object", additionalProperties: false, required: ["t", "label"], properties: { t: { type: "string" }, label: { type: "string" } } } },
    conceptIds: { type: "array", items: { type: "string" } },
    difficulty: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] },
    questions: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["prompt", "options", "answer", "explanation"], properties: { prompt: { type: "string" }, options: { type: "array", items: { type: "string" } }, answer: { type: "integer" }, explanation: { type: "string" } } },
    },
  },
} as const;

/** Generates study material ONLY from a transcript the user supplied. No transcript, no summary. */
export async function POST(req: NextRequest) {
  const client = aiClient();
  if (!client) return NextResponse.json({ error: "AI not configured (set ANTHROPIC_API_KEY). Keyword analysis is still available in the browser." }, { status: 503 });
  const { title, channel, transcript } = (await req.json().catch(() => ({}))) as { title?: string; channel?: string; transcript?: string };
  if (!transcript || transcript.trim().length < 300) return NextResponse.json({ error: "A transcript of at least a few paragraphs is required. Summaries are never generated without the video's actual content." }, { status: 400 });
  const text = transcript.slice(0, 400_000);
  try {
    const msg = await client.beta.messages.create({
      model: AI_MODEL,
      max_tokens: 16000,
      ...FALLBACK,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system:
        "You create study material for a trading-education app from a video transcript supplied by the learner. Use ONLY what the transcript says: never add claims, statistics or examples the speaker did not make. If the speaker makes profitability claims, note them neutrally as the speaker's claims, not facts. Timestamps: include them only if the transcript itself contains timestamps; otherwise return an empty array. conceptIds must come from the catalogue provided. Write 5–10 multiple-choice questions (3–4 options, `answer` is the 0-based index) answerable from the transcript, with explanations. British English.",
      messages: [
        {
          role: "user",
          content: `Concept catalogue (id: title):\n${CONCEPTS.map((c) => `${c.id}: ${c.title}`).join("\n")}\n\nVideo: "${title ?? "Untitled"}" by ${channel ?? "unknown"}\n\n<transcript>\n${text}\n</transcript>`,
        },
      ],
    });
    if (msg.stop_reason === "refusal") return NextResponse.json({ error: "The AI declined to process this transcript." }, { status: 422 });
    const block = msg.content.find((b) => b.type === "text");
    if (!block || block.type !== "text") return NextResponse.json({ error: "No content returned." }, { status: 502 });
    const data = JSON.parse(block.text);
    const valid = new Set(CONCEPTS.map((c) => c.id));
    data.conceptIds = (data.conceptIds as string[]).filter((id) => valid.has(id));
    data.questions = (data.questions as { options: string[]; answer: number }[]).filter((q) => q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length);
    return NextResponse.json({ ok: true, model: AI_MODEL, truncated: transcript.length > text.length, ...data });
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? (e.status ?? 502) : 502;
    return NextResponse.json({ error: e instanceof Anthropic.RateLimitError ? "AI rate-limited; try again shortly." : `AI request failed: ${(e as Error).message}` }, { status });
  }
}
