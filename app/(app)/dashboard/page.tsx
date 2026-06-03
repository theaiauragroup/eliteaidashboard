import { PageHeader } from "@/components/page-header";
import { StageBadge } from "@/components/stage-badge";
import { STAGES, Stage, SALES_STAGES } from "@/lib/mock-data";
import { getClients } from "@/lib/data/clients";
import { getAgreements } from "@/lib/data/agreements";
import { formatCurrency, daysAgo } from "@/lib/utils";
import Link from "next/link";
import { PipelineChart } from "./pipeline-chart";
import { ArrowUpRight, TrendingUp, DollarSign, Percent, Users } from "lucide-react";

export default async function DashboardPage() {
  const [deals, agreements] = await Promise.all([getClients(), getAgreements()]);

  const salesDeals = deals.filter((d) => SALES_STAGES.includes(d.stage));
  const activeAccounts = deals.filter((d) => d.stage === "active");
  const inDev = deals.filter((d) => d.stage === "in_development");
  const lostDeals = deals.filter((d) => d.stage === "lost");

  const pipelineValue = salesDeals.reduce((sum, d) => sum + d.value, 0);
  const currentMrr = activeAccounts.reduce((sum, d) => sum + d.mrr, 0);
  const closedTotal = activeAccounts.length + lostDeals.length;
  const winRate =
    closedTotal > 0 ? (activeAccounts.length / closedTotal) * 100 : 0;
  const pendingAgreements = agreements.filter((a) => a.status === "sent").length;

  const recent = [...deals]
    .filter((d) => d.stage !== "lost")
    .sort(
      (a, b) =>
        new Date(b.stage_entered_at).getTime() -
        new Date(a.stage_entered_at).getTime()
    )
    .slice(0, 8);

  const byStage: { stage: Stage; count: number; value: number }[] = STAGES.filter(
    (s) => s.key !== "lost"
  ).map((s) => {
    const ds = deals.filter((d) => d.stage === s.key);
    return {
      stage: s.key,
      count: ds.length,
      value: ds.reduce((sum, d) => sum + d.value, 0),
    };
  });

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        subtitle="Open pipeline, recurring revenue, and what's moving today."
      />

      {/* Dense stat row — Jobber-style */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 rise rise-1">
        <Stat
          label="Open Pipeline"
          value={formatCurrency(pipelineValue)}
          hint={`${salesDeals.length} active deals`}
          icon={<DollarSign className="h-3.5 w-3.5" />}
        />
        <Stat
          label="Current MRR"
          value={formatCurrency(currentMrr)}
          hint={`${formatCurrency(currentMrr * 12)} ARR`}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          accent
        />
        <Stat
          label="Win Rate"
          value={`${winRate.toFixed(0)}%`}
          hint={`${activeAccounts.length} won · ${lostDeals.length} lost`}
          icon={<Percent className="h-3.5 w-3.5" />}
        />
        <Stat
          label="Pending Agreements"
          value={pendingAgreements.toString()}
          hint="Awaiting signature"
          icon={<Users className="h-3.5 w-3.5" />}
        />
      </div>

      {/* Second row: secondary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8 rise rise-2">
        <Stat label="In Development" value={inDev.length.toString()} hint="Builds in progress" small />
        <Stat
          label="Avg Deal Size"
          value={
            salesDeals.length > 0
              ? formatCurrency(Math.round(pipelineValue / salesDeals.length))
              : "—"
          }
          hint="Annual contract value"
          small
        />
        <Stat label="Active Accounts" value={activeAccounts.length.toString()} hint="Live customers" small />
        <Stat
          label="Total Clients"
          value={deals.length.toString()}
          hint="All time"
          small
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rise rise-3">
          <div className="flex items-end justify-between mb-3">
            <div>
              <div className="eyebrow mb-1.5">Pipeline by Stage</div>
              <h2 className="text-[16px] font-semibold text-ink">
                Where the money lives
              </h2>
            </div>
            <Link
              href="/pipeline"
              className="group inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-ink-mute hover:text-accent transition-colors"
            >
              Open board <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="card-surface p-5">
            <PipelineChart data={byStage} />
          </div>
        </div>

        <div className="lg:col-span-2 rise rise-4">
          <div className="flex items-end justify-between mb-3">
            <div>
              <div className="eyebrow mb-1.5">Recent Movement</div>
              <h2 className="text-[16px] font-semibold text-ink">
                Latest activity
              </h2>
            </div>
            <Link
              href="/clients"
              className="group inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-ink-mute hover:text-accent transition-colors"
            >
              All clients <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <ul className="card-surface divide-y divide-border overflow-hidden">
            {recent.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/clients/${d.id}`}
                  className="flex items-start justify-between gap-3 p-3 hover:bg-surface-hover transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] text-ink truncate group-hover:text-accent transition-colors">
                      {d.company}
                    </div>
                    <div className="text-[11px] text-ink-mute mt-0.5 font-mono tabular">
                      {formatCurrency(d.value)} · {daysAgo(d.stage_entered_at)}d
                    </div>
                  </div>
                  <StageBadge stage={d.stage} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  icon,
  accent,
  small,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  accent?: boolean;
  small?: boolean;
}) {
  return (
    <div className="card-surface card-interactive group p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="eyebrow">{label}</div>
        {icon && (
          <div
            className={`grid h-7 w-7 place-items-center rounded-lg transition-colors ${
              accent
                ? "bg-accent-soft text-accent"
                : "bg-surface-hover text-ink-faint group-hover:text-ink-mute"
            }`}
          >
            {icon}
          </div>
        )}
      </div>
      <div
        className={`display tabular leading-none ${
          small ? "text-[24px]" : "text-[32px]"
        } ${accent ? "text-accent" : "text-ink"}`}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-2 font-mono text-[11px] tabular text-ink-mute">
          {hint}
        </div>
      )}
    </div>
  );
}
