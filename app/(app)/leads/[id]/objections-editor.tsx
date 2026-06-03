"use client";

import { useState, useTransition } from "react";
import { X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { updateLeadAction } from "@/lib/actions/leads";
import { useToast } from "@/components/toast";

const SUGGESTED = [
  "Price",
  "Build fee",
  "Timing",
  "Decision-maker",
  "Trust",
  "Competitor",
  "Scope",
  "Feature gap",
  "No budget",
  "Wrong fit",
];

export function ObjectionsEditor({
  leadId,
  initial,
}: {
  leadId: string;
  initial: string[];
}) {
  const [tags, setTags] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function commit(next: string[]) {
    setTags(next);
    startTransition(async () => {
      const r = await updateLeadAction(leadId, { objections: next });
      if (r.error) {
        setTags(tags);
        toast.push({ type: "error", title: "Could not save objections", description: r.error });
      }
    });
  }

  function add(value: string) {
    const v = value.trim();
    if (!v || tags.includes(v)) return;
    commit([...tags, v]);
    setDraft("");
  }

  function remove(value: string) {
    commit(tags.filter((t) => t !== value));
  }

  const unused = SUGGESTED.filter((s) => !tags.includes(s));

  return (
    <div className="space-y-3">
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 text-[11px] border border-bad/30 bg-bad/5 text-bad"
            >
              {t}
              <button
                type="button"
                onClick={() => remove(t)}
                disabled={isPending}
                className="text-bad/70 hover:text-bad disabled:opacity-40"
                aria-label={`Remove ${t}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <div className="text-[11px] text-ink-faint font-mono">No objections logged.</div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(draft);
        }}
        className="flex gap-1.5"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add objection…"
          className="flex-1 px-2 py-1 rounded-lg bg-bg border border-border text-[12px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent/50"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isPending}
          className="px-2 py-1 card-surface hover:bg-surface text-ink-mute hover:text-ink disabled:opacity-30 transition-colors"
          aria-label="Add objection"
        >
          <Plus className="h-3 w-3" />
        </button>
      </form>

      {unused.length > 0 && (
        <div className="pt-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-faint mb-1.5">
            Quick add
          </div>
          <div className="flex flex-wrap gap-1">
            {unused.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                disabled={isPending}
                className={cn(
                  "text-[11px] px-2 py-0.5 border border-border/60 text-ink-mute",
                  "hover:border-bad/30 hover:text-bad transition-colors",
                  "disabled:opacity-40"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
