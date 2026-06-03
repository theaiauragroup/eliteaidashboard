import { createClient } from "@/lib/supabase/server";
import type { Deal, Stage } from "@/lib/mock-data";

type ClientRow = {
  id: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string | null;
  address_street: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
  stage: Stage;
  value: number;
  build_fee: number;
  mrr: number;
  source: string | null;
  owner_id: string | null;
  created_at: string;
  stage_entered_at: string;
  activation_date: string | null;
  notes: string | null;
  owner: { name: string } | null;
};

function rowToDeal(r: ClientRow): Deal {
  return {
    id: r.id,
    company: r.company,
    contact_name: r.contact_name,
    email: r.email,
    phone: r.phone ?? "",
    address: {
      street: r.address_street ?? "",
      city: r.address_city ?? "",
      state: r.address_state ?? "",
      zip: r.address_zip ?? "",
    },
    stage: r.stage,
    value: Number(r.value ?? 0),
    build_fee: Number(r.build_fee ?? 0),
    mrr: Number(r.mrr ?? 0),
    source: r.source ?? "",
    owner: r.owner?.name ?? "",
    owner_id: r.owner_id ?? null,
    created_at: r.created_at,
    stage_entered_at: r.stage_entered_at,
    activation_date: r.activation_date,
    notes: r.notes ?? "",
  };
}

export async function getClients(): Promise<Deal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .select(`
      id, company, contact_name, email, phone,
      address_street, address_city, address_state, address_zip,
      stage, value, build_fee, mrr, source,
      owner_id, created_at, stage_entered_at, activation_date, notes,
      owner:profiles!clients_owner_id_fkey ( name )
    `)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getClients: ${error.message}`);
  return (data as unknown as ClientRow[]).map(rowToDeal);
}

export async function getClient(id: string): Promise<Deal | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .select(`
      id, company, contact_name, email, phone,
      address_street, address_city, address_state, address_zip,
      stage, value, build_fee, mrr, source,
      owner_id, created_at, stage_entered_at, activation_date, notes,
      owner:profiles!clients_owner_id_fkey ( name )
    `)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`getClient: ${error.message}`);
  if (!data) return null;
  return rowToDeal(data as unknown as ClientRow);
}
