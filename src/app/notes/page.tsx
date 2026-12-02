"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, Eye, Hash, Link2, Loader2, PenLine, Pin, PinOff, Plus, Search, StickyNote, Trash2, X } from "lucide-react";
import { useStore, uid } from "@/store";
import type { Note } from "@/store/types";
import { CONCEPTS, CONCEPT_MAP, STRATEGIES, STRATEGY_MAP } from "@/lib/content";
import { Badge, Button, Card, cn, Empty, Modal, PageHeader, Tabs } from "@/components/ui";

export default function NotesPage() {
  return (
    <Suspense fallback={null}>
      <Notes />
    </Suspense>
  );
}

/* ---------------------------------------------------------------------- */

const blankNote = (): Note => {
  const now = new Date().toISOString();
  return { id: uid(), title: "", body: "", tags: [], createdAt: now, updatedAt: now, pinned: false };
};

const linkInfo = (l?: Note["link"]) => {
  if (!l) return null;
  if (l.type === "concept") return { label: CONCEPT_MAP.get(l.id)?.title ?? l.id, href: `/academy/${l.id}`, kind: "Lesson" };
  if (l.type === "strategy") return { label: STRATEGY_MAP.get(l.id)?.name ?? l.id, href: `/strategies/${l.id}`, kind: "Strategy" };
  return { label: "Video", href: "/videos", kind: "Video" };
};

