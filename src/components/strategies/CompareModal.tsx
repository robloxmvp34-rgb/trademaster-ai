"use client";

import type { ReactNode } from "react";
import { ArrowRight, X } from "lucide-react";
import { STRATEGY_MAP } from "@/lib/content";
import { Badge, Button, Modal, Notice } from "@/components/ui";
import type { Strategy } from "@/types/content";
import { DIFFICULTY_TONE, FAMILY_TONE, Pips, TRAIT_NOTE, TRAITS } from "./shared";

export function CompareModal({ ids, open, onClose, onRemove }: { ids: string[]; open: boolean; onClose: () => void; onRemove: (id: string) => void }) {
  const list = ids.map((id) => STRATEGY_MAP.get(id)).filter((s): s is Strategy => !!s);
  const grid = { gridTemplateColumns: `repeat(${list.length}, minmax(220px, 1fr))` };

  const Row = ({ label, render }: { label: string; render: (s: Strategy) => ReactNode }) => (
    <div className="border-t border-line py-3">
      <div className="label mb-2 text-[10px]">{label}</div>
      <div className="grid gap-4" style={grid}>
        {list.map((s) => (
          <div key={s.id} className="min-w-0 text-xs leading-relaxed text-muted">
            {render(s)}
          </div>
        ))}
      </div>
    </div>
  );
  const Bullets = ({ items }: { items: string[] }) => (
    <ul className="space-y-1.5">
      {items.map((x) => (
        <li key={x} className="flex gap-2">
          <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-faint" />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <Modal open={open} onClose={onClose} wide title={`Compare strategies (${list.length})`}>
      {list.length < 2 ? (
        <p className="text-sm text-muted">Tick the compare box on at least two strategy cards to compare them side by side.</p>
      ) : (
        <div className="space-y-4">
          <Notice tone="electric">Traits are qualitative ratings (1–5), not performance statistics. No win rates are shown because none are independently verified.</Notice>
          <div className="-mx-5 overflow-x-auto px-5 scrollbar-thin">
            <div style={{ minWidth: list.length * 236 }}>
              <div className="grid gap-4 pb-3" style={grid}>
                {list.map((s) => (
                  <div key={s.id} className="min-w-0 rounded-xl border border-line bg-panel-2/60 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display font-semibold leading-tight">{s.name}</div>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <Badge tone={FAMILY_TONE[s.family]}>{s.family}</Badge>
                          <Badge tone={DIFFICULTY_TONE[s.difficulty]}>{s.difficulty}</Badge>
                        </div>
                      </div>
                      <button onClick={() => onRemove(s.id)} className="rounded p-1 text-faint hover:bg-panel hover:text-ink" aria-label={`Remove ${s.name} from comparison`}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Button size="sm" variant="ghost" href={`/strategies/${s.id}`} className="mt-2 -ml-2">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
              <Row
                label="Qualitative traits"
                render={(s) => (
                  <dl className="space-y-1.5" title={TRAIT_NOTE}>
                    {TRAITS.map((t) => (
                      <div key={t.key} className="flex items-center justify-between gap-2">
                        <dt>{t.label}</dt>
                        <dd className="flex items-center gap-2">
                          <Pips value={s.traits[t.key]} />
                          <span className="w-3 text-right tabular-nums text-faint">{s.traits[t.key]}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              />
              <Row label="Markets" render={(s) => <Bullets items={s.markets} />} />
              <Row label="Timeframes" render={(s) => <Bullets items={s.timeframes} />} />
              <Row label="Suitable conditions" render={(s) => <Bullets items={s.conditions} />} />
              <Row label="Risk notes" render={(s) => <Bullets items={s.risk} />} />
              <Row label="Avoid when" render={(s) => <Bullets items={s.avoid} />} />
              <Row label="Evidence note" render={(s) => <p className="italic">{s.evidenceNote}</p>} />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
