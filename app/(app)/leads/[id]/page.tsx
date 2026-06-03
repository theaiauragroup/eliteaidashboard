import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  Mail,
  Phone,
  Calendar,
  User,
  MessageSquare,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { getLead, getActivitiesByLead } from "@/lib/data/leads";
import { getCurrentProfile } from "@/lib/data/profile";
import { LEAD_SOURCE_LABELS } from "@/lib/mock-data";
import { LeadStageBadge } from "@/components/lead-stage-badge";
import { LeadActivityFeed } from "./lead-activity-feed";
import { ObjectionsEditor } from "./objections-editor";
import { LostReasonEditor } from "./lost-reason-editor";
import { ConvertButton } from "./convert-button";
import { DeleteLeadButton } from "./delete-lead-button";
import { formatDate, formatPhone, relativeTime, cn } from "@/lib/utils";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const activities = await getActivitiesByLead(lead.id);
  const me = await getCurrentProfile();
  const canDelete = me?.role === "owner" || me?.role === "admin";

  const displayName =
    lead.name?.trim() ||
    lead.company?.trim() ||
    formatPhone(lead.phone) ||
    "Unknown lead";

  const isLost = lead.stage === "lost";
  const isWon = lead.stage === "won";

  return (
    <div>
      <Link
        href="/leads"
        className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-ink-mute hover:text-ink mb-6 transition-colors"
      >
        <ChevronLeft className="h-3 w-3" /> All leads
      </Link>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-10 rise">
        <div className="min-w-0">
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <LeadStageBadge stage={lead.stage} size="md" />
            <span className="text-[11px] text-ink-faint font-mono">
              First seen {formatDate(lead.created_at)} · {relativeTime(lead.stage_entered_at)} in stage
            </span>
          </div>
          <h1 className="display text-[40px] sm:text-[56px] lg:text-[64px] leading-[0.95] text-ink mb-3 break-words">
            {displayName}
          </h1>
          <div className="flex items-center gap-4 text-[13px] text-ink-mute flex-wrap">
            {lead.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-ink-faint" />
                {formatPhone(lead.phone)}
              </span>
            )}
            {lead.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-ink-faint" />
                {lead.email}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {lead.phone && (
            <>
              <a
                href={`sms:${lead.phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 card-surface hover:bg-surface text-ink text-[12px] font-mono uppercase tracking-wider transition-colors"
              >
                <MessageSquare className="h-3 w-3" /> SMS
              </a>
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 card-surface hover:bg-surface text-ink text-[12px] font-mono uppercase tracking-wider transition-colors"
              >
                <Phone className="h-3 w-3" /> Call
              </a>
            </>
          )}
          {!isLost && (
            <ConvertButton
              leadId={lead.id}
              alreadyConvertedClientId={lead.converted_client_id}
            />
          )}
          {canDelete && <DeleteLeadButton leadId={lead.id} leadName={displayName} />}
        </div>
      </div>

      {/* AI summary banner */}
      {lead.ai_summary && (
        <div className="border border-violet/30 bg-violet/[0.04] p-4 mb-8 rise rise-1 flex gap-3">
          <Sparkles className="h-4 w-4 text-violet shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-wider text-violet mb-1">
              AI summary
              {lead.ai_summary_at && (
                <span className="text-ink-faint normal-case ml-2">
                  · updated {relativeTime(lead.ai_summary_at)}
                </span>
              )}
            </div>
            <p className="text-[13px] text-ink leading-relaxed whitespace-pre-wrap">
              {lead.ai_summary}
            </p>
          </div>
        </div>
      )}

      {/* Won/lost banner */}
      {isWon && lead.converted_client_id && (
        <div className="border border-good/30 bg-good/[0.04] p-4 mb-8 text-[13px] text-good rise rise-1">
          Converted to client.{" "}
          <Link href={`/clients/${lead.converted_client_id}`} className="underline hover:text-good/80">
            View deal →
          </Link>
        </div>
      )}

      {/* Two-column body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-border rise rise-2">
        {/* Left: details */}
        <div className="lg:col-span-1 bg-bg p-8 space-y-8">
          <Section label="Contact">
            <Field name="Name" icon={<User className="h-3 w-3" />}>
              {lead.name || <span className="text-ink-faint">—</span>}
            </Field>
            <Field name="Phone" icon={<Phone className="h-3 w-3" />}>
              {lead.phone ? (
                <a href={`tel:${lead.phone}`} className="hover:text-accent">
                  {formatPhone(lead.phone)}
                </a>
              ) : (
                <span className="text-ink-faint">—</span>
              )}
            </Field>
            <Field name="Email" icon={<Mail className="h-3 w-3" />}>
              {lead.email ? (
                <a href={`mailto:${lead.email}`} className="hover:text-accent">
                  {lead.email}
                </a>
              ) : (
                <span className="text-ink-faint">—</span>
              )}
            </Field>
            <Field name="Company">
              {lead.company || <span className="text-ink-faint">—</span>}
            </Field>
          </Section>

          <Section label="Source">
            <Field name="Channel">{LEAD_SOURCE_LABELS[lead.source]}</Field>
            {lead.source_detail && <Field name="Detail">{lead.source_detail}</Field>}
            <Field name="First seen" icon={<Calendar className="h-3 w-3" />}>
              {formatDate(lead.created_at)}
            </Field>
            <Field name="Owner">
              {lead.owner || <span className="text-ink-faint">Unassigned</span>}
            </Field>
          </Section>

          <Section
            label="Objections"
            icon={<AlertTriangle className="h-3 w-3" />}
          >
            <ObjectionsEditor leadId={lead.id} initial={lead.objections} />
          </Section>

          {isLost && (
            <Section label="Why this didn't close">
              <LostReasonEditor leadId={lead.id} initial={lead.lost_reason} />
            </Section>
          )}

          {lead.notes && (
            <Section label="Notes">
              <p className="text-[13px] text-ink-dim leading-relaxed whitespace-pre-wrap">
                {lead.notes}
              </p>
            </Section>
          )}
        </div>

        {/* Right: activity */}
        <div className="lg:col-span-2 bg-bg p-8">
          <PanelHeader label="Activity" count={activities.length} />
          <LeadActivityFeed initialActivities={activities} leadId={lead.id} />
        </div>
      </div>
    </div>
  );
}

function Section({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className={cn("eyebrow mb-3 pb-2 border-b border-border inline-flex items-center gap-1.5")}>
        {icon}
        {label}
      </div>
      <div className="space-y-2.5">{children}</div>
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
      <div className="text-[13px] text-ink-dim break-words">{children}</div>
    </div>
  );
}

function PanelHeader({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex items-baseline gap-2 mb-4">
      <h3 className="text-[12px] font-mono uppercase tracking-wider text-ink">
        {label}
      </h3>
      <span className="text-[11px] font-mono text-ink-faint tabular">
        ({count})
      </span>
    </div>
  );
}
