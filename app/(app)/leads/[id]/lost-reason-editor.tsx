"use client";

import { useState, useTransition } from "react";
import { updateLeadAction } from "@/lib/actions/leads";
import { useToast } from "@/components/toast";

export function LostReasonEditor({
  leadId,
  initial,
}: {
  leadId: string;
  initial: string;
}) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  const dirty = value.trim() !== saved.trim();

  function save() {
    if (!dirty) return;
    const next = value.trim();
    startTransition(async () => {
      const r = await updateLeadAction(leadId, { lost_reason: next });
      if (r.error) {
        toast.push({ type: "error", title: "Could not save", description: r.error });
        return;
      }
      setSaved(next);
    });
  }

  return (
    <div className="space-y-2">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        rows={3}
        placeholder="Why didn't this close? Be specific — pricing, timing, decision-maker, competitor, fit…"
        className="w-full px-3 py-2 rounded-lg bg-bg border border-border text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent/50 resize-none transition-colors"
      />
      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-ink-faint">
        <span>Auto-saves on blur</span>
        <span>{isPending ? "Saving…" : dirty ? "Unsaved" : "Saved"}</span>
      </div>
    </div>
  );
}
