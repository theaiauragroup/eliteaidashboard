import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!from || !to) {
    return NextResponse.json({ error: "Missing from/to" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(`
      id, client_id, type, title, start_at, duration_minutes,
      client:clients ( company ),
      owner:profiles!calendar_events_owner_id_fkey ( name )
    `)
    .gte("start_at", from)
    .lt("start_at", to)
    .order("start_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const events = (data ?? []).map((r: any) => {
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

  return NextResponse.json({ events });
}
