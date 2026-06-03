import { PageHeader } from "@/components/page-header";
import { SALES_STAGES } from "@/lib/mock-data";
import { getClients } from "@/lib/data/clients";
import { KanbanBoard } from "./kanban-board";

export default async function PipelinePage() {
  const all = await getClients();
  const salesDeals = all.filter((d) => SALES_STAGES.includes(d.stage));
  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Pipeline"
        subtitle="Drag deals across stages. Sales-only view — In Development and Active accounts live on the Active Accounts page."
      />
      <KanbanBoard initialDeals={salesDeals} stages={SALES_STAGES} />
    </div>
  );
}
