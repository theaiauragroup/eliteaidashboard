import { PageHeader } from "@/components/page-header";
import { ACTIVE_LEAD_STAGES, TERMINAL_LEAD_STAGES } from "@/lib/mock-data";
import { getLeads } from "@/lib/data/leads";
import { LeadsKanban } from "./leads-kanban";

export default async function LeadsPage() {
  const leads = await getLeads();
  const stages = [...ACTIVE_LEAD_STAGES, ...TERMINAL_LEAD_STAGES];
  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Leads"
        subtitle="Every inbound conversation lives here. Drag a lead across stages — qualified leads convert to clients in the Pipeline."
      />
      <LeadsKanban initialLeads={leads} stages={stages} />
    </div>
  );
}
