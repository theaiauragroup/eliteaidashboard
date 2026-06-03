"use client";

import { useState, useTransition, useEffect } from "react";
import { Plus, ChevronLeft, ChevronRight, Calendar as CalIcon, Phone, Video, Mail, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarEvent } from "@/lib/data/calendar";
import { createEventAction } from "@/lib/actions/calendar";
import { useToast } from "@/components/toast";

const TYPE_META = {
  call:     { label: "Call",     color: "border-cool/40 bg-cool/10 text-cool",         icon: Phone   },
  demo:     { label: "Demo",     color: "border-accent/40 bg-accent-soft text-accent",  icon: Video   },
  email:    { label: "Email",    color: "border-violet/40 bg-violet/10 text-violet",    icon: Mail    },
  internal: { label: "Internal", color: "border-warn/40 bg-warn/10 text-warn",          icon: CalIcon },
} as const;

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

type Client = { id: string; name: string };

type Props = {
  initialEvents: CalendarEvent[];
  clients: Client[];
  todayIdx: number;
  initialWeekDates: string[];
};

function mondayOf(offset: number): Date {
  const today = new Date();
  const day = today.getDay();
  const monday = new Date(today);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(today.getDate() - ((day + 6) % 7) + offset * 7);
  return monday;
}

function weekDatesFrom(monday: Date): Date[] {
  return DAYS.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function CalendarClient({ initialEvents, clients, todayIdx }: Props) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  // KEY FIX: keep events in state so they update after create + week change
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
  const toast = useToast();

  const monday = mondayOf(weekOffset);
  const weekDates = weekDatesFrom(monday);
  const isCurrentWeek = weekOffset === 0;

  // Form state
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"call" | "demo" | "email" | "internal">("call");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("10:00");
  const [duration, setDuration] = useState(30);
  const [clientId, setClientId] = useState("");

  // Re-fetch events whenever week changes
  useEffect(() => {
    if (weekOffset === 0) {
      setEvents(initialEvents);
      return;
    }
    setLoading(true);
    const mon = mondayOf(weekOffset);
    const nextMon = new Date(mon);
    nextMon.setDate(mon.getDate() + 7);

    fetch(
      `/api/calendar-events?from=${mon.toISOString()}&to=${nextMon.toISOString()}`
    )
      .then((r) => r.json())
      .then((data) => {
        setEvents(data.events ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [weekOffset]);

  // When initialEvents updates (after router.refresh on current week), sync state
  useEffect(() => {
    if (weekOffset === 0) setEvents(initialEvents);
  }, [initialEvents]);

  function resetForm() {
    setTitle(""); setType("call");
    setDate(new Date().toISOString().slice(0, 10));
    setTime("10:00"); setDuration(30); setClientId("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    startTransition(async () => {
      const result = await createEventAction({
        title: title.trim(),
        type,
        date,
        time,
        duration_minutes: duration,
        client_id: clientId || null,
      });

      if (result.error) {
        toast.push({ type: "error", title: "Could not create event", description: result.error });
        return;
      }

      // Build optimistic event and add to state immediately
      const start = new Date(`${date}T${time}:00`);
      const eventMonday = mondayOf(weekOffset);
      const eventWeekDay = (start.getDay() + 6) % 7;
      // Only show on grid if it's in the currently viewed week
      const eventMonStart = new Date(eventMonday);
      const eventMonEnd = new Date(eventMonday);
      eventMonEnd.setDate(eventMonday.getDate() + 7);
      if (start >= eventMonStart && start < eventMonEnd) {
        const optimistic: CalendarEvent = {
          id: `tmp-${Date.now()}`,
          client_id: clientId || null,
          client: clients.find((c) => c.id === clientId)?.name ?? "—",
          type,
          title: title.trim(),
          day: eventWeekDay,
          startHour: start.getHours() + start.getMinutes() / 60,
          duration,
          owner: "",
        };
        setEvents((prev) => [...prev, optimistic]);
      }

      toast.push({ type: "success", title: "Event created" });
      setShowModal(false);
      resetForm();

      // If viewing current week, re-fetch to get real ID from server
      if (weekOffset === 0) {
        const mon = mondayOf(0);
        const nextMon = new Date(mon);
        nextMon.setDate(mon.getDate() + 7);
        fetch(`/api/calendar-events?from=${mon.toISOString()}&to=${nextMon.toISOString()}`)
          .then((r) => r.json())
          .then((data) => setEvents(data.events ?? []));
      }
    });
  }

  const inputCls = "w-full px-3 py-2 bg-bg border border-border text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent/50 transition-colors";
  const selectCls = "w-full px-3 py-2 bg-bg border border-border text-[13px] text-ink focus:outline-none focus:border-accent/50 transition-colors";

  return (
    <>
      {/* Header controls */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="flex items-center card-surface">
            <button
              onClick={() => setWeekOffset((o) => o - 1)}
              className="px-2 py-2 text-ink-mute hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div className="px-3 py-2 text-[12px] font-mono uppercase tracking-wider text-ink border-x border-border min-w-[160px] text-center">
              {isCurrentWeek
                ? "This week"
                : `${weekDates[0].toLocaleDateString("en", { month: "short", day: "numeric" })} – ${weekDates[6].toLocaleDateString("en", { month: "short", day: "numeric" })}`}
            </div>
            <button
              onClick={() => setWeekOffset((o) => o + 1)}
              className="px-2 py-2 text-ink-mute hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {!isCurrentWeek && (
            <button
              onClick={() => setWeekOffset(0)}
              className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-ink-mute hover:text-ink card-surface hover:bg-surface-hover transition-colors"
            >
              Today
            </button>
          )}
          {loading && <Loader2 className="h-3.5 w-3.5 text-ink-faint animate-spin" />}
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-accent hover:bg-accent-strong text-white text-[12px] font-mono uppercase tracking-wider transition-colors"
        >
          <Plus className="h-3 w-3" /> New event
        </button>
      </div>

      {/* Calendar grid */}
      <div className="card-surface overflow-auto">
        <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border bg-bg-elevated min-w-[600px]">
          <div className="px-2 py-3" />
          {DAYS.map((d, i) => {
            const isToday = isCurrentWeek && i === todayIdx;
            return (
              <div key={d} className={cn("px-3 py-3 text-center border-l border-border", isToday && "bg-accent-soft")}>
                <div className="text-[10px] font-mono uppercase tracking-wider text-ink-mute">{d}</div>
                <div className={cn("display text-[20px] mt-0.5", isToday ? "text-accent" : "text-ink")}>
                  {weekDates[i].getDate()}
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative grid grid-cols-[60px_repeat(7,1fr)] min-w-[600px]">
          <div className="border-r border-border">
            {HOURS.map((h) => (
              <div key={h} className="h-16 px-2 py-1 text-[10px] font-mono text-ink-faint tabular border-b border-border">
                {h > 12 ? `${h - 12}p` : h === 12 ? "12p" : `${h}a`}
              </div>
            ))}
          </div>
          {DAYS.map((_, dayIdx) => {
            const isToday = isCurrentWeek && dayIdx === todayIdx;
            return (
              <div key={dayIdx} className={cn("relative border-l border-border", isToday && "bg-accent-soft/30")}>
                {HOURS.map((_, hIdx) => (
                  <div key={hIdx} className="h-16 border-b border-border/60" />
                ))}
                {events.filter((e) => e.day === dayIdx).map((e) => {
                  const meta = TYPE_META[e.type];
                  const Icon = meta.icon;
                  const top = (e.startHour - HOURS[0]) * 64;
                  const height = Math.max((e.duration / 60) * 64, 28);
                  return (
                    <div
                      key={e.id}
                      style={{ top, height, position: "absolute" }}
                      className={cn("left-1 right-1 border p-1.5 cursor-pointer hover:scale-[1.02] transition-transform overflow-hidden", meta.color)}
                    >
                      <div className="flex items-center gap-1 mb-0.5">
                        <Icon className="h-2.5 w-2.5 shrink-0" strokeWidth={2} />
                        <div className="text-[10px] font-mono uppercase tracking-wider truncate">{meta.label}</div>
                      </div>
                      <div className="text-[11px] text-ink leading-tight font-medium truncate">{e.client}</div>
                      <div className="text-[10px] text-ink-mute leading-tight truncate">{e.title}</div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 text-[11px] text-ink-faint font-mono">
        {events.length} event{events.length === 1 ? "" : "s"} this week
      </div>

      {/* New Event Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-surface border border-border w-full max-w-md mx-4 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <div className="eyebrow mb-0.5">Schedule</div>
                <h2 className="text-[15px] font-semibold text-ink">New event</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="text-ink-mute hover:text-ink transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
              <div>
                <label className="eyebrow mb-1.5 block">Title <span className="text-bad">*</span></label>
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Discovery call with Acme Corp"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="eyebrow mb-1.5 block">Type</label>
                <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className={selectCls}>
                  <option value="call">Call</option>
                  <option value="demo">Demo</option>
                  <option value="email">Email</option>
                  <option value="internal">Internal</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="eyebrow mb-1.5 block">Date <span className="text-bad">*</span></label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="eyebrow mb-1.5 block">Time <span className="text-bad">*</span></label>
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="eyebrow mb-1.5 block">Duration</label>
                <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={selectCls}>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={90}>1.5 hours</option>
                  <option value={120}>2 hours</option>
                </select>
              </div>

              {clients.length > 0 && (
                <div>
                  <label className="eyebrow mb-1.5 block">Client <span className="text-ink-faint">(optional)</span></label>
                  <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={selectCls}>
                    <option value="">No client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="px-4 py-2 text-[12px] font-mono uppercase tracking-wider text-ink-mute hover:text-ink transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!title.trim() || !date || !time || isPending}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-strong disabled:opacity-40 disabled:cursor-not-allowed text-white text-[12px] font-mono uppercase tracking-wider transition-colors"
                >
                  {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                  {isPending ? "Saving…" : "Create event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
