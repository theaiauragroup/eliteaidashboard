"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type CreateServiceInput = {
  name: string;
  description?: string;
  price: number;
  billing: "monthly" | "yearly" | "one_time";
  category?: string;
};

export async function createServiceAction(input: CreateServiceInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Profile not found." };

  const { error } = await supabase.from("services").insert({
    workspace_id: profile.workspace_id,
    name: input.name,
    description: input.description || null,
    price: input.price,
    billing: input.billing,
    category: input.category || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/services");
  return { ok: true };
}
