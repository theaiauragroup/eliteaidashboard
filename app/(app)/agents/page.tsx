import { PageHeader } from "@/components/page-header";
import { getAgents } from "@/lib/data/agents";
import Link from "next/link";
import {
  Bot,
  Phone,
  MessageSquare,
  Globe,
  Radio,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

function categoryIcon(category: string) {
  if (category === "Voice") return Phone;
  if (category === "Messaging") return MessageSquare;
  if (category === "Web") return Globe;
  return Bot;
}

function relativeTime(iso: string | null) {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const STATUS_META = {
  online: {
    label: "Online",
    color: "text-good border-good/40",
    dot: "bg-good",
    pulse: true,
  },
  offline: {
    label: "Offline",
    color: "text-ink-mute border-ink-faint/40",
    dot: "bg-ink-faint",
    pulse: false,
  },
  degraded: {
    label: "Degraded",
    color: "text-warn border-warn/40",
    dot: "bg-warn",
    pulse: true,
  },
} as const;

export default async function AgentsPage() {
  const agents = await getAgents();
  const online = agents.filter((a) => a.status === "online");
  const totalCallsToday = agents.reduce((s, a) => s + a.calls_today, 0);
  const totalLeadsToday = agents.reduce((s, a) => s + a.leads_captured_today, 0);
  const totalApptsToday = agents.reduce(
    (s, a) => s + a.appointments_booked_today,
    0
  );

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="AI Agents"
        subtitle="Live status of every deployed AI agent across your customer base. Real-time activity, conversion stats, alerts."
        actions={
          <div className="inline-flex items-center gap-1.5 px-3 py-2 card-surface text-[11px] font-mono uppercase tracking-wider text-ink-mute">
            <Radio className="h-3 w-3 text-good pulse-dot" />
            Live · {online.length}/{agents.length} online
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 rise rise-1">
        <Stat label="Agents Online" value={`${online.length}`} hint={`of ${agents.length} deployed`} accent />
        <Stat label="Calls Today" value={totalCallsToday.toString()} hint="Across all voice agents" />
        <Stat label="Leads Captured" value={totalLeadsToday.toString()} hint="Today" />
        <Stat label="Appointments Booked" value={totalApptsToday.toString()} hint="Today" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rise rise-2">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="eyebrow mb-1.5">Deployments</div>
              <h2 className="text-[16px] font-semibold text-ink">
                Every agent, every client
              </h2>
            </div>
          </div>
          {agents.length === 0 ? (
            <div className="border border-dashed border-border bg-surface/40 p-12 text-center">
              <Bot className="h-7 w-7 mx-auto text-ink-faint mb-3" strokeWidth={1.5} />
              <div className="text-[13px] text-ink mb-1">No AI agents deployed yet</div>
              <div className="text-[11px] text-ink-mute font-mono">
                Agents appear here once you provision them for a client.
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {agents.map((agent) => {
              const meta = STATUS_META[agent.status];
              const Icon = categoryIcon(agent.service_category);
              return (
                <Link
                  key={agent.id}
                  href={`/clients/${agent.client_id}`}
                  className="card-surface p-4 hover:border-accent/40 hover:bg-surface-hover transition-colors group block"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-9 w-9 shrink-0 border border-border bg-bg grid place-items-center text-accent">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-ink truncate group-hover:text-accent transition-colors">
                          {agent.client_name}
                        </div>
                        <div className="text-[11px] text-ink-mute truncate">
                          {agent.service_name}
                        </div>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-1.5 py-0.5 border text-[10px] font-mono uppercase tracking-wider",
                        meta.color
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          meta.dot,
                          meta.pulse && "pulse-dot"
                        )}
                      />
                      {meta.label}
                    </span>
                  </div>

                  {agent.status !== "offline" && (
                    <div className="grid grid-cols-3 gap-2 mb-3 pb-3 border-b border-border">
                      <Mini value={agent.calls_today} label="Calls" />
                      <Mini value={agent.leads_captured_today} label="Leads" />
                      <Mini value={agent.appointments_booked_today} label="Booked" />
                    </div>
                  )}

                  <div className="flex items-start gap-2">
                    {agent.status === "offline" ? (
                      <AlertCircle className="h-3 w-3 text-ink-faint mt-0.5 shrink-0" />
                    ) : (
                      <Radio className="h-3 w-3 text-good mt-0.5 shrink-0 pulse-dot" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[12px] text-ink-dim truncate">
                        {agent.last_event}
                      </div>
                      <div className="text-[10px] text-ink-faint font-mono">
                        {relativeTime(agent.last_event_at)}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          )}
        </div>

        <div className="lg:col-span-1 rise rise-3">
          <div className="mb-3">
            <div className="eyebrow mb-1.5">Live Feed</div>
            <h2 className="text-[16px] font-semibold text-ink">
              Activity stream
            </h2>
          </div>
          <div className="card-surface">
            {agents
              .filter((a) => a.status !== "offline" && a.last_event)
              .slice(0, 12)
              .map((a) => {
                const Icon = categoryIcon(a.service_category);
                return (
                  <div
                    key={a.id + "-feed"}
                    className="flex items-start gap-2.5 p-3 border-b border-border last:border-b-0"
                  >
                    <div className="h-7 w-7 shrink-0 border border-border bg-bg grid place-items-center text-accent">
                      <Icon className="h-3 w-3" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] text-ink truncate">
                        {a.client_name}
                      </div>
                      <div className="text-[11px] text-ink-mute leading-snug">
                        {a.last_event}
                      </div>
                      <div className="text-[10px] text-ink-faint font-mono mt-0.5">
                        {relativeTime(a.last_event_at)}
                      </div>
                    </div>
                  </div>
                );
              })}
            {agents.filter((a) => a.status !== "offline" && a.last_event).length === 0 && (
              <div className="px-3 py-6 text-center text-[11px] text-ink-faint font-mono">
                No live activity yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className="card-surface p-4">
      <div className="eyebrow mb-2">{label}</div>
      <div
        className={cn(
          "display tabular leading-none text-[28px]",
          accent ? "text-accent" : "text-ink"
        )}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-1.5 text-[11px] text-ink-mute font-mono">{hint}</div>
      )}
    </div>
  );
}

function Mini({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="display tabular text-[18px] text-ink leading-none">
        {value}
      </div>
      <div className="text-[10px] text-ink-faint font-mono uppercase tracking-wider mt-0.5">
        {label}
      </div>
    </div>
  );
}
