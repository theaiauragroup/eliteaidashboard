import { createClient } from "@/lib/supabase/server";
import type { Activity, Lead, LeadSource, LeadStage } from "@/lib/mock-data";

type LeadRow = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  company: string | null;
  stage: LeadStage;
  source: LeadSource;
  source_detail: string | null;
  owner_id: string | null;
  objections: string[] | null;
  lost_reason: string | null;
  ai_summary: string | null;
  ai_summary_at: string | null;
  created_at: string;
  stage_entered_at: string;
  last_activity_at: string;
  converted_client_id: string | null;
  notes: string | null;
  owner: { name: string } | null;
};

function rowToLead(r: LeadRow): Lead {
  return {
    id: r.id,
    name: r.name ?? "",
    phone: r.phone ?? "",
    email: r.email ?? "",
    company: r.company ?? "",
    stage: r.stage,
    source: r.source,
    source_detail: r.source_detail ?? "",
    owner: r.owner?.name ?? "",
    owner_id: r.owner_id,
    objections: r.objections ?? [],
    lost_reason: r.lost_reason ?? "",
    ai_summary: r.ai_summary ?? "",
    ai_summary_at: r.ai_summary_at,
    created_at: r.created_at,
    stage_entered_at: r.stage_entered_at,
    last_activity_at: r.last_activity_at,
    converted_client_id: r.converted_client_id,
    notes: r.notes ?? "",
  };
}

const SELECT = `
  id, name, phone, email, company, stage, source, source_detail,
  owner_id, objections, lost_reason, ai_summary, ai_summary_at,
  created_at, stage_entered_at, last_activity_at, converted_client_id, notes,
  owner:profiles!leads_owner_id_fkey ( name )
`;

export async function getLeads(): Promise<Lead[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select(SELECT)
    .order("last_activity_at", { ascending: false });
  if (error) throw new Error(`getLeads: ${error.message}`);
  return (data as unknown as LeadRow[]).map(rowToLead);
}

export async function getLead(id: string): Promise<Lead | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`getLead: ${error.message}`);
  if (!data) return null;
  return rowToLead(data as unknown as LeadRow);
}

type LeadActivityRow = {
  id: string;
  lead_id: string;
  type: Activity["type"];
  body: string;
  created_at: string;
  direction: "inbound" | "outbound" | "internal";
  metadata: Record<string, unknown> | null;
  author: { name: string } | null;
};

export type ObjectionStat = { tag: string; count: number };
export type LostLeadRow = {
  id: string;
  name: string;
  phone: string;
  source: LeadSource;
  lost_reason: string;
  objections: string[];
  stage_entered_at: string;
};
export type LeadSourceStat = {
  source: LeadSource;
  total: number;
  won: number;
  lost: number;
  open: number;
  win_rate: number;
};

export async function getObjectionStats(): Promise<ObjectionStat[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("objections");
  if (error) throw new Error(`getObjectionStats: ${error.message}`);
  const tally = new Map<string, number>();
  for (const row of (data ?? []) as { objections: string[] | null }[]) {
    for (const tag of row.objections ?? []) {
      tally.set(tag, (tally.get(tag) ?? 0) + 1);
    }
  }
  return [...tally.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getRecentLostLeads(limit = 10): Promise<LostLeadRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("id, name, phone, source, lost_reason, objections, stage_entered_at")
    .eq("stage", "lost")
    .order("stage_entered_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`getRecentLostLeads: ${error.message}`);
  return (data as unknown as {
    id: string;
    name: string | null;
    phone: string | null;
    source: LeadSource;
    lost_reason: string | null;
    objections: string[] | null;
    stage_entered_at: string;
  }[]).map((r) => ({
    id: r.id,
    name: r.name ?? "",
    phone: r.phone ?? "",
    source: r.source,
    lost_reason: r.lost_reason ?? "",
    objections: r.objections ?? [],
    stage_entered_at: r.stage_entered_at,
  }));
}

export async function getLeadSourceStats(): Promise<LeadSourceStat[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("source, stage");
  if (error) throw new Error(`getLeadSourceStats: ${error.message}`);
  const groups = new Map<LeadSource, { total: number; won: number; lost: number; open: number }>();
  for (const row of (data ?? []) as { source: LeadSource; stage: LeadStage }[]) {
    const g = groups.get(row.source) ?? { total: 0, won: 0, lost: 0, open: 0 };
    g.total += 1;
    if (row.stage === "won") g.won += 1;
    else if (row.stage === "lost") g.lost += 1;
    else g.open += 1;
    groups.set(row.source, g);
  }
  return [...groups.entries()]
    .map(([source, g]) => {
      const closed = g.won + g.lost;
      return {
        source,
        total: g.total,
        won: g.won,
        lost: g.lost,
        open: g.open,
        win_rate: closed > 0 ? (g.won / closed) * 100 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export async function getActivitiesByLead(leadId: string): Promise<Activity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activities")
    .select(`
      id, lead_id, type, body, created_at, direction, metadata,
      author:profiles!activities_author_id_fkey ( name )
    `)
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getActivitiesByLead: ${error.message}`);
  return (data as unknown as LeadActivityRow[]).map((r) => ({
    id: r.id,
    deal_id: r.lead_id,
    type: r.type,
    body: r.body,
    created_at: r.created_at,
    author: r.author?.name ?? "",
    direction: r.direction,
    metadata: r.metadata ?? undefined,
  }));
}
