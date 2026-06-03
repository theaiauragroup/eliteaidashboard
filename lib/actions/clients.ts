"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Stage } from "@/lib/mock-data";

export type CreateClientInput = {
  company: string;
  contact_name: string;
  email: string;
  phone?: string;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  stage: Stage;
  owner_id: string | null;
  source?: string;
  notes?: string;
};

export async function createClientAction(input: CreateClientInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  const { data, error } = await supabase
    .from("clients")
    .insert({
      workspace_id: profile.workspace_id,
      company: input.company,
      contact_name: input.contact_name,
      email: input.email,
      phone: input.phone || null,
      address_street: input.address_street || null,
      address_city: input.address_city || null,
      address_state: input.address_state || null,
      address_zip: input.address_zip || null,
      stage: input.stage,
      owner_id: input.owner_id,
      source: input.source || null,
      notes: input.notes || null,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  revalidatePath("/clients");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return { ok: true, id: data.id };
}

export type ClientActivityType = "note" | "call" | "email" | "meeting";

/** Log an activity (note/call/email/meeting) against a client. Persists to the activities table. */
export async function addClientActivityAction(
  clientId: string,
  type: ClientActivityType,
  body: string,
) {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Can't log an empty entry." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  const { error } = await supabase.from("activities").insert({
    workspace_id: profile.workspace_id,
    client_id: clientId,
    type,
    body: trimmed,
    author_id: user.id,
  });
  if (error) return { error: error.message };

  revalidatePath(`/clients/${clientId}`);
  return { ok: true as const };
}

/** Permanently delete a client. Owners and admins only. */
export async function deleteClientAction(clientId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };
  if (profile.role !== "owner" && profile.role !== "admin") {
    return { error: "Only owners and admins can delete clients." };
  }

  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("workspace_id", profile.workspace_id);
  if (error) return { error: error.message };

  revalidatePath("/clients");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function updateClientStageAction(clientId: string, stage: Stage) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };
  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  const { error } = await supabase
    .from("clients")
    .update({ stage, stage_entered_at: new Date().toISOString() })
    .eq("id", clientId)
    .eq("workspace_id", profile.workspace_id);
  if (error) return { error: error.message };
  revalidatePath("/pipeline");
  revalidatePath("/clients");
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
