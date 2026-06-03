import { createClient } from "@/lib/supabase/server";
import type { Activity } from "@/lib/mock-data";

type ActivityRow = {
  id: string;
  client_id: string;
  type: Activity["type"];
  body: string;
  created_at: string;
  author: { name: string } | null;
};

export async function getActivitiesByClient(clientId: string): Promise<Activity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activities")
    .select(`
      id, client_id, type, body, created_at,
      author:profiles!activities_author_id_fkey ( name )
    `)
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getActivitiesByClient: ${error.message}`);
  return (data as unknown as ActivityRow[]).map((r) => ({
    id: r.id,
    deal_id: r.client_id,
    type: r.type,
    body: r.body,
    created_at: r.created_at,
    author: r.author?.name ?? "",
  }));
}
