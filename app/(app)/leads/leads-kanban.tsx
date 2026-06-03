"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  Lead,
  LeadStage,
  LEAD_STAGE_LABELS,
  LEAD_SOURCE_LABELS,
} from "@/lib/mock-data";
import { cn, formatPhone, relativeTime } from "@/lib/utils";
import { updateLeadStageAction } from "@/lib/actions/leads";
import { useToast } from "@/components/toast";

const STAGE_BAR: Record<LeadStage, string> = {
  new:         "bg-ink-mute",
  contacted:   "bg-cool",
  qualified:   "bg-violet",
  proposal:    "bg-accent",
  negotiation: "bg-accent-strong",
  won:         "bg-good",
  lost:        "bg-bad",
};

function initialsOf(name: string, phone: string) {
  const n = name?.trim();
  if (n) {
    const parts = n.split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
  }
  const digits = phone?.replace(/\D/g, "");
  if (digits && digits.length >= 4) return digits.slice(-4);
  return "?";
}

function LeadCard({ lead, dragging = false }: { lead: Lead; dragging?: boolean }) {
  const displayName = lead.name?.trim() || lead.company?.trim() || formatPhone(lead.phone) || "Unknown lead";
  const subtitle = lead.name && lead.company ? lead.company : lead.name ? formatPhone(lead.phone) : lead.email;
  return (
    <div
      className={cn(
        "card-surface card-interactive group cursor-grab p-3 active:cursor-grabbing",
        dragging && "opacity-40"
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-strong text-[10px] font-semibold text-white shadow-card">
          {initialsOf(lead.name, lead.phone)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium leading-tight text-ink">
            {displayName}
          </div>
          {subtitle && (
            <div className="mt-0.5 truncate text-[11px] text-ink-mute">
              {subtitle}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
        <div className="truncate text-[10.5px] font-medium text-ink-faint">
          {LEAD_SOURCE_LABELS[lead.source]}
        </div>
        <div className="shrink-0 font-mono text-[10.5px] tabular text-ink-faint">
          {relativeTime(lead.last_activity_at)}
        </div>
      </div>
    </div>
  );
}

function DraggableLead({ lead }: { lead: Lead }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes}>
      <Link href={`/leads/${lead.id}`} onClick={(e) => e.stopPropagation()}>
        <LeadCard lead={lead} dragging={isDragging} />
      </Link>
    </div>
  );
}

function Column({ stage, leads }: { stage: LeadStage; leads: Lead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div className="w-[284px] shrink-0">
      <div className="mb-2.5 flex items-center gap-2 px-1">
        <span className={cn("h-2 w-2 rounded-full", STAGE_BAR[stage])} />
        <span className="text-[12px] font-semibold tracking-tight text-ink-dim">
          {LEAD_STAGE_LABELS[stage]}
        </span>
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-surface-hover px-1.5 font-mono text-[10.5px] tabular text-ink-mute">
          {leads.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "min-h-[400px] space-y-2.5 rounded-2xl border p-2.5 transition-colors",
          isOver
            ? "border-accent/50 bg-accent-soft"
            : "border-border/70 bg-surface/40"
        )}
      >
        {leads.map((lead) => (
          <DraggableLead key={lead.id} lead={lead} />
        ))}
        {leads.length === 0 && (
          <div className="grid place-items-center rounded-xl border border-dashed border-border py-12 text-[11px] text-ink-faint">
            Drop leads here
          </div>
        )}
      </div>
    </div>
  );
}

export function LeadsKanban({
  initialLeads,
  stages,
}: {
  initialLeads: Lead[];
  stages: LeadStage[];
}) {
  const [leads, setLeads] = useState(initialLeads);
  const [activeId, setActiveId] = useState<string | null>(null);
  const toast = useToast();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const byStage = useMemo(() => {
    const map = new Map<LeadStage, Lead[]>();
    stages.forEach((s) => map.set(s, []));
    leads.forEach((l) => {
      if (map.has(l.stage)) map.get(l.stage)!.push(l);
    });
    return map;
  }, [leads, stages]);

  const activeLead = activeId ? leads.find((l) => l.id === activeId) : null;

  function handleStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  async function handleEnd(e: DragEndEvent) {
    setActiveId(null);
    if (!e.over) return;
    const newStage = e.over.id as LeadStage;
    if (!stages.includes(newStage)) return;
    const leadId = String(e.active.id);
    const prev = leads.find((l) => l.id === leadId);
    if (!prev || prev.stage === newStage) return;

    setLeads((all) =>
      all.map((l) =>
        l.id === leadId ? { ...l, stage: newStage, stage_entered_at: new Date().toISOString() } : l
      )
    );

    const result = await updateLeadStageAction(leadId, newStage);
    if (result.error) {
      setLeads((all) =>
        all.map((l) =>
          l.id === leadId
            ? { ...l, stage: prev.stage, stage_entered_at: prev.stage_entered_at }
            : l
        )
      );
      toast.push({ type: "error", title: "Could not move lead", description: result.error });
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleStart} onDragEnd={handleEnd}>
      <div className="flex gap-4 overflow-x-auto pb-6 rise rise-2">
        {stages.map((s) => (
          <Column key={s} stage={s} leads={byStage.get(s) ?? []} />
        ))}
      </div>
      <DragOverlay>
        {activeLead && (
          <div className="rotate-1">
            <LeadCard lead={activeLead} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
