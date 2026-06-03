"use client";

import { useState, useTransition } from "react";
import { Activity } from "@/lib/mock-data";
import { formatDate } from "@/lib/utils";
import { Phone, Mail, MessageSquare, StickyNote, Calendar, ArrowRight, Voicemail } from "lucide-react";
import { cn } from "@/lib/utils";
import { addClientActivityAction, type ClientActivityType } from "@/lib/actions/clients";
import { useToast } from "@/components/toast";

const TYPE_META: Record<Activity["type"], { icon: typeof StickyNote; label: string; color: string }> = {
  note:         { icon: StickyNote, label: "Note",     color: "text-ink-mute" },
  call:         { icon: Phone,      label: "Call",     color: "text-cool" },
  sms:          { icon: MessageSquare, label: "SMS",   color: "text-cool" },
  email:        { icon: Mail,       label: "Email",    color: "text-violet" },
  meeting:      { icon: Calendar,   label: "Meeting",  color: "text-accent" },
  stage_change: { icon: ArrowRight, label: "Stage",    color: "text-good" },
  voicemail:    { icon: Voicemail,  label: "Voicemail", color: "text-violet" },
};

const TYPES: Activity["type"][] = ["note", "call", "email", "meeting"];

export function ActivityFeed({
  initialActivities,
  dealId,
}: {
  initialActivities: Activity[];
  dealId: string;
}) {
  const [activities, setActivities] = useState(initialActivities);
  const [type, setType] = useState<Activity["type"]>("note");
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function add(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;

    const optimistic: Activity = {
      id: `tmp-${Date.now()}`,
      deal_id: dealId,
      type,
      body: trimmed,
      created_at: new Date().toISOString(),
      author: "You",
    };
    setActivities((prev) => [optimistic, ...prev]);
    setBody("");

    startTransition(async () => {
      const result = await addClientActivityAction(dealId, type as ClientActivityType, trimmed);
      if (result.error) {
        setActivities((prev) => prev.filter((a) => a.id !== optimistic.id));
        setBody(trimmed);
        toast.push({ type: "error", title: "Could not log activity", description: result.error });
      }
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={add}
        className="card-surface p-4 space-y-3"
      >
        <div className="flex gap-1">
          {TYPES.map((t) => {
            const meta = TYPE_META[t];
            const Icon = meta.icon;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cn(
                  "px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors border",
                  type === t
                    ? "border-accent/40 bg-accent-soft text-accent"
                    : "border-transparent text-ink-mute hover:text-ink hover:border-border"
                )}
              >
                <Icon className="h-3 w-3" />
                {meta.label}
              </button>
            );
          })}
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What happened?"
          rows={2}
          className="w-full px-3 py-2 rounded-lg bg-bg border border-border text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent/50 resize-none transition-colors"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!body.trim() || isPending}
            className="px-4 py-1.5 border border-accent/40 bg-accent-soft hover:bg-accent hover:text-bg disabled:opacity-30 disabled:cursor-not-allowed text-accent text-[11px] font-mono uppercase tracking-wider transition-colors"
          >
            {isPending ? "Saving…" : "Log activity"}
          </button>
        </div>
      </form>

      <div className="space-y-0 relative">
        {activities.length === 0 && (
          <div className="text-center py-12 text-[12px] text-ink-mute font-mono uppercase tracking-wider">
            Nothing here yet
          </div>
        )}
        {activities.map((a, idx) => {
          const meta = TYPE_META[a.type];
          const Icon = meta.icon;
          return (
            <div key={a.id} className="flex gap-4 relative">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "h-7 w-7 shrink-0 border border-border bg-bg-elevated grid place-items-center",
                    meta.color
                  )}
                >
                  <Icon className="h-3 w-3" strokeWidth={1.75} />
                </div>
                {idx < activities.length - 1 && (
                  <div className="w-px flex-1 bg-border my-1" />
                )}
              </div>
              <div className="flex-1 min-w-0 pb-6">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-ink-dim">
                    {meta.label}
                  </span>
                  <span className="text-[11px] text-ink-faint font-mono">
                    {a.author} · {formatDate(a.created_at)}
                  </span>
                </div>
                <p className="text-[13px] text-ink leading-relaxed">{a.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
