import { PageHeader } from "@/components/page-header";
import { Deal, POST_SALE_STAGES } from "@/lib/mock-data";
import { getClients } from "@/lib/data/clients";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Mail, Phone, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

function timeActive(activationIso: string | null): {
  months: number;
  days: number;
  label: string;
} {
  if (!activationIso) return { months: 0, days: 0, label: "—" };
  const ms = Date.now() - new Date(activationIso).getTime();
  const totalDays = Math.floor(ms / 86400000);
  const months = Math.floor(totalDays / 30);
  const days = totalDays % 30;
  const label =
    months > 0
      ? `${months} mo ${days}d`
      : `${days}d`;
  return { months, days, label };
}

function totalBilled(deal: { mrr: number; build_fee: number; activation_date: string | null }) {
  if (!deal.activation_date) return deal.build_fee;
  const start = new Date(deal.activation_date);
  const now = new Date();
  // Accurate calendar month diff
  const months = Math.max(
    0,
    (now.getFullYear() - start.getFullYear()) * 12 +
      (now.getMonth() - start.getMonth())
  );
  return deal.build_fee + months * deal.mrr;
}

export default async function ActiveAccountsPage() {
  const deals = await getClients();
  const accounts = deals.filter((d) => POST_SALE_STAGES.includes(d.stage));
  const inDev = accounts.filter((a) => a.stage === "in_development");
  const live = accounts.filter((a) => a.stage === "active");
  const totalMrr = live.reduce((s, c) => s + c.mrr, 0);
  const totalArr = totalMrr * 12;
  const totalBilledAll = live.reduce((s, c) => s + totalBilled(c), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Post-Sale"
        title="Active Accounts"
        subtitle="Customers in build and customers live. Tenure, revenue, and what's been billed."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border mb-12 rise rise-1">
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">Live Accounts</div>
          <div className="display-italic text-[56px] leading-none text-good tabular">
            {live.length}
          </div>
          <div className="mt-2 text-[11px] text-ink-mute font-mono">
            Generating revenue
          </div>
        </div>
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">In Development</div>
          <div className="display-italic text-[56px] leading-none text-accent-strong tabular">
            {inDev.length}
          </div>
          <div className="mt-2 text-[11px] text-ink-mute font-mono">
            Dev team working
          </div>
        </div>
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">Total MRR</div>
          <div className="display-italic text-[56px] leading-none text-ink tabular">
            {formatCurrency(totalMrr)}
          </div>
          <div className="mt-2 text-[11px] text-ink-mute font-mono tabular">
            ARR {formatCurrency(totalArr)}
          </div>
        </div>
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">Total Billed</div>
          <div className="display-italic text-[56px] leading-none text-ink tabular">
            {formatCurrency(totalBilledAll)}
          </div>
          <div className="mt-2 text-[11px] text-ink-mute font-mono">
            Lifetime revenue
          </div>
        </div>
      </div>

      {inDev.length > 0 && (
        <section className="mb-12 rise rise-2">
          <div className="flex items-baseline gap-3 mb-5">
            <div className="eyebrow">In Development</div>
            <div className="h-px flex-1 bg-border" />
            <div className="text-[11px] font-mono text-ink-faint">
              {inDev.length} build{inDev.length !== 1 ? "s" : ""} pending
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-border">
            {inDev.map((a) => (
              <AccountCard key={a.id} deal={a} live={false} />
            ))}
          </div>
        </section>
      )}

      <section className="rise rise-3">
        <div className="flex items-baseline gap-3 mb-5">
          <div className="eyebrow">Live</div>
          <div className="h-px flex-1 bg-border" />
          <div className="text-[11px] font-mono text-ink-faint">
            {live.length} active account{live.length !== 1 ? "s" : ""}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-border">
          {live.map((a) => (
            <AccountCard key={a.id} deal={a} live={true} />
          ))}
        </div>
      </section>
    </div>
  );
}

function AccountCard({
  deal,
  live,
}: {
  deal: Deal;
  live: boolean;
}) {
  const tenure = timeActive(deal.activation_date);
  const billed = totalBilled(deal);
  return (
    <Link
      href={`/clients/${deal.id}`}
      className="bg-bg p-7 hover:bg-surface transition-colors group flex flex-col"
    >
      <div className="flex items-start justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                live ? "bg-good" : "bg-accent-strong"
              )}
            />
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-mute">
              {live ? "Live" : "In Development"}
            </span>
          </div>
          <h3 className="display-italic text-[32px] leading-[1] text-ink group-hover:text-accent transition-colors">
            {deal.company}
          </h3>
        </div>
        <ArrowUpRight className="h-4 w-4 text-ink-faint group-hover:text-accent transition-colors" />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-5 pb-5 border-b border-border">
        <div>
          <div className="eyebrow mb-1">{live ? "Active since" : "Signed"}</div>
          <div className="text-[13px] text-ink-dim font-mono tabular">
            {deal.activation_date
              ? formatDate(deal.activation_date)
              : formatDate(deal.stage_entered_at)}
          </div>
          {live && (
            <div className="text-[11px] text-ink-faint font-mono mt-0.5">
              {tenure.label} active
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="eyebrow mb-1">{live ? "Monthly" : "Will bill"}</div>
          <div className="display-italic text-[24px] leading-none text-good tabular">
            {formatCurrency(deal.mrr)}
          </div>
          <div className="text-[11px] text-ink-faint font-mono mt-0.5">
            Build {formatCurrency(deal.build_fee)}
          </div>
        </div>
      </div>

      <div className="space-y-1.5 text-[12px] text-ink-mute">
        <div>{deal.contact_name}</div>
        <div className="flex items-center gap-2">
          <Mail className="h-3 w-3 text-ink-faint" /> {deal.email}
        </div>
        <div className="flex items-center gap-2">
          <Phone className="h-3 w-3 text-ink-faint" /> {deal.phone}
        </div>
      </div>

      {live && (
        <div className="mt-5 pt-4 border-t border-border flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-faint">
            Lifetime billed
          </span>
          <span className="display-italic text-[20px] text-ink tabular">
            {formatCurrency(billed)}
          </span>
        </div>
      )}
    </Link>
  );
}
