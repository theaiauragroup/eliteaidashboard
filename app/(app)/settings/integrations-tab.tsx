"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";
import { Button } from "@/components/button";
import {
  CreditCard,
  Phone,
  Calendar,
  MessageSquare,
  Mail,
  Database,
  Zap,
  Plug,
  FileSignature,
  Wrench,
  Receipt,
  Magnet,
  Notebook,
  Github,
  Sparkles,
  ListTodo,
  Workflow,
  Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Integration = {
  key: string;
  name: string;
  description: string;
  category: string;
  icon: typeof CreditCard;
  status: "connected" | "available" | "coming_soon";
};

const INTEGRATIONS: Integration[] = [
  // Telephony / comms
  { key: "quo", name: "Quo (OpenPhone)", description: "Voice + SMS infrastructure for the Elite AI number. Every inbound text/call auto-creates a lead with full activity history.", category: "Telephony", icon: Phone, status: "connected" },
  { key: "slack", name: "Slack", description: "Get notifications, mention teammates, and resolve client threads from Slack.", category: "Communication", icon: MessageSquare, status: "available" },

  // Scheduling
  { key: "google_cal", name: "Google Calendar", description: "Sync demos and call bookings two-way. Updates client records automatically.", category: "Scheduling", icon: Calendar, status: "connected" },
  { key: "calendly", name: "Calendly", description: "Embed booking links per rep. Auto-create leads from new meetings.", category: "Scheduling", icon: Calendar, status: "available" },

  // Payments / billing
  { key: "stripe", name: "Stripe", description: "Charge build fees and recurring retainers. Activates payment on agreement signing.", category: "Payments", icon: CreditCard, status: "available" },
  { key: "quickbooks", name: "QuickBooks", description: "Sync invoices, payments, and customers to your books automatically.", category: "Accounting", icon: Receipt, status: "available" },

  // Email / documents
  { key: "resend", name: "Resend", description: "Send agreements, invoices, and client emails from your own domain.", category: "Email", icon: Mail, status: "available" },
  { key: "docusign", name: "DocuSign", description: "E-sign agreements. Webhook advances stage to Signed and triggers onboarding automatically.", category: "E-signature", icon: FileSignature, status: "available" },

  // Field service
  { key: "jobber", name: "Jobber", description: "Pull jobs, quotes, and customers from Jobber. Two-way sync for Elite Exteriors.", category: "Field Service", icon: Wrench, status: "available" },

  // External CRM
  { key: "hubspot", name: "HubSpot", description: "Two-way sync of contacts and deals for clients who keep their pipeline in HubSpot.", category: "CRM", icon: Magnet, status: "available" },

  // Internal tools
  { key: "notion", name: "Notion", description: "Pull SOPs, playbooks, and client wiki pages into agent context.", category: "Knowledge", icon: Notebook, status: "available" },
  { key: "linear", name: "Linear", description: "File bugs and feature asks from client conversations into the right Linear project.", category: "Project Mgmt", icon: ListTodo, status: "available" },
  { key: "github", name: "GitHub", description: "Open PRs, comment on issues, and tag bugs from the dev channel directly.", category: "Engineering", icon: Github, status: "available" },

  // AI / automation
  { key: "anthropic", name: "Anthropic", description: "Direct Claude access for advanced agents — bypass the Gateway when you need long context windows.", category: "AI", icon: Sparkles, status: "available" },
  { key: "ai_gateway", name: "Vercel AI Gateway", description: "Routes every Claude call through Vercel. Already wired for lead summaries.", category: "AI", icon: Bot, status: "connected" },
  { key: "zapier", name: "Zapier", description: "Connect to 6,000+ apps. Trigger workflows on any CRM event.", category: "Automation", icon: Zap, status: "available" },
  { key: "n8n", name: "n8n", description: "Self-hosted workflow automation. Lower cost than Zapier at scale.", category: "Automation", icon: Workflow, status: "available" },

  // Platform
  { key: "supabase", name: "Supabase", description: "Backend database, auth, and realtime. Powers the CRM under the hood.", category: "Infrastructure", icon: Database, status: "connected" },

  // Content
  { key: "lovable", name: "Lovable.dev", description: "Generate landing pages and microsites tied to each client.", category: "Content", icon: Plug, status: "coming_soon" },
];

const STATUS_META = {
  connected: { label: "Connected", color: "text-good border-good/40 bg-good/10" },
  available: { label: "Available", color: "text-accent border-accent/40 bg-accent-soft" },
  coming_soon: { label: "Coming soon", color: "text-ink-mute border-ink-faint/40" },
} as const;

export function IntegrationsTab() {
  const [items, setItems] = useState(INTEGRATIONS);
  const toast = useToast();

  function toggleConnection(key: string) {
    const item = items.find((i) => i.key === key);
    if (!item) return;
    if (item.status === "coming_soon") {
      toast.push({
        type: "info",
        title: `${item.name} not available yet`,
        description: "We'll send you a heads-up when it ships.",
      });
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.key === key
          ? { ...i, status: i.status === "connected" ? "available" : "connected" }
          : i
      )
    );
    toast.push({
      type: "success",
      title: item.status === "connected" ? `${item.name} disconnected` : `${item.name} connected`,
      description: item.status === "connected"
        ? "Existing data is preserved."
        : "OAuth handshake will happen here once wired.",
    });
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {items.map((i) => {
        const Icon = i.icon;
        const status = STATUS_META[i.status];
        return (
          <div
            key={i.key}
            className="card-surface p-5 flex flex-col"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 border border-border bg-bg grid place-items-center text-accent">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold text-ink">{i.name}</h3>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-ink-faint">
                    {i.category}
                  </div>
                </div>
              </div>
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 border text-[10px] font-mono uppercase tracking-wider",
                  status.color
                )}
              >
                {status.label}
              </span>
            </div>
            <p className="text-[12px] text-ink-mute leading-relaxed mb-4 flex-1">
              {i.description}
            </p>
            <Button
              variant={i.status === "connected" ? "secondary" : "primary"}
              onClick={() => toggleConnection(i.key)}
              disabled={i.status === "coming_soon"}
              size="sm"
            >
              {i.status === "connected" ? "Disconnect" : i.status === "coming_soon" ? "Notify me" : "Connect"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
