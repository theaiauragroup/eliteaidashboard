"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Deal, Stage, STAGES } from "@/lib/mock-data";
import { StageBadge } from "@/components/stage-badge";
import { formatCurrency, daysAgo } from "@/lib/utils";
import { Search, ArrowUpDown } from "lucide-react";

type SortKey = "company" | "value" | "mrr" | "stage_entered_at";

export function ClientsTable({ clients }: { clients: Deal[] }) {
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<Stage | "all">("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("stage_entered_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const owners = useMemo(
    () => Array.from(new Set(clients.map((c) => c.owner).filter(Boolean))),
    [clients]
  );

  const filtered = useMemo(() => {
    let rows = clients.filter((c) => {
      if (stageFilter !== "all" && c.stage !== stageFilter) return false;
      if (ownerFilter !== "all" && c.owner !== ownerFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        return (
          c.company.toLowerCase().includes(q) ||
          c.contact_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.address.city.toLowerCase().includes(q) ||
          c.address.state.toLowerCase().includes(q)
        );
      }
      return true;
    });
    rows = [...rows].sort((a, b) => {
      let av: number | string = a[sortKey] as never;
      let bv: number | string = b[sortKey] as never;
      if (sortKey === "stage_entered_at") {
        av = new Date(av as string).getTime();
        bv = new Date(bv as string).getTime();
      }
      if (av === bv) return 0;
      const cmp = av < bv ? -1 : 1;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [clients, query, stageFilter, ownerFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[280px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, contact, email, city…"
            className="w-full rounded-lg border border-border bg-surface py-2.5 pl-9 pr-3 text-[13px] text-ink shadow-card transition-all placeholder:text-ink-faint focus:border-accent/50 focus:outline-none focus:ring-4 focus:ring-accent/10"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as Stage | "all")}
          className="rounded-lg border border-border bg-surface px-3 py-2.5 text-[12.5px] text-ink shadow-card transition-all focus:border-accent/50 focus:outline-none focus:ring-4 focus:ring-accent/10"
        >
          <option value="all">All stages</option>
          {STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2.5 text-[12.5px] text-ink shadow-card transition-all focus:border-accent/50 focus:outline-none focus:ring-4 focus:ring-accent/10"
        >
          <option value="all">All owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <div className="ml-auto font-mono text-[11px] tabular text-ink-faint">
          {filtered.length} of {clients.length}
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        <table className="w-full text-[13px]">
          <thead className="bg-surface-hover/60 text-ink-mute">
            <tr>
              <Th onClick={() => toggleSort("company")} active={sortKey === "company"}>
                Client
              </Th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Primary Contact
              </th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Location
              </th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Stage
              </th>
              <Th onClick={() => toggleSort("value")} active={sortKey === "value"} right>
                Value
              </Th>
              <Th onClick={() => toggleSort("mrr")} active={sortKey === "mrr"} right>
                MRR
              </Th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">
                Owner
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr
                key={c.id}
                className="border-t border-border/60 hover:bg-surface-hover transition-colors"
              >
                <td className="px-4 py-3.5">
                  <Link
                    href={`/clients/${c.id}`}
                    className="text-ink hover:text-accent transition-colors"
                  >
                    {c.company}
                  </Link>
                  <div className="text-[11px] text-ink-faint mt-0.5 font-mono tabular">
                    {daysAgo(c.stage_entered_at)}d in stage
                  </div>
                </td>
                <td className="px-4 py-3.5 text-ink-dim">
                  <div>{c.contact_name}</div>
                  <div className="text-[11px] text-ink-faint">{c.email}</div>
                </td>
                <td className="px-4 py-3.5 text-ink-dim">
                  <div>
                    {c.address.city}, {c.address.state}
                  </div>
                  <div className="text-[11px] text-ink-faint">{c.address.zip}</div>
                </td>
                <td className="px-4 py-3.5">
                  <StageBadge stage={c.stage} />
                </td>
                <td className="px-4 py-3.5 text-right text-ink font-mono tabular">
                  {formatCurrency(c.value)}
                </td>
                <td className="px-4 py-3.5 text-right text-good font-mono tabular">
                  {c.mrr > 0 ? formatCurrency(c.mrr) : "—"}
                </td>
                <td className="px-4 py-3.5 text-ink-dim font-mono uppercase text-[11px] tracking-wider">
                  {c.owner}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-16 text-center text-[13px] text-ink-mute"
                >
                  No clients match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Th({
  children,
  onClick,
  active,
  right,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  right?: boolean;
}) {
  return (
    <th
      className={`px-4 py-3 font-mono text-[10px] uppercase tracking-wider ${
        right ? "text-right" : "text-left"
      }`}
    >
      <button
        onClick={onClick}
        className={`inline-flex items-center gap-1 hover:text-ink transition-colors ${
          active ? "text-ink" : ""
        } ${right ? "flex-row-reverse" : ""}`}
      >
        {children}
        <ArrowUpDown className="h-2.5 w-2.5" />
      </button>
    </th>
  );
}
