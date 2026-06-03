import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import {
  Deal,
  SALES_STAGES,
  POST_SALE_STAGES,
  LEAD_SOURCE_LABELS,
} from "@/lib/mock-data";
import { getClients } from "@/lib/data/clients";
import { getTeamMembers } from "@/lib/data/profile";
import {
  getObjectionStats,
  getRecentLostLeads,
  getLeadSourceStats,
  getLeads,
} from "@/lib/data/leads";
import { formatCurrency, formatDate, formatPhone } from "@/lib/utils";
import {
  BarChart3,
  Users,
  Target,
  AlertTriangle,
  XCircle,
  Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExportCSVButton } from "./export-csv-button";

// Fix Issue 2: normalise source to lowercase+trim so "Referral" and "referral" merge
function bySource(deals: Deal[]) {
  const sourceMap = new Map<string, { raw: string; deals: Deal[] }>();
  for (const d of deals) {
    if (!d.source) continue;
    const key = d.source.toLowerCase().trim();
    if (!sourceMap.has(key)) sourceMap.set(key, { raw: d.source, deals: [] });
    sourceMap.get(key)!.deals.push(d);
  }
  return Array.from(sourceMap.values()).map(({ raw, deals: ds }) => {
    const won = ds.filter((d) => POST_SALE_STAGES.includes(d.stage)).length;
    const closed = won + ds.filter((d) => d.stage === "lost").length;
    return {
      source: raw,
      total: ds.length,
      won,
      value: ds
        .filter((d) => POST_SALE_STAGES.includes(d.stage))
        .reduce((s, d) => s + d.value, 0),
      win_rate: closed > 0 ? (won / closed) * 100 : 0,
    };
  }).sort((a, b) => b.value - a.value);
}

// Fix Issue 1: match by owner_id UUID not name string
type TeamMember = { id: string; name: string };
function byOwner(deals: Deal[], team: TeamMember[]) {
  return team.map(({ id, name }) => {
    const ds = deals.filter((d) => d.owner_id === id);
    const won = ds.filter((d) => POST_SALE_STAGES.includes(d.stage));
    const lost = ds.filter((d) => d.stage === "lost");
    const value = won.reduce((s, d) => s + d.value, 0);
    const closed = won.length + lost.length;
    return {
      owner: name,
      total: ds.length,
      won_count: won.length,
      lost_count: lost.length,
      value,
      win_rate: closed > 0 ? (won.length / closed) * 100 : 0,
    };
  });
}

function funnel(deals: Deal[]) {
  return SALES_STAGES.concat(["active" as const]).map((stage) => ({
    stage,
    count: deals.filter((d) => d.stage === stage).length,
  }));
}

