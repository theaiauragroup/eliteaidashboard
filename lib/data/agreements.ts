import { createClient } from "@/lib/supabase/server";
import type { Agreement, AgreementLineItem } from "@/lib/mock-data";

type AgreementRow = {
  id: string;
  client_id: string;
  number: string;
  status: Agreement["status"];
  build_fee: number;
  monthly_retainer: number;
  created_at: string;
  sent_at: string | null;
  signed_at: string | null;
  declined_at: string | null;
  expires_at: string | null;
  line_items: Array<{
    service_id: string | null;
    name: string;
    price: number;
    billing: AgreementLineItem["billing"];
    qty: number;
  }>;
};

export async function getAgreements(): Promise<Agreement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agreements")
    .select(`
      id, client_id, number, status, build_fee, monthly_retainer,
      created_at, sent_at, signed_at, declined_at, expires_at,
      line_items:agreement_line_items ( service_id, name, price, billing, qty )
    `)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getAgreements: ${error.message}`);
  return (data as unknown as AgreementRow[]).map((r) => ({
    id: r.id,
    deal_id: r.client_id,
    number: r.number,
    status: r.status,
    line_items: (r.line_items ?? []).map((li) => ({
      service_id: li.service_id ?? "",
      name: li.name,
      price: Number(li.price ?? 0),
      billing: li.billing,
      qty: li.qty ?? 1,
    })),
    build_fee: Number(r.build_fee ?? 0),
    monthly_retainer: Number(r.monthly_retainer ?? 0),
    created_at: r.created_at,
    sent_at: r.sent_at,
    signed_at: r.signed_at,
    declined_at: r.declined_at,
    expires_at: r.expires_at,
  }));
}
