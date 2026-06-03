"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateProfileAction(input: { name: string; email: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const initials =
    input.name
      .split(/\s+/)
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "??";

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({ name: input.name, email: input.email, initials })
    .eq("id", user.id);
  if (profileErr) return { error: profileErr.message };

  if (input.email !== user.email) {
    const { error: emailErr } = await supabase.auth.updateUser({ email: input.email });
    if (emailErr) return { error: emailErr.message };
  }

  revalidatePath("/settings");
  return { ok: true };
}
