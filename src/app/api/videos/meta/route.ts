import { NextRequest, NextResponse } from "next/server";
import { isoDuration, parseYouTubeId } from "@/lib/youtube";

export const dynamic = "force-dynamic";

/** Permitted metadata only: YouTube Data API (when configured) or YouTube's public oEmbed endpoint. */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url") ?? "";
  const id = parseYouTubeId(raw);
  if (!id) return NextResponse.json({ ok: false, error: "That doesn't look like a YouTube video link." }, { status: 400 });
  const key = process.env.YOUTUBE_API_KEY;
  try {
    if (key) {
      const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${id}&key=${key}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      const j = await r.json();
      const v = j.items?.[0];
      if (!r.ok) throw new Error(j.error?.message ?? `YouTube API ${r.status}`);
      if (!v) return NextResponse.json({ ok: false, error: "Video not found or not public." }, { status: 404 });
      return NextResponse.json({ ok: true, source: "youtube-api", id, title: v.snippet.title, channel: v.snippet.channelTitle, publishedAt: v.snippet.publishedAt, durationSec: isoDuration(v.contentDetails?.duration), thumbnail: v.snippet.thumbnails?.medium?.url, description: (v.snippet.description ?? "").slice(0, 2000) });
    }
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!r.ok) return NextResponse.json({ ok: false, error: r.status === 401 || r.status === 403 ? "This video doesn't allow embedding/metadata access." : "Video not found or not public." }, { status: 404 });
    const j = await r.json();
    return NextResponse.json({ ok: true, source: "oembed", id, title: j.title, channel: j.author_name, thumbnail: j.thumbnail_url });
  } catch (e) {
    return NextResponse.json({ ok: false, id, error: `Metadata lookup failed: ${(e as Error).message}. You can still add the video with a manual title.` }, { status: 502 });
  }
}
