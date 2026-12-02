"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, Search, ExternalLink, PlaySquare, CheckCircle2, Award, Bookmark, Users, Trash2, Sparkles, Link2 } from "lucide-react";
import { useStore } from "@/store";
import { api } from "@/lib/base";
import { CONCEPTS, CONCEPT_MAP } from "@/lib/content";
import { ytSearch } from "@/lib/content/channels";
import { fmtDuration, parseYouTubeId } from "@/lib/youtube";
import { recommendation, weakConcepts, roadmapStatus, ROADMAP_PHASES } from "@/lib/engine/learning";
import { useIntegrations } from "@/lib/integrations";
import { Badge, Button, Card, Empty, Field, Modal, Notice, PageHeader, Select, Tabs, cn } from "@/components/ui";
import type { VideoItem } from "@/store/types";

type Result = { id: string; title: string; channel: string; thumbnail?: string; durationSec?: number; publishedAt?: string };

export default function VideosPage() {
  const s = useStore();
  const integ = useIntegrations();
  const [tab, setTab] = useState<"library" | "discover" | "educators">("library");
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [channel, setChannel] = useState("all");
  const [topic, setTopic] = useState("all");
  const [status, setStatus] = useState("all");
  const [dur, setDur] = useState("all");
  const [sort, setSort] = useState("relevance");

  const rec = recommendation(s);
  const weak = weakConcepts(s).map((w) => w.concept.id);
  const phase = ROADMAP_PHASES[roadmapStatus(s).activePhase];
  const focusIds = new Set([...weak, rec.concept.id, ...(phase?.concepts ?? [])]);
  const relevance = (v: VideoItem) => v.conceptIds.reduce((a, id) => a + (weak.includes(id) ? 3 : id === rec.concept.id ? 2 : focusIds.has(id) ? 1 : 0), 0) - (v.watched ? 2 : 0);

  const daily = useMemo(() => [...s.videos].filter((v) => !v.mastered).sort((a, b) => relevance(b) - relevance(a))[0], [s.videos]); // eslint-disable-line react-hooks/exhaustive-deps
  const dailyTopic = weak.length ? CONCEPT_MAP.get(weak[0])! : rec.concept;

  const list = useMemo(() => {
    const l = s.videos.filter(
      (v) =>
        (!q || `${v.title} ${v.channel} ${v.topics.join(" ")}`.toLowerCase().includes(q.toLowerCase())) &&
        (channel === "all" || v.channel === channel) &&
        (topic === "all" || v.conceptIds.includes(topic)) &&
        (status === "all" || (status === "watched" ? v.watched : status === "mastered" ? v.mastered : status === "saved" ? v.saved : !v.watched)) &&
        (dur === "all" || (v.durationSec !== undefined && (dur === "short" ? v.durationSec < 900 : dur === "medium" ? v.durationSec >= 900 && v.durationSec < 2700 : v.durationSec >= 2700))),
    );
    return l.sort((a, b) => (sort === "relevance" ? relevance(b) - relevance(a) : sort === "recent" ? b.addedAt.localeCompare(a.addedAt) : a.title.localeCompare(b.title)));
  }, [s.videos, q, channel, topic, status, dur, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <PageHeader
        eyebrow="YouTube knowledge hub"
        title="YouTube Hub"
        subtitle="Organise educational videos from traders you choose to learn from, turn them into study pages with notes and questions, and get a daily recommendation based on your weak spots. Educators are listed as sources, not endorsements."
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add video
          </Button>
        }
      />

      {/* video of the day */}
      <Card glow="violet" className="mb-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="label flex items-center gap-1.5 text-violet md:w-36">
            <Sparkles className="h-3.5 w-3.5" /> Today&apos;s video
          </div>
          {daily && relevance(daily) > 0 ? (
            <Link prefetch={false} href={`/videos/watch?id=${daily.id}`} className="flex flex-1 items-center gap-4 rounded-xl p-1 hover:bg-panel-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${daily.id}/mqdefault.jpg`} alt="" className="h-16 w-28 rounded-lg object-cover" />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{daily.title}</div>
                <div className="text-xs text-muted">
                  {daily.channel} · picked because it covers {daily.conceptIds.filter((id) => focusIds.has(id)).map((id) => CONCEPT_MAP.get(id)?.title).slice(0, 2).join(", ")}
                </div>
              </div>
            </Link>
          ) : (
            <div className="flex-1 text-sm text-muted">
              Your focus today is <strong className="text-ink">{dailyTopic.title}</strong>
              {weak.length ? " (your weakest concept)" : " (next in your roadmap)"}. Find a quality explanation, add it here, and it becomes a study page.
              <div className="mt-2 flex flex-wrap gap-2">
                {dailyTopic.videoQueries.map((vq) => (
                  <a key={vq} href={ytSearch(vq)} target="_blank" rel="noopener noreferrer" className="chip hover:text-ink">
                    <Search className="h-3 w-3" /> {vq} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[{ id: "library", label: `My library (${s.videos.length})` }, { id: "discover", label: "Discover" }, { id: "educators", label: `Educators (${s.channels.length})` }]} className="mb-5" />

      {tab === "library" &&
        (s.videos.length === 0 ? (
          <Empty icon={<PlaySquare className="h-8 w-8" />} title="Your video library is empty" body="Paste any YouTube link to import its title and creator. Then add the transcript to generate study material, or use Discover to find videos by topic." action={<Button variant="primary" onClick={() => setAdding(true)}>Add your first video</Button>} />
        ) : (
          <>
            <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <input className="input pl-9" placeholder="Search library…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search videos" />
              </div>
              <Select ariaLabel="Educator" value={channel} onChange={setChannel} options={[{ value: "all", label: "All educators" }, ...[...new Set(s.videos.map((v) => v.channel))].map((c) => ({ value: c, label: c }))]} />
              <Select ariaLabel="Topic" value={topic} onChange={setTopic} options={[{ value: "all", label: "All topics" }, ...CONCEPTS.filter((c) => s.videos.some((v) => v.conceptIds.includes(c.id))).map((c) => ({ value: c.id, label: c.title }))]} />
              <Select ariaLabel="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, { value: "unwatched", label: "Unwatched" }, { value: "watched", label: "Watched" }, { value: "mastered", label: "Mastered" }, { value: "saved", label: "Saved for later" }]} />
              <Select ariaLabel="Duration" value={dur} onChange={setDur} options={[{ value: "all", label: "Any length" }, { value: "short", label: "< 15 min" }, { value: "medium", label: "15–45 min" }, { value: "long", label: "45 min +" }]} />
            </div>
            <div className="mb-3 flex justify-end">
              <Tabs size="sm" value={sort} onChange={setSort} tabs={[{ id: "relevance", label: "Relevant to my progress" }, { id: "recent", label: "Recently added" }, { id: "title", label: "A–Z" }]} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((v) => (
                <Link prefetch={false} key={v.id} href={`/videos/watch?id=${v.id}`} className="card card-hover group overflow-hidden">
                  <div className="relative aspect-video bg-panel-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100" loading="lazy" />
                    {v.durationSec !== undefined && <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] text-white">{fmtDuration(v.durationSec)}</span>}
                    <div className="absolute left-2 top-2 flex gap-1">
                      {v.mastered && (
                        <Badge tone="emerald">
                          <Award className="h-3 w-3" /> Mastered
                        </Badge>
                      )}
                      {!v.mastered && v.watched && (
                        <Badge tone="electric">
                          <CheckCircle2 className="h-3 w-3" /> Watched
                        </Badge>
                      )}
                      {v.saved && (
                        <Badge tone="amber">
                          <Bookmark className="h-3 w-3" />
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="p-3.5">
                    <div className="line-clamp-2 text-sm font-medium">{v.title}</div>
                    <div className="mt-1 text-xs text-muted">{v.channel}</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {v.conceptIds.slice(0, 3).map((id) => (
                        <Badge key={id} tone={weak.includes(id) ? "amber" : "muted"}>
                          {CONCEPT_MAP.get(id)?.title}
                        </Badge>
                      ))}
                      {v.material && <Badge tone="violet">Study page</Badge>}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            {list.length === 0 && <p className="py-8 text-center text-sm text-muted">No videos match these filters.</p>}
          </>
        ))}

      {tab === "discover" && <Discover youtube={integ.youtube} />}
      {tab === "educators" && <Educators />}
      <AddVideo open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function Discover({ youtube }: { youtube: boolean }) {
  const s = useStore();
  const [concept, setConcept] = useState(recommendation(s).concept.id);
  const [results, setResults] = useState<Result[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const c = CONCEPT_MAP.get(concept)!;
  const search = async (query: string) => {
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(api(`/api/videos/search?q=${encodeURIComponent(query)}`)).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      setResults(r.items);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const add = (r: Result) => {
    s.upsertVideo({ id: r.id, title: r.title, channel: r.channel, url: `https://www.youtube.com/watch?v=${r.id}`, thumbnail: r.thumbnail, durationSec: r.durationSec, publishedAt: r.publishedAt, metadataSource: "youtube-api", topics: [c.title], conceptIds: [c.id], addedAt: new Date().toISOString(), watched: false, mastered: false, saved: true, notes: "" });
  };
  return (
    <div className="space-y-4">
      {!youtube && (
        <Notice tone="electric" title="Live YouTube search is not configured">
          Set <code className="font-mono">YOUTUBE_API_KEY</code> on the server to search YouTube from inside the app. Until then, these topic links open a focused YouTube search, and nothing is fabricated. Add any video you like with “Add video”.
        </Notice>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select ariaLabel="Concept" className="sm:max-w-xs" value={concept} onChange={(v) => (setConcept(v), setResults(null))} options={CONCEPTS.map((x) => ({ value: x.id, label: `L${x.level} · ${x.title}` }))} />
        {youtube && (
          <div className="flex flex-1 gap-2">
            <input className="input" placeholder="Custom search…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && q && search(q)} />
            <Button onClick={() => q && search(q)} loading={loading}>
              Search
            </Button>
          </div>
        )}
      </div>
      <Card title={`Suggested searches: ${c.title}`} subtitle="Prioritise clear explanations of process and risk over views, hype or promises of income.">
        <div className="flex flex-wrap gap-2">
          {c.videoQueries.map((vq) =>
            youtube ? (
              <button key={vq} className="chip hover:text-ink" onClick={() => search(vq)}>
                <Search className="h-3 w-3" /> {vq}
              </button>
            ) : (
              <a key={vq} href={ytSearch(vq)} target="_blank" rel="noopener noreferrer" className="chip hover:text-ink">
                <Search className="h-3 w-3" /> {vq} <ExternalLink className="h-3 w-3" />
              </a>
            ),
          )}
          {s.channels.slice(0, 6).map((ch) => (
            <a key={ch.id} href={ytSearch(`${ch.name} ${c.title}`)} target="_blank" rel="noopener noreferrer" className="chip hover:text-ink">
              <Users className="h-3 w-3" /> {ch.name}: {c.title} <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </Card>
      {err && <Notice tone="amber">{err}</Notice>}
      {results && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((r) => {
            const have = s.videos.some((v) => v.id === r.id);
            return (
              <div key={r.id} className="card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.thumbnail ?? `https://i.ytimg.com/vi/${r.id}/mqdefault.jpg`} alt="" className="aspect-video w-full object-cover" />
                <div className="p-3.5">
                  <div className="line-clamp-2 text-sm font-medium">{r.title}</div>
                  <div className="mt-1 text-xs text-muted">
                    {r.channel} · {fmtDuration(r.durationSec)}
                  </div>
                  <Button size="sm" variant={have ? "ghost" : "secondary"} className="mt-3" disabled={have} onClick={() => add(r)}>
                    {have ? "In library" : "Add to library"}
                  </Button>
                </div>
              </div>
            );
          })}
          {results.length === 0 && <p className="text-sm text-muted">No results.</p>}
        </div>
      )}
    </div>
  );
}

function Educators() {
  const s = useStore();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [focus, setFocus] = useState("");
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-3 sm:grid-cols-2">
        {s.channels.map((c) => (
          <div key={c.id} className="card flex items-start gap-3 p-4">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-panel-2 text-sm font-semibold text-muted">{c.name.slice(0, 1)}</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold">{c.name}</span>
                {c.custom && <Badge tone="violet">Added by you</Badge>}
              </div>
              <p className="mt-0.5 text-xs text-muted">{c.focus}</p>
              <div className="mt-2 flex gap-3 text-xs">
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-electric hover:underline">
                  {c.custom ? "Open channel" : "Search on YouTube"} <ExternalLink className="h-3 w-3" />
                </a>
                <span className="text-faint">{s.videos.filter((v) => v.channel.toLowerCase().includes(c.name.toLowerCase().split(" (")[0].toLowerCase())).length} in library</span>
              </div>
            </div>
            <button onClick={() => s.removeChannel(c.id)} className="text-faint hover:text-bear" aria-label={`Remove ${c.name}`}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <div className="space-y-4">
        <Card title="Add an educator">
          <div className="space-y-3">
            <Field label="Name">
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Channel URL" hint="Paste the channel's own URL from YouTube.">
              <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/@…" />
            </Field>
            <Field label="What they teach">
              <input className="input" value={focus} onChange={(e) => setFocus(e.target.value)} />
            </Field>
            <Button
              variant="primary"
              className="w-full"
              disabled={!name.trim() || !/^https:\/\/(www\.)?youtube\.com\//.test(url.trim())}
              onClick={() => {
                s.addChannel({ name: name.trim(), url: url.trim(), focus: focus.trim() || "Added by you" });
                setName("");
                setUrl("");
                setFocus("");
              }}
            >
              Add educator
            </Button>
          </div>
        </Card>
        <Notice tone="amber">Listing an educator is not an endorsement. Judge content by the clarity of its process, its honesty about losses and risk, and whether claims are testable, not by follower counts or income screenshots.</Notice>
      </div>
    </div>
  );
}

function AddVideo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState("");
  const [concepts, setConcepts] = useState<string[]>([]);
  const id = parseYouTubeId(url);
  const save = (meta: { title: string; channel: string; thumbnail?: string; durationSec?: number; publishedAt?: string; source: VideoItem["metadataSource"] }) => {
    if (!id) return;
    s.upsertVideo({ id, title: meta.title, channel: meta.channel, url: `https://www.youtube.com/watch?v=${id}`, thumbnail: meta.thumbnail, durationSec: meta.durationSec, publishedAt: meta.publishedAt, metadataSource: meta.source, topics: concepts.map((c) => CONCEPT_MAP.get(c)!.title), conceptIds: concepts, addedAt: new Date().toISOString(), watched: false, mastered: false, saved: false, notes: "" });
    setUrl("");
    setTitle("");
    setChannel("");
    setConcepts([]);
    setManual(false);
    onClose();
  };
  const importIt = async () => {
    if (!id) return setErr("Paste a valid YouTube video link.");
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(api(`/api/videos/meta?url=${encodeURIComponent(url)}`)).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      save({ title: r.title, channel: r.channel, thumbnail: r.thumbnail, durationSec: r.durationSec, publishedAt: r.publishedAt, source: r.source });
    } catch (e) {
      setErr((e as Error).message);
      setManual(true);
    } finally {
      setLoading(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a YouTube video"
      footer={
        manual ? (
          <Button variant="primary" disabled={!id || !title.trim() || !channel.trim()} onClick={() => save({ title: title.trim(), channel: channel.trim(), source: "manual" })}>
            Save with manual details
          </Button>
        ) : (
          <Button variant="primary" onClick={importIt} loading={loading} disabled={!id}>
            <Link2 className="h-4 w-4" /> Import
          </Button>
        )
      }
    >
      <div className="space-y-4">
        <Field label="YouTube link" hint={url && !id ? "Not a recognised YouTube video URL." : "Title and creator are imported from YouTube's public metadata."}>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" autoFocus />
        </Field>
        {err && <Notice tone="amber">{err}</Notice>}
        {manual && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Creator">
              <input className="input" value={channel} onChange={(e) => setChannel(e.target.value)} />
            </Field>
          </div>
        )}
        <Field label="Topics covered (optional)" hint="Links the video to academy concepts for recommendations. You can also detect them from a transcript later.">
          <Select ariaLabel="Add topic" value="" onChange={(v) => v && !concepts.includes(v) && setConcepts([...concepts, v])} options={[{ value: "", label: "Add a topic…" }, ...CONCEPTS.map((c) => ({ value: c.id, label: c.title }))]} />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {concepts.map((c) => (
            <button key={c} onClick={() => setConcepts(concepts.filter((x) => x !== c))} className={cn("chip hover:text-bear")}>
              {CONCEPT_MAP.get(c)?.title} ×
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
