import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { getCurrentProfile } from "@/lib/data/profile";
import { ROLE_META } from "@/lib/mock-data";
import { SidebarNav } from "./sidebar-nav";
import { SignOutButton } from "./sign-out-button";

/**
 * SidebarPanel — the full sidebar content (brand, nav, profile footer).
 * Positioning is owned by AppShell so the same panel renders in both the
 * desktop rail and the mobile drawer.
 */
export async function Sidebar() {
  const profile = await getCurrentProfile();
  const roleLabel = profile ? ROLE_META[profile.role].label : "Member";

  return (
    <div className="flex h-full flex-col bg-bg-elevated">
      {/* Brand */}
      <div className="px-5 pt-6 pb-5">
        <Link href="/dashboard" className="group flex items-center gap-3">
          <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-strong text-[15px] font-bold text-white shadow-glow">
            E
            <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/20" />
          </span>
          <span className="leading-none">
            <span className="block text-[10.5px] font-mono uppercase tracking-[0.16em] text-ink-faint">
              Pipeline OS
            </span>
            <span className="mt-1 block text-[17px] font-bold tracking-tight text-ink transition-colors group-hover:text-accent">
              Elite AI
            </span>
          </span>
        </Link>
      </div>

      <SidebarNav />

      {/* Profile footer */}
      <div className="m-3 mt-2 flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 shadow-card">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-strong text-[11px] font-semibold text-white shadow-card">
            {profile?.initials ?? "?"}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-medium leading-tight text-ink">
              {profile?.name ?? "Not signed in"}
            </div>
            <div className="text-[10px] font-medium uppercase leading-tight tracking-wider text-ink-mute">
              {roleLabel}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <SignOutButton />
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
