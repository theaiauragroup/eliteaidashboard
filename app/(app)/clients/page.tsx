import { PageHeader } from "@/components/page-header";
import { getClients } from "@/lib/data/clients";
import { getTeamMembers } from "@/lib/data/profile";
import { ClientsTable } from "./clients-table";
import { NewClientButton } from "./new-client-dialog";

export default async function ClientsPage() {
  const [clients, team] = await Promise.all([getClients(), getTeamMembers()]);
  const teamLite = team.map((m) => ({ id: m.id, name: m.name }));
  return (
    <div>
      <PageHeader
        eyebrow="Database"
        title="Clients"
        subtitle="Every company you've talked to. Pipeline, active, lost — all searchable in one place."
        actions={<NewClientButton team={teamLite} />}
      />
      <div className="rise rise-2">
        <ClientsTable clients={clients} />
      </div>
    </div>
  );
}
