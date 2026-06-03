"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type CreateEventInput = {
  title: string;
  type: "call" | "demo" | "email" | "internal";
  date: string;       // YYYY-MM-DD
  time: string;       // HH:MM
  duration_minutes: number;
  client_id?: string | null;
};

export async function createEventAction(input: CreateEventInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  const start_at = new Date(`${input.date}T${input.time}:00`).toISOString();

  const { error } = await supabase.from("calendar_events").insert({
    workspace_id: profile.workspace_id,
    owner_id: user.id,
    title: input.title,
    type: input.type,
    start_at,
    duration_minutes: input.duration_minutes,
    client_id: input.client_id || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  return { ok: true as const };
}

export async function deleteEventAction(eventId: string) {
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
    .from("calendar_events")
    .delete()
    .eq("id", eventId)
    .eq("workspace_id", profile.workspace_id);

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  return { ok: true as const };
}
