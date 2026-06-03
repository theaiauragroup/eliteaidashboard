import { notFound } from "next/navigation";
import Link from "next/link";
import { POST_SALE_STAGES } from "@/lib/mock-data";
import { getClient } from "@/lib/data/clients";
import { getActivitiesByClient } from "@/lib/data/activities";
import { getAgreements } from "@/lib/data/agreements";
import { getServices } from "@/lib/data/services";
import { StageBadge } from "@/components/stage-badge";
import { formatCurrency, formatDate, daysAgo } from "@/lib/utils";
import {
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  FileSignature,
  Zap,
  Receipt,
  User,
  Plus,
} from "lucide-react";
import { ActivityFeed } from "./activity-feed";
import { cn } from "@/lib/utils";
import { DeleteClientButton } from "./delete-client-button";
import { getCurrentProfile } from "@/lib/data/profile";
import { NewAgreementButton } from "../../agreements/new-agreement-dialog";

function monthsActive(iso: string | null) {
  if (!iso) return 0;
  return Math.floor((Date.now() - new Date(iso).getTime()) / (86400000 * 30));
}

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();

  const me = await getCurrentProfile();
  const canDelete = me?.role === "owner" || me?.role === "admin";

  const [activities, allAgreements, allServices] = await Promise.all([
    getActivitiesByClient(client.id),
    getAgreements(),
    getServices(),
  ]);

  const agreements = allAgreements.filter((a) => a.deal_id === client.id);
  const signedAgreement = agreements.find((a) => a.status === "signed");
  const isPostSale = POST_SALE_STAGES.includes(client.stage);
  const isLive = client.stage === "active";
  const months = monthsActive(client.activation_date);
  const lifetimeBilled = isLive
    ? client.build_fee + months * client.mrr
    : isPostSale
    ? client.build_fee
    : 0;

  const activeServices = signedAgreement
    ? signedAgreement.line_items
        .filter((li) => li.billing !== "one_time")
        .map((li) => {
          const svc = allServices.find((s) => s.id === li.service_id);
          return { ...li, category: svc?.category ?? "Service" };
        })
    : [];

  const invoices: {
    number: string;
    date: string;
    label: string;
    amount: number;
    status: "paid" | "due";
  }[] = [];
  if (isPostSale) {
    invoices.push({
      number: `INV-${client.id.slice(-3)}-0001`,
      date: client.stage_entered_at,
      label: "Build & onboarding fee",
      amount: client.build_fee,
      status: "paid",
    });
  }
  if (isLive && client.activation_date) {
    for (let i = 0; i < Math.min(months, 6); i++) {
      const d = new Date(
        new Date(client.activation_date).getTime() + i * 30 * 86400000
      );
      invoices.push({
        number: `INV-${client.id.slice(-3)}-${String(i + 2).padStart(4, "0")}`,
        date: d.toISOString(),
        label: `Monthly retainer · cycle ${i + 1}`,
        amount: client.mrr,
        status: "paid",
      });
    }
  }
  invoices.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <div>
      <Link
        href="/clients"
        className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-ink-mute hover:text-ink mb-6 transition-colors"
      >
        <ChevronLeft className="h-3 w-3" /> All clients
      </Link>

      <div className="flex items-end justify-between mb-10 rise">
        <div className="min-w-0">
          <div className="flex items-center gap-3 mb-4">
            <StageBadge stage={client.stage} size="md" />
            <span className="text-[11px] text-ink-faint font-mono">
              Client since {formatDate(client.created_at)} · {daysAgo(client.stage_entered_at)}d in current stage
            </span>
          </div>
          <h1 className="display text-[64px] leading-[0.95] text-ink mb-3">
            {client.company}
          </h1>
          <div className="flex items-center gap-2 text-[13px] text-ink-mute">
            <MapPin className="h-3.5 w-3.5 text-ink-faint" />
            <span>
              {client.address.street} · {client.address.city},{" "}
              {client.address.state} {client.address.zip}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`mailto:${client.email}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 card-surface hover:bg-surface text-ink text-[12px] font-mono uppercase tracking-wider transition-colors"
          >
            <Mail className="h-3 w-3" /> Email
          </a>
          <a
            href={`tel:${client.phone}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 card-surface hover:bg-surface text-ink text-[12px] font-mono uppercase tracking-wider transition-colors"
          >
            <Phone className="h-3 w-3" /> Call
          </a>
          <NewAgreementButton
            clients={[{ id: client.id, company: client.company }]}
            services={allServices}
          />
          {canDelete && (
            <DeleteClientButton clientId={client.id} clientName={client.company} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border mb-12 rise rise-1">
        <Stat label="Contract Value" value={formatCurrency(client.value)} />
        <Stat
          label="Monthly Retainer"
          value={client.mrr > 0 ? formatCurrency(client.mrr) : "—"}
          accent
        />
        <Stat label="Build Fee" value={formatCurrency(client.build_fee)} />
        <Stat
          label={isLive ? "Lifetime Billed" : "Status"}
          value={
            isLive
              ? formatCurrency(lifetimeBilled)
              : isPostSale
              ? "In Build"
              : "Pre-sale"
          }
          hint={
            isLive
              ? `${months} mo active`
              : isPostSale
              ? "Dev team building"
              : `${daysAgo(client.created_at)}d since first contact`
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-border rise rise-2">
        <div className="lg:col-span-1 bg-bg p-8 space-y-8">
          <Section label="Primary contact">
            <Field name="Name" icon={<User className="h-3 w-3" />}>
              {client.contact_name}
            </Field>
            <Field name="Email" icon={<Mail className="h-3 w-3" />}>
              <a href={`mailto:${client.email}`} className="hover:text-accent">
                {client.email}
              </a>
            </Field>
            <Field name="Phone" icon={<Phone className="h-3 w-3" />}>
              <a href={`tel:${client.phone}`} className="hover:text-accent">
                {client.phone}
              </a>
            </Field>
          </Section>

          <Section label="Billing address">
            <div className="text-[13px] text-ink-dim leading-relaxed">
              {client.address.street}
              <br />
              {client.address.city}, {client.address.state} {client.address.zip}
            </div>
          </Section>

          <Section label="Account">
            <Field name="Source">{client.source}</Field>
            <Field name="Owner">{client.owner}</Field>
            <Field name="Created" icon={<Calendar className="h-3 w-3" />}>
              {formatDate(client.created_at)}
            </Field>
            {client.activation_date && (
              <Field name="Activated">
                {formatDate(client.activation_date)}
              </Field>
            )}
          </Section>

          {client.notes && (
            <Section label="Notes">
              <p className="text-[13px] text-ink-dim leading-relaxed">
                {client.notes}
              </p>
            </Section>
          )}
        </div>

        <div className="lg:col-span-2 bg-bg p-8 space-y-10">
          <PanelSection
            label="Agreements"
            icon={<FileSignature className="h-3.5 w-3.5" />}
            count={agreements.length}
            empty="No agreements yet."
            action={
              <Link
                href="/agreements"
                className="text-[11px] font-mono uppercase tracking-wider text-accent hover:text-accent-strong inline-flex items-center gap-1"
              >
                <Plus className="h-3 w-3" /> New
              </Link>
            }
          >
            {agreements.length > 0 && (
              <div className="space-y-2">
                {agreements.map((a) => (
                  <Link
                    key={a.id}
                    href="/agreements"
                    className="block card-surface hover:bg-surface px-4 py-3 transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[13px] text-ink group-hover:text-accent transition-colors">
                          {a.number}
                        </div>
                        <div className="text-[11px] text-ink-faint font-mono uppercase tracking-wider mt-0.5">
                          {a.status} · {a.line_items.length} line items
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[13px] text-ink font-mono tabular">
                          {formatCurrency(a.monthly_retainer)}/mo
                        </div>
                        <div className="text-[11px] text-ink-faint font-mono tabular">
                          build {formatCurrency(a.build_fee)}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </PanelSection>

          {activeServices.length > 0 && (
            <PanelSection
              label="Active services"
              icon={<Zap className="h-3.5 w-3.5" />}
              count={activeServices.length}
              empty=""
            >
              <div className="space-y-2">
                {activeServices.map((svc) => (
                  <div
                    key={svc.service_id}
                    className="card-surface px-4 py-3 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[13px] text-ink">
                        {svc.name}
                        {svc.qty > 1 && (
                          <span className="text-ink-faint font-mono ml-2">
                            ×{svc.qty}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-faint font-mono uppercase tracking-wider mt-0.5">
                        {svc.category} · {svc.billing.replace("_", " ")}
                      </div>
                    </div>
                    <div className="text-[13px] text-good font-mono tabular">
                      {formatCurrency(svc.price * svc.qty)}/
                      {svc.billing === "monthly" ? "mo" : "yr"}
                    </div>
                  </div>
                ))}
              </div>
            </PanelSection>
          )}

          {invoices.length > 0 && (
            <PanelSection
              label="Invoices"
              icon={<Receipt className="h-3.5 w-3.5" />}
              count={invoices.length}
              empty=""
            >
              <div className="card-surface">
                <table className="w-full text-[13px]">
                  <tbody>
                    {invoices.map((inv) => (
                      <tr
                        key={inv.number}
                        className="border-b border-border/60 last:border-b-0"
                      >
                        <td className="px-4 py-2.5">
                          <div className="text-ink">{inv.label}</div>
                          <div className="text-[10px] text-ink-faint font-mono uppercase tracking-wider mt-0.5">
                            {inv.number}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-ink-mute text-[11px] font-mono tabular text-right whitespace-nowrap">
                          {formatDate(inv.date)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-good">
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-ink font-mono tabular whitespace-nowrap">
                          {formatCurrency(inv.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-ink-faint">
                <span className="uppercase tracking-wider">
                  Total billed lifetime
                </span>
                <span className="text-ink tabular">
                  {formatCurrency(invoices.reduce((s, i) => s + i.amount, 0))}
                </span>
              </div>
            </PanelSection>
          )}

          <PanelSection
            label="Activity"
            icon={null}
            count={activities.length}
            empty=""
          >
            <ActivityFeed initialActivities={activities} dealId={client.id} />
          </PanelSection>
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
    <div className="bg-bg p-6">
      <div className="eyebrow mb-3">{label}</div>
      <div
        className={cn(
          "display text-[28px] leading-none tabular",
          accent ? "text-accent" : "text-ink"
        )}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-2 text-[11px] text-ink-mute font-mono">{hint}</div>
      )}
    </div>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="eyebrow mb-3 pb-2 border-b border-border">{label}</div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function PanelSection({
  label,
  icon,
  count,
  empty,
  action,
  children,
}: {
  label: string;
  icon: React.ReactNode | null;
  count: number;
  empty: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon && <span className="text-ink-mute">{icon}</span>}
          <h3 className="text-[12px] font-mono uppercase tracking-wider text-ink">
            {label}
          </h3>
          <span className="text-[11px] font-mono text-ink-faint tabular">
            ({count})
          </span>
        </div>
        {action}
      </div>
      {count === 0 ? (
        <div className="text-[12px] text-ink-faint font-mono uppercase tracking-wider py-6 text-center border border-dashed border-border">
          {empty}
        </div>
      ) : (
        children
      )}
    </div>
  );
}

function Field({
  name,
  icon,
  children,
}: {
  name: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-ink-faint mb-0.5 font-mono inline-flex items-center gap-1.5">
        {icon}
        {name}
      </div>
      <div className="text-[13px] text-ink-dim">{children}</div>
    </div>
  );
}
