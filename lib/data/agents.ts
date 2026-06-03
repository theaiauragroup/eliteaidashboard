import { createClient } from "@/lib/supabase/server";

export type AgentRuntime = {
  id: string;
  client_id: string;
  client_name: string;
  service_name: string;
  service_category: string;
  status: "online" | "offline" | "degraded";
  calls_today: number;
  messages_today: number;
  leads_captured_today: number;
  appointments_booked_today: number;
  last_event: string;
  last_event_at: string | null;
};

type AgentRow = {
  id: string;
  client_id: string;
  name: string;
  category: string | null;
  status: AgentRuntime["status"];
  calls_today: number;
  messages_today: number;
  leads_captured_today: number;
  appointments_booked_today: number;
  last_event: string | null;
  last_event_at: string | null;
  client: { company: string } | null;
};

export async function getAgents(): Promise<AgentRuntime[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_agents")
    .select(`
      id, client_id, name, category, status,
      calls_today, messages_today, leads_captured_today, appointments_booked_today,
      last_event, last_event_at,
      client:clients ( company )
    `)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getAgents: ${error.message}`);
  return ((data as unknown as AgentRow[]) ?? []).map((r) => ({
    id: r.id,
    client_id: r.client_id,
    client_name: r.client?.company ?? "—",
    service_name: r.name,
    service_category: r.category ?? "Other",
    status: r.status,
    calls_today: r.calls_today,
    messages_today: r.messages_today,
    leads_captured_today: r.leads_captured_today,
    appointments_booked_today: r.appointments_booked_today,
    last_event: r.last_event ?? "",
    last_event_at: r.last_event_at,
  }));
}
