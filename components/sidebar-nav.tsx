"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  KanbanSquare,
  Users,
  Package,
  FileSignature,
  Activity,
  Calendar,
  BarChart3,
  MessageSquare,
  Trophy,
  Bot,
  Inbox,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  kanban: KanbanSquare,
  users: Users,
  package: Package,
  signature: FileSignature,
  activity: Activity,
  calendar: Calendar,
  chart: BarChart3,
  message: MessageSquare,
  trophy: Trophy,
  bot: Bot,
  inbox: Inbox,
  settings: Settings,
};

type NavItem = { href: string; label: string; icon: keyof typeof ICONS };
type NavSection = { label: string; items: NavItem[] };

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/calendar", label: "Calendar", icon: "calendar" },
      { href: "/reports", label: "Reports", icon: "chart" },
    ],
  },
  {
    label: "Sales",
    items: [
      { href: "/leads", label: "Leads", icon: "inbox" },
      { href: "/pipeline", label: "Pipeline", icon: "kanban" },
      { href: "/clients", label: "Clients", icon: "users" },
      { href: "/agreements", label: "Agreements", icon: "signature" },
      { href: "/leaderboard", label: "Leaderboard", icon: "trophy" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/services", label: "Services", icon: "package" },
      { href: "/active-accounts", label: "Active Accounts", icon: "activity" },
      { href: "/agents", label: "AI Agents", icon: "bot" },
      { href: "/messages", label: "Messages", icon: "message" },
    ],
  },
  {
    label: "Workspace",
    items: [{ href: "/settings", label: "Settings", icon: "settings" }],
  },
];

export function SidebarNav() {
  const pathname = usePathname();
  const sections = NAV_SECTIONS;
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
      {sections.map((section) => (
        <div key={section.label}>
          <div className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
            {section.label}
          </div>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = ICONS[item.icon];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150",
                    active
                      ? "bg-accent-soft text-accent shadow-[inset_0_0_0_1px_var(--accent-soft)]"
                      : "text-ink-mute hover:bg-surface-hover hover:text-ink"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                  )}
                  <Icon
                    className={cn(
                      "h-[16px] w-[16px] shrink-0 transition-colors",
                      active
                        ? "text-accent"
                        : "text-ink-faint group-hover:text-ink-mute"
                    )}
                    strokeWidth={active ? 2.1 : 1.75}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
