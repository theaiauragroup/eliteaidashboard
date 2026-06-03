"use client";

import { useState, useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

/**
 * AppShell — owns layout positioning and responsive behavior.
 * Desktop (lg+): fixed sidebar rail. Mobile: top bar + slide-in drawer.
 * `panel` is the server-rendered <Sidebar /> content.
 */
export function AppShell({
  panel,
  children,
}: {
  panel: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the drawer on navigation
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="flex min-h-screen">
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-screen w-[244px] shrink-0 border-r border-border lg:block">
        {panel}
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-bg-elevated/80 px-4 backdrop-blur-xl lg:hidden">
        <span className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-strong text-[13px] font-bold text-white shadow-glow">
            E
          </span>
          <span className="text-[15px] font-bold tracking-tight text-ink">
            Elite AI
          </span>
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface text-ink-mute transition-colors hover:text-ink"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>

      {/* Mobile drawer + scrim */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          open ? "" : "pointer-events-none"
        }`}
        aria-hidden={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute left-0 top-0 h-full w-[280px] max-w-[82%] border-r border-border shadow-lifted transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="absolute right-3 top-4 z-10 grid h-8 w-8 place-items-center rounded-lg text-ink-mute transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
          {panel}
        </div>
      </div>

      {/* Main content */}
      <main className="w-full min-w-0 flex-1 px-4 pb-12 pt-[4.75rem] sm:px-6 lg:max-w-[1700px] lg:px-9 lg:pt-8">
        {children}
      </main>
    </div>
  );
}
