import { createClient } from "@/lib/supabase/server";
import type { User } from "@/lib/mock-data";

export async function getCurrentProfile(): Promise<User | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, email, initials, role, invite_status, joined_at, last_active_at")
    .eq("id", user.id)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    role: data.role,
    initials: data.initials ?? data.name.slice(0, 2).toUpperCase(),
    joined_at: data.joined_at,
    last_active_at: data.last_active_at,
    invite_status: data.invite_status,
  };
}

/** Lightweight check used by the app shell to force a first-login password change. */
export async function mustChangePassword(): Promise<boolean> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase
    .from("profiles")
    .select("must_change_password")
    .eq("id", user.id)
    .maybeSingle();
  return Boolean(data?.must_change_password);
}

export async function getTeamMembers(): Promise<User[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, email, initials, role, invite_status, joined_at, last_active_at")
    .order("joined_at", { ascending: true });
  if (error) throw new Error(`getTeamMembers: ${error.message}`);
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    email: p.email,
    role: p.role,
    initials: p.initials ?? p.name.slice(0, 2).toUpperCase(),
    joined_at: p.joined_at,
    last_active_at: p.last_active_at,
    invite_status: p.invite_status,
  }));
}
