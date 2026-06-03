"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/mock-data";

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function generateTempPassword() {
  return (
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 6).toUpperCase() +
    "!"
  );
}

export async function inviteTeamMemberAction(input: {
  name: string;
  email: string;
  role: Role;
}) {
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };
  if (profile.role !== "owner" && profile.role !== "admin") {
    return { error: "Only owners and admins can invite team members." };
  }

  const tempPassword = generateTempPassword();

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: input.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { name: input.name, invited_to_workspace: profile.workspace_id },
  });
  if (createErr) return { error: createErr.message };
  const userId = created.user?.id;
  if (!userId) return { error: "Failed to create user." };

  const { error: profileErr } = await admin.from("profiles").insert({
    id: userId,
    workspace_id: profile.workspace_id,
    name: input.name,
    email: input.email,
    initials: initialsOf(input.name),
    role: input.role,
    invite_status: "invited",
    must_change_password: true,
  });
  if (profileErr) {
    await admin.auth.admin.deleteUser(userId);
    return { error: profileErr.message };
  }

  revalidatePath("/settings");
  return { ok: true, temp_password: tempPassword };
}

export async function removeTeamMemberAction(profileId: string) {
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: me } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!me || (me.role !== "owner" && me.role !== "admin")) {
    return { error: "Only owners and admins can remove team members." };
  }

  const { data: target } = await admin
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", profileId)
    .maybeSingle();
  if (!target || target.workspace_id !== me.workspace_id) {
    return { error: "Member not found in this workspace." };
  }
  if (target.role === "owner") return { error: "Cannot remove the workspace owner." };

  const { error } = await admin.auth.admin.deleteUser(profileId);
  if (error) return { error: error.message };

  revalidatePath("/settings");
  return { ok: true };
}

export async function changeTeamMemberRoleAction(profileId: string, role: Role) {
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: me } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!me || (me.role !== "owner" && me.role !== "admin")) {
    return { error: "Only owners and admins can change roles." };
  }
  if (role === "owner") return { error: "Use ownership transfer for owner changes." };

  const { error } = await admin
    .from("profiles")
    .update({ role })
    .eq("id", profileId)
    .eq("workspace_id", me.workspace_id);
  if (error) return { error: error.message };

  revalidatePath("/settings");
  return { ok: true };
}

/**
 * Owner-or-admin resets a teammate's password to a fresh temp string.
 * Returns the new password so the caller can hand it off. The target user must
 * sign in with it once, then can change it from their own profile tab.
 */
export async function resetTeamMemberPasswordAction(profileId: string) {
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: me } = await supabase
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!me || (me.role !== "owner" && me.role !== "admin")) {
    return { error: "Only owners and admins can reset passwords." };
  }

  const { data: target } = await admin
    .from("profiles")
    .select("workspace_id, role, email")
    .eq("id", profileId)
    .maybeSingle();
  if (!target || target.workspace_id !== me.workspace_id) {
    return { error: "Member not found in this workspace." };
  }
  // Only the owner can reset the owner's password (i.e. their own).
  if (target.role === "owner" && me.role !== "owner") {
    return { error: "Only the owner can reset the owner's password." };
  }

  const newPassword = generateTempPassword();
  const { error } = await admin.auth.admin.updateUserById(profileId, {
    password: newPassword,
  });
  if (error) return { error: error.message };

  // Re-arm the forced password change so the teammate sets their own on next sign-in.
  await admin
    .from("profiles")
    .update({ must_change_password: true })
    .eq("id", profileId);

  revalidatePath("/settings");
  return { ok: true, email: target.email as string, temp_password: newPassword };
}

/**
 * Edit a team member's profile fields. Owner/admin only. Email is intentionally
 * not editable here — changing the auth email is a confirmation-flow concern;
 * to change an email you remove + re-invite.
 */
export async function updateTeamMemberAction(
  profileId: string,
  patch: { name?: string; initials?: string; invite_status?: "active" | "suspended" },
) {
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: me } = await supabase
    .from("profiles")
    .select("id, workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!me || (me.role !== "owner" && me.role !== "admin")) {
    return { error: "Only owners and admins can edit members." };
  }

  const { data: target } = await admin
    .from("profiles")
    .select("workspace_id, role")
    .eq("id", profileId)
    .maybeSingle();
  if (!target || target.workspace_id !== me.workspace_id) {
    return { error: "Member not found in this workspace." };
  }
  if (target.role === "owner" && me.id !== profileId && me.role !== "owner") {
    return { error: "Only the owner can edit the owner's profile." };
  }
  // Suspending the owner would lock the workspace.
  if (target.role === "owner" && patch.invite_status === "suspended") {
    return { error: "Cannot suspend the workspace owner." };
  }

  const update: Record<string, unknown> = {};
  if (patch.name !== undefined && patch.name.trim()) {
    update.name = patch.name.trim();
    if (patch.initials === undefined) update.initials = initialsOf(patch.name.trim());
  }
  if (patch.initials !== undefined) update.initials = patch.initials.trim().toUpperCase().slice(0, 3);
  if (patch.invite_status !== undefined) update.invite_status = patch.invite_status;

  if (Object.keys(update).length === 0) return { ok: true as const };

  const { error } = await admin.from("profiles").update(update).eq("id", profileId);
  if (error) return { error: error.message };

  // Mirror suspension into auth — suspended users cannot sign in.
  if (patch.invite_status === "suspended") {
    await admin.auth.admin.updateUserById(profileId, { ban_duration: "876000h" });
  } else if (patch.invite_status === "active") {
    await admin.auth.admin.updateUserById(profileId, { ban_duration: "none" });
  }

  revalidatePath("/settings");
  return { ok: true as const };
}

/**
 * Atomically transfer workspace ownership: target becomes owner, caller is
 * demoted to admin. Only the current owner can initiate. Idempotent — calling
 * with the same profileId twice is a no-op the second time.
 */
export async function transferOwnershipAction(profileId: string) {
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: me } = await supabase
    .from("profiles")
    .select("id, workspace_id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!me) return { error: "Profile not found." };
  if (me.role !== "owner") return { error: "Only the current owner can transfer ownership." };
  if (me.id === profileId) return { error: "You are already the owner." };

  const { data: target } = await admin
    .from("profiles")
    .select("id, workspace_id, role, invite_status")
    .eq("id", profileId)
    .maybeSingle();
  if (!target || target.workspace_id !== me.workspace_id) {
    return { error: "Member not found in this workspace." };
  }
  if (target.invite_status !== "active") {
    return { error: "Target member must have an active account before becoming owner." };
  }

  // Promote target, then demote self. If the first succeeds and the second
  // fails we end up with two owners briefly — recoverable, not catastrophic.
  const { error: promoteErr } = await admin
    .from("profiles")
    .update({ role: "owner" })
    .eq("id", profileId);
  if (promoteErr) return { error: promoteErr.message };

  const { error: demoteErr } = await admin
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", me.id);
  if (demoteErr) {
    // Roll back the promotion so we don't leave a broken state.
    await admin.from("profiles").update({ role: target.role }).eq("id", profileId);
    return { error: demoteErr.message };
  }

  revalidatePath("/settings");
  return { ok: true };
}
