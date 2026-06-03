"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { Deal, Stage, STAGE_LABELS } from "@/lib/mock-data";
import { formatCurrency, daysAgo } from "@/lib/utils";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { updateClientStageAction } from "@/lib/actions/clients";
import { useToast } from "@/components/toast";

const STAGE_BAR: Record<Stage, string> = {
  new: "bg-ink-mute",
  qualified: "bg-cool",
  demo_booked: "bg-violet",
  agreement_sent: "bg-accent",
  signed: "bg-good",
  in_development: "bg-accent-strong",
  active: "bg-good",
  lost: "bg-bad",
};

function DealCard({ deal, dragging = false }: { deal: Deal; dragging?: boolean }) {
  return (
    <div
      className={cn(
        "card-surface card-interactive cursor-grab p-3.5 active:cursor-grabbing",
        dragging && "opacity-40"
      )}
    >
      <div className="truncate text-[13px] font-medium leading-tight text-ink">
        {deal.company}
      </div>
      <div className="mt-0.5 truncate text-[11px] text-ink-mute">
        {deal.contact_name}
      </div>
      <div className="mt-3 flex items-end justify-between">
        <div className="display text-[22px] leading-none text-ink tabular">
          {formatCurrency(deal.value)}
        </div>
        <div className="font-mono text-[10px] tabular text-ink-faint">
          {daysAgo(deal.stage_entered_at)}d
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2.5">
        <div className="text-[10.5px] font-medium text-ink-faint">
          {deal.owner}
        </div>
        <div className="text-[10.5px] font-medium text-ink-faint">
          {deal.source}
        </div>
      </div>
    </div>
  );
}

function DraggableDeal({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: deal.id,
  });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes}>
      <Link href={`/clients/${deal.id}`} onClick={(e) => e.stopPropagation()}>
        <DealCard deal={deal} dragging={isDragging} />
      </Link>
    </div>
  );
}

function Column({ stage, deals }: { stage: Stage; deals: Deal[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((sum, d) => sum + d.value, 0);
  return (
    <div className="w-[284px] shrink-0">
      <div className="mb-2.5 px-1">
        <div className="mb-1.5 flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", STAGE_BAR[stage])} />
          <span className="text-[12px] font-semibold tracking-tight text-ink-dim">
            {STAGE_LABELS[stage]}
          </span>
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-surface-hover px-1.5 font-mono text-[10.5px] tabular text-ink-mute">
            {deals.length}
          </span>
        </div>
        <div className="display text-[26px] leading-none text-ink tabular">
          {formatCurrency(total)}
        </div>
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
        {deals.map((d) => (
          <DraggableDeal key={d.id} deal={d} />
        ))}
        {deals.length === 0 && (
          <div className="grid place-items-center rounded-xl border border-dashed border-border py-12 text-[11px] text-ink-faint">
            Drop deals here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
  initialDeals,
  stages,
}: {
  initialDeals: Deal[];
  stages: Stage[];
}) {
  const [deals, setDeals] = useState(initialDeals);
  const [activeId, setActiveId] = useState<string | null>(null);
  const toast = useToast();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const byStage = useMemo(() => {
    const map = new Map<Stage, Deal[]>();
    stages.forEach((s) => map.set(s, []));
    deals.forEach((d) => {
      if (map.has(d.stage)) map.get(d.stage)!.push(d);
    });
    return map;
  }, [deals, stages]);

  const activeDeal = activeId ? deals.find((d) => d.id === activeId) : null;

  function handleStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  async function handleEnd(e: DragEndEvent) {
    setActiveId(null);
    if (!e.over) return;
    const newStage = e.over.id as Stage;
    if (!stages.includes(newStage)) return;
    const dealId = String(e.active.id);
    const prevDeal = deals.find((d) => d.id === dealId);
    if (!prevDeal || prevDeal.stage === newStage) return;

    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId
          ? { ...d, stage: newStage, stage_entered_at: new Date().toISOString() }
          : d
      )
    );

    const result = await updateClientStageAction(dealId, newStage);
    if (result.error) {
      setDeals((prev) =>
        prev.map((d) =>
          d.id === dealId
            ? { ...d, stage: prevDeal.stage, stage_entered_at: prevDeal.stage_entered_at }
            : d
        )
      );
      toast.push({ type: "error", title: "Could not move deal", description: result.error });
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleStart} onDragEnd={handleEnd}>
      <div className="flex gap-4 overflow-x-auto pb-6 rise rise-2">
        {stages.map((s) => (
          <Column key={s} stage={s} deals={byStage.get(s) ?? []} />
        ))}
      </div>
      <DragOverlay>
        {activeDeal && (
          <div className="rotate-1">
            <DealCard deal={activeDeal} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