export default async function ReportsPage() {
  const [deals, team, objections, lostLeads, leadSources, leads] = await Promise.all([
    getClients(),
    getTeamMembers(),
    getObjectionStats(),
    getRecentLostLeads(8),
    getLeadSourceStats(),
    getLeads(),
  ]);
  const sources = bySource(deals);
  const owners = byOwner(deals, team.map((t) => ({ id: t.id, name: t.name })));
  const funnelData = funnel(deals);
  const maxSourceValue = Math.max(...sources.map((s) => s.value), 1);
  const maxFunnelCount = Math.max(...funnelData.map((f) => f.count), 1);
  const maxObjectionCount = Math.max(...objections.map((o) => o.count), 1);
  const maxLeadSourceTotal = Math.max(...leadSources.map((s) => s.total), 1);

  return (
    <div>
      <PageHeader
        eyebrow="Analytics"
        title="Reports"
        subtitle="Conversion, revenue, source performance, team metrics."
        actions={
          <ExportCSVButton
            deals={deals}
            leads={leads.map((l) => ({
              name: l.name,
              phone: l.phone,
              email: l.email,
              company: l.company,
              stage: l.stage,
              source: l.source,
              lost_reason: l.lost_reason,
              objections: l.objections,
              created_at: l.created_at,
              last_activity_at: l.last_activity_at,
            }))}
          />
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6 rise rise-1">
        <div className="card-surface p-5">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <div className="eyebrow mb-1">Funnel</div>
              <h3 className="text-[15px] font-semibold text-ink">Stage conversion</h3>
            </div>
            <Target className="h-4 w-4 text-ink-faint" />
          </div>
          <div className="space-y-2.5">
            {funnelData.map((f) => {
              const w = (f.count / maxFunnelCount) * 100;
              return (
                <div key={f.stage} className="flex items-center gap-3">
                  <div className="w-32 shrink-0 text-[11px] font-mono uppercase tracking-wider text-ink-mute">
                    {f.stage.replace(/_/g, " ")}
                  </div>
                  <div className="flex-1 h-6 bg-bg-elevated relative">
                    <div
                      className="absolute inset-y-0 left-0 bg-accent transition-all"
                      style={{ width: `${w}%` }}
                    />
                    <div className="absolute inset-y-0 left-2 right-2 flex items-center justify-end text-[11px] font-mono text-ink tabular">
                      {f.count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <div className="eyebrow mb-1">Performance</div>
              <h3 className="text-[15px] font-semibold text-ink">By owner</h3>
            </div>
            <Users className="h-4 w-4 text-ink-faint" />
          </div>
          <div className="space-y-3">
            {owners.map((o) => (
              <div key={o.owner}>
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-[13px] text-ink font-semibold">{o.owner}</span>
                  <span className="text-[12px] text-ink-mute font-mono tabular">
                    {formatCurrency(o.value)} · {o.win_rate.toFixed(0)}%
                  </span>
                </div>
                <div className="flex gap-px h-3 bg-bg-elevated">
                  <div
                    className="bg-good"
                    style={{ flex: o.won_count }}
                    title={`${o.won_count} won`}
                  />
                  <div
                    className="bg-bad/60"
                    style={{ flex: o.lost_count }}
                    title={`${o.lost_count} lost`}
                  />
                  <div
                    className="bg-border-strong"
                    style={{
                      flex: o.total - o.won_count - o.lost_count,
                    }}
                  />
                </div>
                <div className="flex gap-3 mt-1 text-[10px] font-mono text-ink-faint tabular">
                  <span><span className="inline-block h-1.5 w-1.5 bg-good mr-1" />{o.won_count} won</span>
                  <span><span className="inline-block h-1.5 w-1.5 bg-bad/60 mr-1" />{o.lost_count} lost</span>
                  <span><span className="inline-block h-1.5 w-1.5 bg-border-strong mr-1" />{o.total - o.won_count - o.lost_count} open</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card-surface p-5 rise rise-2 mb-6">
        <div className="flex items-baseline justify-between mb-5">
          <div>
            <div className="eyebrow mb-1">Channels</div>
            <h3 className="text-[15px] font-semibold text-ink">Deal source effectiveness</h3>
          </div>
          <BarChart3 className="h-4 w-4 text-ink-faint" />
        </div>
        <div className="space-y-2.5">
          {sources.map((s) => {
            const w = (s.value / maxSourceValue) * 100;
            return (
              <div key={s.source}>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-[13px] text-ink">{s.source}</span>
                  <span className="text-[12px] text-ink-mute font-mono tabular">
                    {formatCurrency(s.value)} closed · {s.won}/{s.total} won
                  </span>
                </div>
                <div className="h-2.5 bg-bg-elevated">
                  <div
                    className={cn(
                      "h-full transition-all",
                      s.win_rate >= 60 ? "bg-good" : s.win_rate >= 30 ? "bg-accent" : "bg-warn"
                    )}
                    style={{ width: `${Math.max(w, 2)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============ LEAD INTELLIGENCE ============ */}
      <div className="border-t border-border pt-8 mt-10 mb-6">
        <div className="eyebrow mb-1">Pre-sale</div>
        <h2 className="display text-[32px] leading-none text-ink">Lead intelligence</h2>
        <p className="text-[13px] text-ink-mute mt-2 max-w-2xl">
          Where every inbound conversation goes, why deals stall, and what objections kill them.
          Powered by the leads table — feed the funnel before they become deals.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6 rise rise-3">
        <div className="card-surface p-5">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <div className="eyebrow mb-1">Top objections</div>
              <h3 className="text-[15px] font-semibold text-ink">
                What's killing deals
              </h3>
            </div>
            <AlertTriangle className="h-4 w-4 text-ink-faint" />
          </div>
          {objections.length === 0 ? (
            <div className="text-center py-12 text-[12px] text-ink-faint font-mono uppercase tracking-wider border border-dashed border-border">
              No objections logged yet
            </div>
          ) : (
            <div className="space-y-2.5">
              {objections.slice(0, 8).map((o) => {
                const w = (o.count / maxObjectionCount) * 100;
                return (
                  <div key={o.tag} className="flex items-center gap-3">
                    <div className="w-32 shrink-0 text-[12px] text-ink truncate">
                      {o.tag}
                    </div>
                    <div className="flex-1 h-6 bg-bg-elevated relative">
                      <div
                        className="absolute inset-y-0 left-0 bg-bad/60 transition-all"
                        style={{ width: `${w}%` }}
                      />
                      <div className="absolute inset-y-0 left-2 right-2 flex items-center justify-end text-[11px] font-mono text-ink tabular">
                        {o.count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card-surface p-5">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <div className="eyebrow mb-1">Inbound channels</div>
              <h3 className="text-[15px] font-semibold text-ink">
                Where leads come from
              </h3>
            </div>
            <Inbox className="h-4 w-4 text-ink-faint" />
          </div>
          {leadSources.length === 0 ? (
            <div className="text-center py-12 text-[12px] text-ink-faint font-mono uppercase tracking-wider border border-dashed border-border">
              No leads yet
            </div>
          ) : (
            <div className="space-y-3">
              {leadSources.map((s) => (
                <div key={s.source}>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-[13px] text-ink">{LEAD_SOURCE_LABELS[s.source]}</span>
                    <span className="text-[12px] text-ink-mute font-mono tabular">
                      {s.total} leads · {s.win_rate.toFixed(0)}% win
                    </span>
                  </div>
                  <div className="flex gap-px h-3 bg-bg-elevated">
                    <div
                      className="bg-good"
                      style={{ flex: s.won }}
                      title={`${s.won} won`}
                    />
                    <div
                      className="bg-bad/60"
                      style={{ flex: s.lost }}
                      title={`${s.lost} lost`}
                    />
                    <div
                      className="bg-border-strong"
                      style={{ flex: s.open }}
                      title={`${s.open} open`}
                    />
                  </div>
                  <div className="flex gap-3 mt-1 text-[10px] font-mono text-ink-faint tabular">
                    <span><span className="inline-block h-1.5 w-1.5 bg-good mr-1" />{s.won} won</span>
                    <span><span className="inline-block h-1.5 w-1.5 bg-bad/60 mr-1" />{s.lost} lost</span>
                    <span><span className="inline-block h-1.5 w-1.5 bg-border-strong mr-1" />{s.open} open</span>
                  </div>
                  <div className="mt-1 h-1 bg-bg-elevated">
                    <div
                      className="h-full bg-cool/60"
                      style={{ width: `${(s.total / maxLeadSourceTotal) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card-surface p-5 rise rise-4">
        <div className="flex items-baseline justify-between mb-5">
          <div>
            <div className="eyebrow mb-1">Postmortem</div>
            <h3 className="text-[15px] font-semibold text-ink">Recent lost leads</h3>
          </div>
          <XCircle className="h-4 w-4 text-ink-faint" />
        </div>
        {lostLeads.length === 0 ? (
          <div className="text-center py-12 text-[12px] text-ink-faint font-mono uppercase tracking-wider border border-dashed border-border">
            Nothing lost yet — keep it that way
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {lostLeads.map((l) => {
              const displayName = l.name || formatPhone(l.phone) || "Unknown";
              return (
                <Link
                  key={l.id}
                  href={`/leads/${l.id}`}
                  className="flex items-start gap-4 py-3 group hover:bg-bg-elevated/60 -mx-2 px-2 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[13px] text-ink group-hover:text-accent transition-colors truncate">
                        {displayName}
                      </span>
                      <span className="text-[10px] font-mono text-ink-faint uppercase tracking-wider">
                        {LEAD_SOURCE_LABELS[l.source]} · lost {formatDate(l.stage_entered_at)}
                      </span>
                    </div>
                    <p className="text-[12px] text-ink-mute mt-1 line-clamp-2">
                      {l.lost_reason || (
                        <span className="text-ink-faint italic">No reason recorded</span>
                      )}
                    </p>
                    {l.objections.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {l.objections.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-1.5 py-0.5 border border-bad/30 bg-bad/5 text-bad"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
