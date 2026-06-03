import { PageHeader } from "@/components/page-header";
import { Deal, POST_SALE_STAGES, SALES_STAGES } from "@/lib/mock-data";
import { getClients } from "@/lib/data/clients";
import { getTeamMembers } from "@/lib/data/profile";
import { formatCurrency } from "@/lib/utils";
import { Trophy, Flame, TrendingUp, Target } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const BUILD_COMMISSION_RATE = 0.15;
const RETAINER_COMMISSION_RATE = 0.05;

type Standing = {
  name: string;
  open_deals: number;
  open_value: number;
  closed_deals: number;
  closed_value: number;
  lost_deals: number;
  win_rate: number;
  commission_earned: number;
  hottest_deal: { company: string; id: string; value: number } | null;
};

type TeamMember = { id: string; name: string };

function computeStandings(deals: Deal[], team: TeamMember[]): Standing[] {
  return team.map(({ id, name }) => {
    const owned = deals.filter((d) => d.owner_id === id);
    const open = owned.filter((d) => SALES_STAGES.includes(d.stage));
    const closed = owned.filter((d) => POST_SALE_STAGES.includes(d.stage));
    const lost = owned.filter((d) => d.stage === "lost");

    const closed_value = closed.reduce((s, d) => s + d.value, 0);
    const commission_earned = closed.reduce(
      (s, d) =>
        s +
        d.build_fee * BUILD_COMMISSION_RATE +
        d.mrr * 12 * RETAINER_COMMISSION_RATE,
      0
    );

    const closedOrLost = closed.length + lost.length;
    const win_rate = closedOrLost > 0 ? (closed.length / closedOrLost) * 100 : 0;

    const hottest = open
      .slice()
      .sort((a, b) => b.value - a.value)[0];

    return {
      name,
      open_deals: open.length,
      open_value: open.reduce((s, d) => s + d.value, 0),
      closed_deals: closed.length,
      closed_value,
      lost_deals: lost.length,
      win_rate,
      commission_earned,
      hottest_deal: hottest
        ? { company: hottest.company, id: hottest.id, value: hottest.value }
        : null,
    };
  }).sort((a, b) => b.closed_value - a.closed_value);
}

const RANK_META = [
  {
    label: "Champion",
    badge: "border-accent/40 bg-accent-soft text-accent",
    bar: "bg-accent",
    glow: "shadow-[0_0_0_1px_var(--accent)]",
    trophy: "text-accent",
  },
  {
    label: "Runner-up",
    badge: "border-cool/40 bg-cool/10 text-cool",
    bar: "bg-cool",
    glow: "",
    trophy: "text-cool",
  },
  {
    label: "Third",
    badge: "border-violet/40 bg-violet/10 text-violet",
    bar: "bg-violet",
    glow: "",
    trophy: "text-violet",
  },
];

