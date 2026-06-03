"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { UserPlus } from "lucide-react";
import { convertLeadToClientAction } from "@/lib/actions/leads";
import { useToast } from "@/components/toast";

export function ConvertButton({
  leadId,
  alreadyConvertedClientId,
}: {
  leadId: string;
  alreadyConvertedClientId: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  if (alreadyConvertedClientId) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/clients/${alreadyConvertedClientId}`)}
        className="inline-flex items-center gap-1.5 px-3 py-2 border border-good/30 bg-good/5 hover:bg-good/10 text-good text-[12px] font-mono uppercase tracking-wider transition-colors"
      >
        <UserPlus className="h-3 w-3" />
        View client
      </button>
    );
  }

  function go() {
    if (!confirm("Convert this lead into a client (deal)? This will create a new entry in the sales pipeline.")) return;
    startTransition(async () => {
      const r = await convertLeadToClientAction(leadId);
      if (r.error) {
        toast.push({ type: "error", title: "Could not convert", description: r.error });
        return;
      }
      toast.push({ type: "success", title: "Lead converted", description: "Now lives in the sales pipeline." });
      router.push(`/clients/${r.id}`);
    });
  }

  return (
    <button
      type="button"
      onClick={go}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-3 py-2 border border-accent/40 bg-accent-soft hover:bg-accent hover:text-bg disabled:opacity-50 text-accent text-[12px] font-mono uppercase tracking-wider transition-colors"
    >
      <UserPlus className="h-3 w-3" />
      {isPending ? "Converting…" : "Convert to client"}
    </button>
  );
}
