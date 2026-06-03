"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteClientAction } from "@/lib/actions/clients";
import { useToast } from "@/components/toast";

export function DeleteClientButton({ clientId, clientName }: { clientId: string; clientName: string }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  function go() {
    if (
      !confirm(
        `Delete "${clientName}"? This permanently removes the client and its records. This can't be undone.`
      )
    )
      return;
    startTransition(async () => {
      const r = await deleteClientAction(clientId);
      if (r.error) {
        toast.push({ type: "error", title: "Could not delete", description: r.error });
        return;
      }
      toast.push({ type: "success", title: "Client deleted" });
      router.push("/clients");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={go}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-3 py-2 border border-bad/30 bg-bad/5 hover:bg-bad/10 disabled:opacity-50 text-bad text-[12px] font-mono uppercase tracking-wider transition-colors"
    >
      <Trash2 className="h-3 w-3" />
      {isPending ? "Deleting…" : "Delete"}
    </button>
  );
}
