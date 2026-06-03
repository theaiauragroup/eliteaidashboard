"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AgreementLineItemInput = {
  service_id?: string | null;
  name: string;
  price: number;
  billing: "one_time" | "monthly" | "yearly";
  qty: number;
};

export type CreateAgreementInput = {
  client_id: string;
  build_fee: number;
  monthly_retainer: number;
  line_items: AgreementLineItemInput[];
  send: boolean;
};

function nextNumber(existingNumbers: string[]): string {
  const year = new Date().getFullYear();
  const prefix = `AGR-${year}-`;
  const taken = existingNumbers
    .map((n) => {
      if (!n.startsWith(prefix)) return 0;
      const tail = parseInt(n.slice(prefix.length), 10);
      return Number.isFinite(tail) ? tail : 0;
    })
    .reduce((m, v) => Math.max(m, v), 0);
  return `${prefix}${String(taken + 1).padStart(4, "0")}`;
}

export async function createAgreementAction(input: CreateAgreementInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  if (!input.client_id) return { error: "Pick a client." };
  if (input.line_items.length === 0 && input.build_fee === 0 && input.monthly_retainer === 0) {
    return { error: "Add at least one line item or a build fee." };
  }

  const { data: existing } = await supabase
    .from("agreements")
    .select("number")
    .eq("workspace_id", profile.workspace_id);
  const number = nextNumber((existing ?? []).map((r) => r.number as string));

  const now = new Date().toISOString();
  const { data: inserted, error: insertErr } = await supabase
    .from("agreements")
    .insert({
      workspace_id: profile.workspace_id,
      client_id: input.client_id,
      number,
      status: input.send ? "sent" : "draft",
      build_fee: input.build_fee,
      monthly_retainer: input.monthly_retainer,
      sent_at: input.send ? now : null,
    })
    .select("id")
    .single();
  if (insertErr || !inserted) return { error: insertErr?.message ?? "Failed to save agreement." };

  if (input.line_items.length > 0) {
    const { error: itemsErr } = await supabase.from("agreement_line_items").insert(
      input.line_items.map((li) => ({
        agreement_id: inserted.id,
        service_id: li.service_id || null,
        name: li.name,
        price: li.price,
        billing: li.billing,
        qty: li.qty,
      }))
    );
    if (itemsErr) {
      await supabase.from("agreements").delete().eq("id", inserted.id);
      return { error: `Saved agreement but line items failed: ${itemsErr.message}` };
    }
  }

  if (input.send) {
    await supabase
      .from("clients")
      .update({ stage: "agreement_sent", stage_entered_at: now })
      .eq("id", input.client_id);
  }

  revalidatePath("/agreements");
  revalidatePath("/pipeline");
  revalidatePath(`/clients/${input.client_id}`);
  return { ok: true, number };
}
