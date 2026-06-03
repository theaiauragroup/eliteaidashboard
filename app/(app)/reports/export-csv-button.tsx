"use client";

import { Download } from "lucide-react";

type Props = {
  deals: Array<{
    company: string;
    contact_name: string;
    email: string;
    phone: string;
    stage: string;
    value: number;
    build_fee: number;
    mrr: number;
    source: string;
    owner: string;
    created_at: string;
    stage_entered_at: string;
  }>;
  leads: Array<{
    name: string;
    phone: string;
    email: string;
    company: string;
    stage: string;
    source: string;
    lost_reason: string;
    objections: string[];
    created_at: string;
    last_activity_at: string;
  }>;
};

function toCSV(rows: Record<string, string | number>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const v = String(r[h] ?? "").replace(/"/g, '""');
          return v.includes(",") || v.includes('"') || v.includes("\n")
            ? `"${v}"`
            : v;
        })
        .join(",")
    ),
  ];
  return lines.join("\n");
}

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportCSVButton({ deals, leads }: Props) {
  function handleExport() {
    const today = new Date().toISOString().slice(0, 10);

    // Sheet 1 — Clients/Deals
    const clientRows = deals.map((d) => ({
      Company: d.company,
      Contact: d.contact_name,
      Email: d.email,
      Phone: d.phone,
      Stage: d.stage,
      "Deal Value": d.value,
      "Build Fee": d.build_fee,
      MRR: d.mrr,
      "Annual Value": d.mrr * 12,
      Source: d.source,
      Owner: d.owner,
      "Created At": d.created_at.slice(0, 10),
      "Stage Updated": d.stage_entered_at.slice(0, 10),
    }));

    // Sheet 2 — Leads
    const leadRows = leads.map((l) => ({
      Name: l.name,
      Phone: l.phone,
      Email: l.email,
      Company: l.company,
      Stage: l.stage,
      Source: l.source,
      "Lost Reason": l.lost_reason,
      Objections: l.objections.join("; "),
      "Created At": l.created_at.slice(0, 10),
      "Last Activity": l.last_activity_at.slice(0, 10),
    }));

    download(`eliteai-clients-${today}.csv`, toCSV(clientRows));

    // Small delay so browser doesn't block second download
    setTimeout(() => {
      download(`eliteai-leads-${today}.csv`, toCSV(leadRows));
    }, 300);
  }

  return (
    <button
      onClick={handleExport}
      className="inline-flex items-center gap-1.5 px-3 py-2 card-surface hover:bg-surface-hover text-ink text-[12px] font-mono uppercase tracking-wider transition-colors"
    >
      <Download className="h-3 w-3" /> Export CSV
    </button>
  );
}
