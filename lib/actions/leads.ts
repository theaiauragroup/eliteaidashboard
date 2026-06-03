"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { LeadSource, LeadStage } from "@/lib/mock-data";

export type CreateLeadInput = {
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
  stage?: LeadStage;
  source?: LeadSource;
  source_detail?: string;
  owner_id?: string | null;
  notes?: string;
};

async function workspaceForUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." as const };
  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." as const };
  return {
    supabase,
    workspace_id: profile.workspace_id as string,
    role: profile.role as string,
    user_id: user.id,
  };
}

export async function createLeadAction(input: CreateLeadInput) {
  const ctx = await workspaceForUser();
  if ("error" in ctx) return { error: ctx.error };

  const { data, error } = await ctx.supabase
    .from("leads")
    .insert({
      workspace_id: ctx.workspace_id,
      name: input.name?.trim() || null,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
      company: input.company?.trim() || null,
      stage: input.stage ?? "new",
      source: input.source ?? "manual",
      source_detail: input.source_detail?.trim() || null,
      owner_id: input.owner_id ?? null,
      notes: input.notes?.trim() || null,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  revalidatePath("/leads");
  revalidatePath("/dashboard");
  return { ok: true as const, id: data.id };
}

export async function updateLeadStageAction(leadId: string, stage: LeadStage) {
  const ctx = await workspaceForUser();
  if ("error" in ctx) return { error: ctx.error };
  const { error } = await ctx.supabase
    .from("leads")
    .update({ stage })
    .eq("id", leadId)
    .eq("workspace_id", ctx.workspace_id);
  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export type UpdateLeadInput = {
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
  source?: LeadSource;
  source_detail?: string;
  owner_id?: string | null;
  notes?: string;
  objections?: string[];
  lost_reason?: string;
};

export async function updateLeadAction(leadId: string, patch: UpdateLeadInput) {
  const ctx = await workspaceForUser();
  if ("error" in ctx) return { error: ctx.error };
  const update: Record<string, unknown> = {};
  if (patch.name !== undefined)          update.name          = patch.name.trim() || null;
  if (patch.phone !== undefined)         update.phone         = patch.phone.trim() || null;
  if (patch.email !== undefined)         update.email         = patch.email.trim() || null;
  if (patch.company !== undefined)       update.company       = patch.company.trim() || null;
  if (patch.source !== undefined)        update.source        = patch.source;
  if (patch.source_detail !== undefined) update.source_detail = patch.source_detail.trim() || null;
  if (patch.owner_id !== undefined)      update.owner_id      = patch.owner_id;
  if (patch.notes !== undefined)         update.notes         = patch.notes.trim() || null;
  if (patch.objections !== undefined)    update.objections    = patch.objections;
  if (patch.lost_reason !== undefined)   update.lost_reason   = patch.lost_reason.trim() || null;

  const { error } = await ctx.supabase
    .from("leads")
    .update(update)
    .eq("id", leadId)
    .eq("workspace_id", ctx.workspace_id);
  if (error) return { error: error.message };

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
  return { ok: true as const };
}

export async function addLeadNoteAction(leadId: string, body: string) {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Note cannot be empty." };

  const ctx = await workspaceForUser();
  if ("error" in ctx) return { error: ctx.error };

  const { error } = await ctx.supabase.from("activities").insert({
    workspace_id: ctx.workspace_id,
    lead_id: leadId,
    type: "note",
    body: trimmed,
    author_id: ctx.user_id,
    direction: "internal",
  });
  if (error) return { error: error.message };

  revalidatePath(`/leads/${leadId}`);
  return { ok: true as const };
}

/** Permanently delete a lead. Owners and admins only. */
export async function deleteLeadAction(leadId: string) {
  const ctx = await workspaceForUser();
  if ("error" in ctx) return { error: ctx.error };
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can delete leads." };
  }

  const { error } = await ctx.supabase
    .from("leads")
    .delete()
    .eq("id", leadId)
    .eq("workspace_id", ctx.workspace_id);
  if (error) return { error: error.message };

  revalidatePath("/leads");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

/** Convert a lead to a client (deal). Idempotent — second call returns existing. */
export async function convertLeadToClientAction(leadId: string) {
  const ctx = await workspaceForUser();
  if ("error" in ctx) return { error: ctx.error };

  const { data: lead, error: leadErr } = await ctx.supabase
    .from("leads")
    .select("id, name, phone, email, company, owner_id, source, source_detail, converted_client_id")
    .eq("id", leadId)
    .maybeSingle();
  if (leadErr) return { error: leadErr.message };
  if (!lead) return { error: "Lead not found." };
  if (lead.converted_client_id) {
    return { ok: true as const, id: lead.converted_client_id, already: true };
  }

  const { data: client, error: clientErr } = await ctx.supabase
    .from("clients")
    .insert({
      workspace_id: ctx.workspace_id,
      company: lead.company || lead.name || "Untitled",
      contact_name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || null,
      stage: "qualified",
      owner_id: lead.owner_id,
      source: lead.source_detail || lead.source,
    })
    .select("id")
    .single();
  if (clientErr) return { error: clientErr.message };

  await ctx.supabase
    .from("leads")
    .update({ converted_client_id: client.id, stage: "won" })
    .eq("id", leadId);

  revalidatePath("/leads");
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/clients");
  revalidatePath("/pipeline");
  return { ok: true as const, id: client.id, already: false };
}
