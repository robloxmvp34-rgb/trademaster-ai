import { NextRequest, NextResponse } from "next/server";
import { isoDuration } from "@/lib/youtube";

export const dynamic = "force-dynamic";

/** Live YouTube search via the official Data API. Requires YOUTUBE_API_KEY; never scrapes. */
export async function GET(req: NextRequest) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return NextResponse.json({ ok: false, configured: false, error: "YouTube Data API not configured (set YOUTUBE_API_KEY)." }, { status: 503 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  if (!q.trim()) return NextResponse.json({ ok: false, error: "Empty query." }, { status: 400 });
  try {
    const s = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=12&safeSearch=strict&relevanceLanguage=en&q=${encodeURIComponent(q)}&key=${key}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10000) });
    const sj = await s.json();
    if (!s.ok) throw new Error(sj.error?.message ?? `YouTube API ${s.status}`);
    const ids = (sj.items ?? []).map((i: { id: { videoId: string } }) => i.id.videoId).filter(Boolean);
    if (!ids.length) return NextResponse.json({ ok: true, items: [] });
    const v = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${ids.join(",")}&key=${key}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10000) });
    const vj = await v.json();
    const items = (vj.items ?? []).map((x: { id: string; snippet: { title: string; channelTitle: string; publishedAt: string; thumbnails?: { medium?: { url: string } } }; contentDetails?: { duration?: string } }) => ({ id: x.id, title: x.snippet.title, channel: x.snippet.channelTitle, publishedAt: x.snippet.publishedAt, thumbnail: x.snippet.thumbnails?.medium?.url, durationSec: isoDuration(x.contentDetails?.duration) }));
    return NextResponse.json({ ok: true, items });
  } catch (e) {
    return NextResponse.json({ ok: false, configured: true, error: (e as Error).message }, { status: 502 });
  }
}