const relDate = (iso: string) => {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  if (new Date().toDateString() === d.toDateString()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};

const snippet = (body: string) =>
  body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`[\]()-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 110);

function Notes() {
  const notes = useStore((s) => s.notes);
  const upsertNote = useStore((s) => s.upsertNote);
  const deleteNote = useStore((s) => s.deleteNote);
  const params = useSearchParams();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Note | null>(null);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const draftRef = useRef<Note | null>(null);
  draftRef.current = draft;
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  const hasContent = (n: Note) => n.title.trim() !== "" || n.body.trim() !== "";
  const inStore = useCallback((id: string) => useStore.getState().notes.some((n) => n.id === id), []);

  const flush = useCallback(() => {
    const d = draftRef.current;
    if (!d || !dirtyRef.current) return;
    // never create empty notes; an existing note may be cleared, though
    if (!hasContent(d) && !inStore(d.id)) return;
    upsertNote({ ...d, title: d.title.trim() ? d.title : "", updatedAt: new Date().toISOString() });
    setDirty(false);
    setSavedAt(Date.now());
  }, [upsertNote, inStore]);

  // debounced auto-save
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, 600);
    return () => clearTimeout(t);
  }, [draft, dirty, flush]);

  // save on unmount / tab close
  useEffect(() => {
    const h = () => flush();
    window.addEventListener("beforeunload", h);
    return () => {
      window.removeEventListener("beforeunload", h);
      h();
    };
  }, [flush]);

  const select = useCallback(
    (id: string | null, fresh?: Note) => {
      flush();
      const n = fresh ?? (id ? useStore.getState().notes.find((x) => x.id === id) ?? null : null);
      setSelectedId(n ? n.id : null);
      setDraft(n ? { ...n, tags: [...n.tags] } : null);
      setDirty(false);
      setSavedAt(null);
      setMode(fresh ? "write" : n && n.body.trim() ? "preview" : "write");
      const url = new URL(window.location.href);
      if (n && !fresh) url.searchParams.set("id", n.id);
      else url.searchParams.delete("id");
      window.history.replaceState(null, "", url.toString());
    },
    [flush],
  );

  // ?id=<noteId>
  const paramId = params.get("id");
  useEffect(() => {
    if (paramId && paramId !== selectedId && notes.some((n) => n.id === paramId)) select(paramId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId]);

  const update = (patch: Partial<Note>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setDirty(true);
  };

  const allTags = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of notes) for (const t of n.tags) m.set(t, (m.get(t) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [notes]);

  // list uses the live draft for the selected note so titles update as you type
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const merged = notes.map((n) => (draft && n.id === draft.id ? draft : n));
    return merged
      .filter((n) => (!tag || n.tags.includes(tag)) && (!term || n.title.toLowerCase().includes(term) || n.body.toLowerCase().includes(term) || n.tags.some((t) => t.toLowerCase().includes(term)) || (linkInfo(n.link)?.label.toLowerCase().includes(term) ?? false)))
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, draft, q, tag]);

  const isUnsavedNew = !!draft && !notes.some((n) => n.id === draft.id);
  const status = dirty ? (
    <span className="flex items-center gap-1.5 text-faint">
      <Loader2 className="h-3 w-3 animate-spin" /> Saving…
    </span>
  ) : isUnsavedNew ? (
    <span className="text-faint">Start typing to save</span>
  ) : savedAt ? (
    <span className="flex items-center gap-1 text-emerald">
      <Check className="h-3 w-3" /> Saved
    </span>
  ) : draft ? (
    <span className="text-faint">Edited {relDate(draft.updatedAt)}</span>
  ) : null;

  const link = linkInfo(draft?.link);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Track"
        title="My Notes"
        subtitle="Your own trading notebook. Notes save automatically, support simple Markdown and can be linked to a lesson or strategy."
        actions={
          <Button variant="primary" onClick={() => select(null, blankNote())}>
            <Plus className="h-4 w-4" /> New note
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* ------------------------------ List ------------------------------ */}
        <Card padded={false} className={cn("flex flex-col lg:h-[calc(100vh-220px)] lg:min-h-[560px]", selectedId && "hidden lg:flex")}>
          <div className="space-y-3 border-b border-line p-4">
            <label className="relative block">
              <span className="sr-only">Search notes</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input className="input pl-9" placeholder="Search titles, text and tags" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
                <TagChip active={!tag} onClick={() => setTag(null)}>
                  All · {notes.length}
                </TagChip>
                {allTags.map(([t, n]) => (
                  <TagChip key={t} active={tag === t} onClick={() => setTag(tag === t ? null : t)}>
                    #{t} <span className="opacity-60">{n}</span>
                  </TagChip>
                ))}
              </div>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
            {notes.length === 0 && !isUnsavedNew ? (
              <div className="p-4">
                <Empty icon={<StickyNote className="h-7 w-7" />} title="No notes yet" body="Capture definitions, rules you keep forgetting, observations from replays or questions for your mentor." action={<Button size="sm" variant="primary" onClick={() => select(null, blankNote())}><Plus className="h-3.5 w-3.5" /> Write your first note</Button>} />
              </div>
            ) : list.length === 0 && !isUnsavedNew ? (
              <p className="p-5 text-center text-sm text-muted">No notes match {q ? `“${q}”` : "this filter"}.</p>
            ) : (
              <ul className="divide-y divide-line/70" aria-label="Notes">
                {isUnsavedNew && draft && (
                  <li>
                    <div className="border-l-2 border-emerald bg-emerald/[.05] px-4 py-3">
                      <div className="truncate text-sm font-medium">{draft.title || "New note"}</div>
                      <div className="text-xs text-faint">Not saved yet</div>
                    </div>
                  </li>
                )}
                {list.map((n) => {
                  const li = linkInfo(n.link);
                  const active = n.id === selectedId;
                  return (
                    <li key={n.id}>
                      <button type="button" onClick={() => select(n.id)} aria-current={active ? "true" : undefined} className={cn("block w-full border-l-2 px-4 py-3 text-left transition", active ? "border-emerald bg-panel-2" : "border-transparent hover:bg-panel-2/60")}>
                        <div className="flex items-center gap-1.5">
                          {n.pinned && <Pin className="h-3 w-3 shrink-0 fill-amber text-amber" aria-label="Pinned" />}
                          <span className={cn("truncate text-sm font-medium", !n.title && "italic text-muted")}>{n.title || "Untitled"}</span>
                          <span className="ml-auto shrink-0 text-[11px] tabular-nums text-faint">{relDate(n.updatedAt)}</span>
                        </div>
                        {snippet(n.body) && <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{snippet(n.body)}</p>}
                        {(n.tags.length > 0 || li) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {li && (
                              <Badge tone="violet" className="max-w-[180px]">
                                <Link2 className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">{li.label}</span>
                              </Badge>
                            )}
                            {n.tags.slice(0, 4).map((t) => (
                              <span key={t} className="text-[11px] text-electric">
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        {/* ----------------------------- Editor ----------------------------- */}
        <Card padded={false} className={cn("flex flex-col lg:h-[calc(100vh-220px)] lg:min-h-[560px]", !selectedId && "hidden lg:flex")}>
          {!draft ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <Empty icon={<PenLine className="h-7 w-7" />} title="Select a note or start a new one" body="Tip: type ** around words for bold, start a line with # for a heading or - for a list. Switch to Preview to see the result." action={<Button size="sm" variant="secondary" onClick={() => select(null, blankNote())}><Plus className="h-3.5 w-3.5" /> New note</Button>} />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5 sm:px-4">
                <Button size="icon" variant="ghost" className="lg:hidden" onClick={() => select(null)} aria-label="Back to all notes">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Tabs
                  size="sm"
                  value={mode}
                  onChange={setMode}
                  tabs={[
                    { id: "write", label: <span className="flex items-center gap-1.5"><PenLine className="h-3 w-3" /> Write</span> },
                    { id: "preview", label: <span className="flex items-center gap-1.5"><Eye className="h-3 w-3" /> Preview</span> },
                  ]}
                />
                <div className="ml-auto flex items-center gap-1">
                  <span className="mr-2 hidden text-xs sm:inline" aria-live="polite">
                    {status}
                  </span>
                  <Button size="icon" variant="ghost" onClick={() => update({ pinned: !draft.pinned })} aria-pressed={!!draft.pinned} aria-label={draft.pinned ? "Unpin note" : "Pin note"} className={draft.pinned ? "text-amber" : ""}>
                    {draft.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setConfirmDelete(true)} aria-label={isUnsavedNew ? "Discard note" : "Delete note"} className="hover:text-bear">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin sm:p-5">
                <label className="block">
                  <span className="sr-only">Title</span>
                  <input value={draft.title} onChange={(e) => update({ title: e.target.value })} placeholder="Untitled note" className="w-full bg-transparent font-display text-xl font-semibold tracking-tight text-ink outline-none placeholder:text-faint sm:text-2xl" autoFocus={isUnsavedNew} />
                </label>

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <TagInput tags={draft.tags} onChange={(tags) => update({ tags })} />
                  <div>
                    <label htmlFor="note-link" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted">
                      <Link2 className="h-3 w-3" /> Linked to
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="note-link"
                        className="input min-w-0 flex-1 appearance-none bg-[length:12px] bg-[right_10px_center] bg-no-repeat pr-8"
                        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%23888'%3E%3Cpath d='M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z'/%3E%3C/svg%3E\")" }}
                        value={draft.link ? `${draft.link.type}:${draft.link.id}` : ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (!v) return update({ link: undefined });
                          const [type, ...rest] = v.split(":");
                          update({ link: { type: type as "concept" | "strategy" | "video", id: rest.join(":") } });
                        }}
                      >
                        <option value="">Nothing</option>
                        {draft.link?.type === "video" && <option value={`video:${draft.link.id}`}>Video ({draft.link.id})</option>}
                        <optgroup label="Lessons">
                          {CONCEPTS.map((c) => (
                            <option key={c.id} value={`concept:${c.id}`}>
                              L{c.level} · {c.title}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Strategies">
                          {STRATEGIES.map((s) => (
                            <option key={s.id} value={`strategy:${s.id}`}>
                              {s.name}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                      {link && (
                        <Button variant="outline" href={link.href} className="shrink-0" aria-label={`Open ${link.kind.toLowerCase()}: ${link.label}`}>
                          Open <ArrowUpRight className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  {mode === "write" ? (
                    <label className="block">
                      <span className="sr-only">Note body (Markdown supported)</span>
                      <textarea
                        value={draft.body}
                        onChange={(e) => update({ body: e.target.value })}
                        placeholder={"Write here…\n\n# Heading\n**bold**, *italic*, `code`\n- list item\n[link](https://example.com)"}
                        className="min-h-[340px] w-full resize-y bg-transparent font-mono text-[13px] leading-relaxed text-ink outline-none placeholder:text-faint"
                      />
                    </label>
                  ) : draft.body.trim() ? (
                    <Markdown source={draft.body} />
                  ) : (
                    <p className="text-sm text-faint">Nothing to preview yet.</p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-[11px] text-faint">
                <span className="sm:hidden" aria-live="polite">
                  {status}
                </span>
                <span className="hidden sm:inline">Markdown: # heading · **bold** · *italic* · `code` · - list · [text](url)</span>
                <span className="tabular-nums">{draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0} words</span>
              </div>
            </>
          )}
        </Card>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={isUnsavedNew ? "Discard this note?" : "Delete this note?"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (draft && inStore(draft.id)) deleteNote(draft.id);
                setDirty(false);
                dirtyRef.current = false;
                draftRef.current = null;
                setConfirmDelete(false);
                select(null);
              }}
            >
              <Trash2 className="h-4 w-4" /> {isUnsavedNew ? "Discard" : "Delete"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{isUnsavedNew ? "This note has not been saved and will be discarded." : <>“{draft?.title || "Untitled"}” will be deleted permanently. This cannot be undone.</>}</p>
      </Modal>
    </div>
  );
}

function TagChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium transition", active ? "border-electric/50 bg-electric/10 text-electric" : "border-line bg-panel-2 text-muted hover:text-ink")}>
      {children}
    </button>
  );
}

const normaliseTag = (t: string) =>
  t
    .trim()
    .replace(/^#+/, "")
    .toLowerCase()
    .replace(/\s+/g, "-")
    .slice(0, 32);

function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [v, setV] = useState("");
  const commit = (raw: string) => {
    const add = raw.split(",").map(normaliseTag).filter(Boolean);
    if (add.length) onChange([...new Set([...tags, ...add])]);
    setV("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit(v);
    } else if (e.key === "Backspace" && !v && tags.length) onChange(tags.slice(0, -1));
  };
  return (
    <div>
      <label htmlFor="note-tags" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted">
        <Hash className="h-3 w-3" /> Tags <span className="text-faint">(comma or Enter to add)</span>
      </label>
      <div className="input flex min-h-[38px] flex-wrap items-center gap-1.5 py-1.5 focus-within:border-electric/70 focus-within:ring-2 focus-within:ring-electric/20">
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md border border-electric/25 bg-electric/10 px-1.5 py-0.5 text-[11px] font-medium text-electric">
            #{t}
            <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} aria-label={`Remove tag ${t}`} className="rounded hover:text-ink">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          id="note-tags"
          value={v}
          onChange={(e) => {
            const val = e.target.value;
            if (val.includes(",")) commit(val);
            else setV(val);
          }}
          onKeyDown={onKey}
          onBlur={() => v.trim() && commit(v)}
          placeholder={tags.length ? "" : "e.g. liquidity, rules"}
          className="min-w-[80px] flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Tiny, safe Markdown renderer                                            */
/* Builds React elements directly, so all text is escaped by React and raw */
/* HTML in a note is displayed as text, never injected.                    */
/* ---------------------------------------------------------------------- */

const SAFE_URL = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;
const linkCls = "text-emerald underline decoration-emerald/40 underline-offset-2 hover:decoration-emerald";

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  // code first so its contents are not parsed further
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(__[^_]+__)|(\[[^\]]+\]\([^)\s]+\))|(\*[^*\s][^*]*\*)|(\b_[^_\s][^_]*_\b)/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    if (m[1])
      out.push(
        <code key={k} className="rounded bg-panel-2 px-1 py-0.5 font-mono text-[0.85em] text-electric">
          {tok.slice(1, -1)}
        </code>,
      );
    else if (m[2] || m[3])
      out.push(
        <strong key={k} className="font-semibold text-ink">
          {inline(tok.slice(2, -2), k)}
        </strong>,
      );
    else if (m[4]) {
      const [, label, url] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok) ?? [];
      if (url && SAFE_URL.test(url))
        out.push(
          url.startsWith("/") ? (
            <Link prefetch={false} key={k} href={url} className={linkCls}>
              {label}
            </Link>
          ) : (
            <a key={k} href={url} target="_blank" rel="noopener noreferrer nofollow" className={linkCls}>
              {label}
            </a>
          ),
        );
      else out.push(tok); // unsafe scheme (javascript:, data: …) shown as plain text
    } else out.push(<em key={k}>{inline(tok.slice(1, -1), k)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const UL = /^\s*[-*+]\s+/;
const OL = /^\s*\d+[.)]\s+/;

function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={k++} className="my-3 overflow-x-auto rounded-lg border border-line bg-panel-2 p-3 font-mono text-xs leading-relaxed text-ink scrollbar-thin">
          <code>{body.join("\n")}</code>
        </pre>,
      );
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const lvl = h[1].length;
      const content = inline(h[2], `h${k}`);
      if (lvl === 1) blocks.push(<h2 key={k++} className="mb-2 mt-4 font-display text-xl font-semibold first:mt-0">{content}</h2>);
      else if (lvl === 2) blocks.push(<h3 key={k++} className="mb-2 mt-4 font-display text-lg font-semibold first:mt-0">{content}</h3>);
      else blocks.push(<h4 key={k++} className="mb-1.5 mt-3 text-sm font-semibold uppercase tracking-wide text-muted first:mt-0">{content}</h4>);
      i++;
      continue;
    }
    if (UL.test(line) || OL.test(line)) {
      const ordered = OL.test(line);
      const re = ordered ? OL : UL;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      const children = items.map((it, j) => {
        const task = /^\[( |x|X)\]\s+(.*)$/.exec(it);
        if (task)
          return (
            <li key={j} className={task[1] !== " " ? "text-faint line-through" : ""}>
              {task[1] !== " " ? "☑ " : "☐ "}
              {inline(task[2], `l${k}-${j}`)}
            </li>
          );
        return <li key={j}>{inline(it, `l${k}-${j}`)}</li>;
      });
      blocks.push(
        ordered ? (
          <ol key={k++} className="my-2 list-decimal space-y-1 pl-5 text-muted marker:text-faint">
            {children}
          </ol>
        ) : (
          <ul key={k++} className="my-2 list-disc space-y-1 pl-5 text-muted marker:text-emerald">
            {children}
          </ul>
        ),
      );
      continue;
    }
    if (/^>\s?/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(
        <blockquote key={k++} className="my-3 border-l-2 border-violet/60 pl-3 italic text-muted">
          {inline(q.join(" "), `q${k}`)}
        </blockquote>,
      );
      continue;
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      blocks.push(<hr key={k++} className="my-4 border-line" />);
      i++;
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>)/.test(lines[i]) && !UL.test(lines[i]) && !OL.test(lines[i]) && !/^\s*(---|\*\*\*)\s*$/.test(lines[i])) para.push(lines[i++]);
    const key = k++;
    blocks.push(
      <p key={key} className="my-2 break-words leading-relaxed text-muted">
        {para.flatMap((p, j) => (j ? [<br key={`br${j}`} />, ...inline(p, `p${key}-${j}`)] : inline(p, `p${key}-${j}`)))}
      </p>,
    );
  }
  return <div className="max-w-none text-sm">{blocks}</div>;
}
