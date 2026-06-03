"use client";

import { useState } from "react";
import { ProfileTab } from "./profile-tab";
import { TeamTab } from "./team-tab";
import { NotificationsTab } from "./notifications-tab";
import { IntegrationsTab } from "./integrations-tab";
import { BillingTab } from "./billing-tab";
import { cn } from "@/lib/utils";
import { User, Users, Bell, Plug, CreditCard } from "lucide-react";
import type { User as TeamUser } from "@/lib/mock-data";

type Tab = "profile" | "team" | "notifications" | "integrations" | "billing";

const TABS: { key: Tab; label: string; icon: typeof User }[] = [
  { key: "profile", label: "Profile", icon: User },
  { key: "team", label: "Team", icon: Users },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "integrations", label: "Integrations", icon: Plug },
  { key: "billing", label: "Billing", icon: CreditCard },
];

export function SettingsTabs({
  profile,
  team,
}: {
  profile: TeamUser | null;
  team: TeamUser[];
}) {
  const [tab, setTab] = useState<Tab>("team");

  return (
    <>
      <div className="rise rise-1 -mt-2 mb-6 flex items-center gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = t.key === tab;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-[13.5px] font-medium tracking-tight transition-colors",
                active
                  ? "border-accent text-ink"
                  : "border-transparent text-ink-mute hover:text-ink"
              )}
            >
              <Icon
                className="h-4 w-4"
                strokeWidth={active ? 2.1 : 1.75}
              />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="rise rise-2">
        {tab === "profile" && <ProfileTab profile={profile} />}
        {tab === "team" && <TeamTab initialTeam={team} currentRole={profile?.role ?? "viewer"} />}
        {tab === "notifications" && <NotificationsTab />}
        {tab === "integrations" && <IntegrationsTab />}
        {tab === "billing" && <BillingTab />}
      </div>
    </>
  );
}
