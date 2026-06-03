import { createClient } from "@/lib/supabase/server";
import type { Service } from "@/lib/mock-data";

export async function getServices(): Promise<Service[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, name, description, price, billing, category")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getServices: ${error.message}`);
  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description ?? "",
    price: Number(s.price ?? 0),
    billing: s.billing,
    category: s.category ?? "",
  }));
}
