"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function changeOwnPasswordAction(newPassword: string) {
  const password = newPassword?.trim() ?? "";
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  // 1. Update the password in Supabase Auth
  const { error: pwErr } = await supabase.auth.updateUser({ password });
  if (pwErr) return { error: pwErr.message };

  // 2. Clear the must_change_password flag using admin client
  // Use admin client to guarantee the update bypasses any RLS caching issues
  const admin = createAdminClient();
  const { error: profErr } = await admin
    .from("profiles")
    .update({
      must_change_password: false,
      password_changed_at: new Date().toISOString(),
      invite_status: "active",
    })
    .eq("id", user.id);
  if (profErr) return { error: profErr.message };

  // 3. Sign out completely so the session is fresh on next login
  // This forces the user to log in again which re-reads must_change_password=false
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  return { ok: true as const };
}
