import { PageHeader } from "@/components/page-header";
import { getCurrentWeekEvents } from "@/lib/data/calendar";
import { createClient } from "@/lib/supabase/server";
import { CalendarClient } from "./calendar-client";

export default async function CalendarPage() {
  const supabase = await createClient();

  const [events, clientsRes] = await Promise.all([
    getCurrentWeekEvents(),
    supabase
      .from("clients")
      .select("id, company")
      .order("company", { ascending: true }),
  ]);

  const clients = (clientsRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.company,
  }));

  const today = new Date();
  const todayIdx = (today.getDay() + 6) % 7;
  const weekDates: string[] = [];

  return (
    <div>
      <PageHeader
        eyebrow="Schedule"
        title="Calendar"
        subtitle="Calls, demos, follow-ups. Synced across your team."
      />
      <CalendarClient
        initialEvents={events}
        clients={clients}
        todayIdx={todayIdx}
        initialWeekDates={weekDates}
      />
    </div>
  );
}
