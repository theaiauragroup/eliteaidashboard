import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  delta,
  hint,
  size = "default",
  accent = false,
}: {
  label: string;
  value: string;
  delta?: string;
  hint?: string;
  size?: "default" | "lg";
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative border border-border p-6 bg-surface/40 hover:bg-surface transition-colors group",
        size === "lg" && "p-8"
      )}
    >
      <div className="eyebrow mb-3">{label}</div>
      <div
        className={cn(
          "display-italic leading-none",
          size === "lg" ? "text-[88px]" : "text-[56px]",
          accent ? "text-accent" : "text-ink"
        )}
      >
        {value}
      </div>
      {delta && (
        <div className="mt-3 text-[12px] text-ink-mute font-mono tabular">
          {delta}
        </div>
      )}
      {hint && (
        <div className="mt-1 text-[11px] text-ink-faint">{hint}</div>
      )}
    </div>
  );
}
