import { createClient } from "@/lib/supabase/server";

export type CalendarEvent = {
  id: string;
  client_id: string | null;
  client: string;
  type: "call" | "demo" | "email" | "internal";
  title: string;
  day: number;
  startHour: number;
  duration: number;
  owner: string;
};

function mondayOfThisWeek(): Date {
  const today = new Date();
  const day = today.getDay();
  const monday = new Date(today);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(today.getDate() - ((day + 6) % 7));
  return monday;
}

export async function getCurrentWeekEvents(): Promise<CalendarEvent[]> {
  const supabase = await createClient();
  const monday = mondayOfThisWeek();
  const nextMonday = new Date(monday);
  nextMonday.setDate(monday.getDate() + 7);

  const { data, error } = await supabase
    .from("calendar_events")
    .select(`
      id, client_id, type, title, start_at, duration_minutes,
      client:clients ( company ),
      owner:profiles!calendar_events_owner_id_fkey ( name )
    `)
    .gte("start_at", monday.toISOString())
    .lt("start_at", nextMonday.toISOString())
    .order("start_at", { ascending: true });
  if (error) throw new Error(`getCurrentWeekEvents: ${error.message}`);

  return (data as unknown as Array<{
    id: string;
    client_id: string | null;
    type: CalendarEvent["type"];
    title: string;
    start_at: string;
    duration_minutes: number;
    client: { company: string } | null;
    owner: { name: string } | null;
  }>).map((r) => {
    const start = new Date(r.start_at);
    const day = (start.getDay() + 6) % 7;
    const startHour = start.getHours() + start.getMinutes() / 60;
    return {
      id: r.id,
      client_id: r.client_id,
      client: r.client?.company ?? "—",
      type: r.type,
      title: r.title,
      day,
      startHour,
      duration: r.duration_minutes,
      owner: r.owner?.name ?? "",
    };
  });
}
