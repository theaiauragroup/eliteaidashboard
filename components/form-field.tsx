import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <div className="text-[11px] font-mono uppercase tracking-wider text-ink-mute mb-1.5">
        {label}
        {required && <span className="text-bad ml-1">*</span>}
      </div>
      {children}
      {hint && <div className="text-[11px] text-ink-faint mt-1">{hint}</div>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-[13px] text-ink placeholder:text-ink-faint transition-all focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10";

export const selectCls =
  "w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-[13px] text-ink transition-all focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10";