export default async function LeaderboardPage() {
  const [deals, team] = await Promise.all([getClients(), getTeamMembers()]);
  const standings = computeStandings(deals, team.map((t) => ({ id: t.id, name: t.name })));
  const totalClosed = standings.reduce((s, x) => s + x.closed_value, 0);
  const totalCommission = standings.reduce(
    (s, x) => s + x.commission_earned,
    0
  );
  const topEarner = standings[0];

  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Leaderboard"
        subtitle="Who's closing, who's chasing. Updates every time a deal moves."
        actions={
          <div className="inline-flex items-center gap-1.5 px-3 py-2 card-surface text-[11px] font-mono uppercase tracking-wider text-ink-mute">
            <Flame className="h-3 w-3 text-accent" />
            All-time standings
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 rise rise-1">
        <Stat label="Team Closed Revenue" value={formatCurrency(totalClosed)} hint="Lifetime contract value" accent />
        <Stat label="Total Commission Paid" value={formatCurrency(totalCommission)} hint="Lifetime" />
        <Stat label="Active Sellers" value={standings.length.toString()} hint="On the board" />
        <Stat
          label="Top Earner"
          value={topEarner ? topEarner.name : "—"}
          hint={topEarner ? formatCurrency(topEarner.commission_earned) + " earned" : "No team members yet"}
        />
      </div>

      {/* Top 3 podium */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-8 rise rise-2">
        {standings.slice(0, 3).map((s, i) => {
          const meta = RANK_META[i];
          return (
            <div
              key={s.name}
              className={cn(
                "relative border bg-surface p-5",
                i === 0
                  ? "border-accent/40 lg:row-span-1"
                  : "border-border"
              )}
            >
              <div
                className={cn(
                  "absolute top-0 left-0 right-0 h-[3px]",
                  meta.bar
                )}
              />
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Trophy className={cn("h-4 w-4", meta.trophy)} strokeWidth={1.75} />
                  <div className={cn(
                    "px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border",
                    meta.badge
                  )}>
                    #{i + 1} · {meta.label}
                  </div>
                </div>
              </div>
              <h3 className="display text-[36px] leading-none text-ink mb-1">
                {s.name}
              </h3>
              <div className="text-[11px] font-mono uppercase tracking-wider text-ink-mute mb-5">
                {s.closed_deals} closed · {s.open_deals} open
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <div className="eyebrow mb-1">Closed Revenue</div>
                  <div className="display tabular text-[20px] text-ink leading-none">
                    {formatCurrency(s.closed_value)}
                  </div>
                </div>
                <div>
                  <div className="eyebrow mb-1">Commission</div>
                  <div className="display tabular text-[20px] text-good leading-none">
                    {formatCurrency(Math.round(s.commission_earned))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border">
                <div>
                  <div className="eyebrow mb-1">Open Pipeline</div>
                  <div className="font-mono tabular text-[13px] text-ink-dim">
                    {formatCurrency(s.open_value)}
                  </div>
                </div>
                <div>
                  <div className="eyebrow mb-1">Win Rate</div>
                  <div className="font-mono tabular text-[13px] text-ink-dim">
                    {s.win_rate.toFixed(0)}%
                  </div>
                </div>
              </div>
              {s.hottest_deal && (
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="eyebrow mb-1.5">Biggest open deal</div>
                  <Link
                    href={`/clients/${s.hottest_deal.id}`}
                    className="flex items-center justify-between group"
                  >
                    <span className="text-[12px] text-ink group-hover:text-accent transition-colors truncate">
                      {s.hottest_deal.company}
                    </span>
                    <span className="text-[12px] text-ink-mute font-mono tabular whitespace-nowrap ml-2">
                      {formatCurrency(s.hottest_deal.value)}
                    </span>
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Detailed breakdown table */}
      <div className="rise rise-3">
        <div className="eyebrow mb-3">Full standings</div>
        <div className="card-surface overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-bg-elevated text-ink-mute">
              <tr>
                <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider w-12">#</th>
                <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Seller</th>
                <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Open</th>
                <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Pipeline $</th>
                <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Closed</th>
                <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Closed $</th>
                <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Win Rate</th>
                <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Commission</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((s, i) => (
                <tr key={s.name} className="border-t border-border hover:bg-surface-hover">
                  <td className="px-4 py-3.5 text-ink-mute font-mono tabular">
                    {i + 1}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-ink font-semibold">{s.name}</div>
                  </td>
                  <td className="px-4 py-3.5 text-right text-ink-dim font-mono tabular">
                    {s.open_deals}
                  </td>
                  <td className="px-4 py-3.5 text-right text-ink-dim font-mono tabular">
                    {formatCurrency(s.open_value)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-ink-dim font-mono tabular">
                    {s.closed_deals}
                  </td>
                  <td className="px-4 py-3.5 text-right text-ink font-mono tabular font-semibold">
                    {formatCurrency(s.closed_value)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className={cn(
                      "font-mono tabular",
                      s.win_rate >= 70 ? "text-good" : s.win_rate >= 40 ? "text-ink-dim" : "text-warn"
                    )}>
                      {s.win_rate.toFixed(0)}%
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-good font-mono tabular font-semibold">
                    {formatCurrency(Math.round(s.commission_earned))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 text-[11px] text-ink-faint font-mono">
          Commission model · {(BUILD_COMMISSION_RATE * 100).toFixed(0)}% of build fee + {(RETAINER_COMMISSION_RATE * 100).toFixed(0)}% of annualized MRR per closed deal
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
          "display tabular leading-none text-[26px]",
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
