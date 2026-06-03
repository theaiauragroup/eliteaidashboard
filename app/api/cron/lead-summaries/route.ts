import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { summarizeLead, type ActivityForSummary } from "@/lib/ai/summarize-lead";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Cap a single run so we don't hit timeout or run up the token bill on backlog days.
const MAX_LEADS_PER_RUN = 20;

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return runOnce();
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return runOnce();
}

function authorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

async function runOnce() {
  const supabase = createAdminClient();

  // Active stages only — we don't keep re-summarizing won/lost.
  // PostgREST can't compare two columns in a filter, so we fetch active leads
  // ordered by recency and filter for stale-summary in JS.
  const { data: candidates, error } = await supabase
    .from("leads")
    .select(
      "id, name, phone, email, company, stage, source, objections, ai_summary_at, last_activity_at",
    )
    .in("stage", ["new", "contacted", "qualified", "proposal", "negotiation"])
    .order("last_activity_at", { ascending: false })
    .limit(MAX_LEADS_PER_RUN * 5);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const leads = (candidates ?? [])
    .filter((l) => {
      if (!l.ai_summary_at) return true;
      return new Date(l.ai_summary_at).getTime() < new Date(l.last_activity_at).getTime();
    })
    .slice(0, MAX_LEADS_PER_RUN);

  if (leads.length === 0) {
    return NextResponse.json({ ok: true, processed: 0 });
  }

  const results: { id: string; ok: boolean; error?: string }[] = [];

  for (const lead of leads) {
    try {
      const { data: acts, error: actErr } = await supabase
        .from("activities")
        .select(`
          type, direction, body, created_at,
          author:profiles!activities_author_id_fkey(name)
        `)
        .eq("lead_id", lead.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (actErr) throw new Error(actErr.message);

      const activities: ActivityForSummary[] = (acts ?? []).map((a) => {
        const author = a.author as { name?: string } | { name?: string }[] | null;
        const authorName = Array.isArray(author)
          ? author[0]?.name ?? ""
          : author?.name ?? "";
        return {
          type: a.type as string,
          direction: a.direction as string,
          body: a.body as string,
          created_at: a.created_at as string,
          author: authorName,
        };
      });

      const summary = await summarizeLead(
        {
          name: lead.name ?? "",
          phone: lead.phone ?? "",
          email: lead.email ?? "",
          company: lead.company ?? "",
          stage: lead.stage as string,
          source: lead.source as string,
          objections: (lead.objections as string[]) ?? [],
        },
        activities,
      );

      const { error: updateErr } = await supabase
        .from("leads")
        .update({
          ai_summary: summary,
          ai_summary_at: new Date().toISOString(),
        })
        .eq("id", lead.id);
      if (updateErr) throw new Error(updateErr.message);

      results.push({ id: lead.id, ok: true });
    } catch (err) {
      results.push({
        id: lead.id,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return NextResponse.json({
    ok: true,
    processed: results.length,
    succeeded: results.filter((r) => r.ok).length,
    results,
  });
}
