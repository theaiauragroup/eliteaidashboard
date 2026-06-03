"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function sendMessageAction(clientId: string, body: string) {
  const text = body.trim();
  if (!text) return { error: "Message cannot be empty." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  const { error } = await supabase.from("messages").insert({
    workspace_id: profile.workspace_id,
    client_id: clientId,
    author_id: user.id,
    body: text,
  });
  if (error) return { error: error.message };

  revalidatePath("/messages");
  return { ok: true as const };
}
