import { PageHeader } from "@/components/page-header";
import { AgreementStatus } from "@/lib/mock-data";
import { getAgreements } from "@/lib/data/agreements";
import { getClients } from "@/lib/data/clients";
import { getServices } from "@/lib/data/services";
import { formatCurrency, formatDate } from "@/lib/utils";
import { FileSignature, Clock, CheckCircle2, XCircle, Hourglass } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { NewAgreementButton } from "./new-agreement-dialog";

const STATUS_META: Record<
  AgreementStatus,
  { label: string; color: string; icon: typeof FileSignature }
> = {
  draft: {
    label: "Draft",
    color: "text-ink-mute border-ink-faint/40 bg-ink-faint/5",
    icon: FileSignature,
  },
  sent: {
    label: "Awaiting Signature",
    color: "text-accent border-accent/40 bg-accent-soft",
    icon: Clock,
  },
  signed: {
    label: "Signed",
    color: "text-good border-good/40 bg-good/10",
    icon: CheckCircle2,
  },
  declined: {
    label: "Declined",
    color: "text-bad border-bad/40 bg-bad/10",
    icon: XCircle,
  },
  expired: {
    label: "Expired",
    color: "text-ink-mute border-ink-mute/30 bg-ink-mute/5",
    icon: Hourglass,
  },
};

export default async function AgreementsPage() {
  const [agreements, deals, services] = await Promise.all([
    getAgreements(),
    getClients(),
    getServices(),
  ]);
  const clientOptions = deals
    .filter((d) => d.stage !== "lost")
    .map((d) => ({ id: d.id, company: d.company }));
  const sortedAgreements = [...agreements].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const totals = {
    pending: agreements.filter((a) => a.status === "sent").reduce(
      (s, a) =>
        s + a.build_fee + a.monthly_retainer * 12,
      0
    ),
    signedMrr: agreements.filter((a) => a.status === "signed").reduce(
      (s, a) => s + a.monthly_retainer,
      0
    ),
    signedCount: agreements.filter((a) => a.status === "signed").length,
    pendingCount: agreements.filter((a) => a.status === "sent").length,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Documents"
        title="Agreements"
        subtitle="One document per deal. Line items, build fee, monthly retainer, and signature — all in one place."
        actions={<NewAgreementButton clients={clientOptions} services={services} />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-border mb-12 rise rise-1">
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">Awaiting Signature</div>
          <div className="display-italic text-[48px] leading-none text-accent tabular">
            {formatCurrency(totals.pending)}
          </div>
          <div className="mt-3 text-[11px] text-ink-mute font-mono tabular">
            {totals.pendingCount} agreements · annualized value
          </div>
        </div>
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">Signed MRR</div>
          <div className="display-italic text-[48px] leading-none text-good tabular">
            {formatCurrency(totals.signedMrr)}
          </div>
          <div className="mt-3 text-[11px] text-ink-mute font-mono tabular">
            From {totals.signedCount} agreements
          </div>
        </div>
        <div className="bg-bg p-7">
          <div className="eyebrow mb-3">Total Agreements</div>
          <div className="display-italic text-[48px] leading-none text-ink tabular">
            {agreements.length}
          </div>
          <div className="mt-3 text-[11px] text-ink-mute font-mono tabular">
            All time
          </div>
        </div>
      </div>

      <div className="card-surface rise rise-2">
        <table className="w-full text-[13px]">
          <thead className="bg-bg-elevated text-ink-mute">
            <tr>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Agreement
              </th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Status
              </th>
              <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Build Fee
              </th>
              <th className="text-right px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Monthly
              </th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Sent
              </th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Signed
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedAgreements.map((a) => {
              const deal = deals.find((d) => d.id === a.deal_id);
              const meta = STATUS_META[a.status];
              const Icon = meta.icon;
              return (
                <tr
                  key={a.id}
                  className="border-t border-border/60 hover:bg-surface-hover transition-colors"
                >
                  <td className="px-4 py-4">
                    <div className="font-mono text-[11px] text-ink-mute tracking-wider">
                      {a.number}
                    </div>
                    {deal && (
                      <Link
                        href={`/clients/${deal.id}`}
                        className="text-ink hover:text-accent transition-colors"
                      >
                        {deal.company}
                      </Link>
                    )}
                    <div className="text-[11px] text-ink-faint mt-0.5">
                      {a.line_items.length} line item
                      {a.line_items.length !== 1 ? "s" : ""}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2 py-1 border text-[10px] font-mono uppercase tracking-wider",
                        meta.color
                      )}
                    >
                      <Icon className="h-3 w-3" strokeWidth={1.75} />
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right text-ink font-mono tabular">
                    {formatCurrency(a.build_fee)}
                  </td>
                  <td className="px-4 py-4 text-right text-good font-mono tabular">
                    {formatCurrency(a.monthly_retainer)}
                  </td>
                  <td className="px-4 py-4 text-ink-mute text-[11px] font-mono tabular">
                    {a.sent_at ? formatDate(a.sent_at) : "—"}
                  </td>
                  <td className="px-4 py-4 text-ink-mute text-[11px] font-mono tabular">
                    {a.signed_at ? formatDate(a.signed_at) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
