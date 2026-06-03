import { Stage } from "@/lib/mock-data";
import { STAGE_LABELS } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const STYLES: Record<Stage, { wrap: string; dot: string }> = {
  new: { wrap: "bg-ink-faint/10 text-ink-mute", dot: "bg-ink-mute" },
  qualified: { wrap: "bg-cool/10 text-cool", dot: "bg-cool" },
  demo_booked: { wrap: "bg-violet/10 text-violet", dot: "bg-violet" },
  agreement_sent: { wrap: "bg-accent-soft text-accent", dot: "bg-accent" },
  signed: { wrap: "bg-good/12 text-good", dot: "bg-good" },
  in_development: { wrap: "bg-accent/12 text-accent-strong", dot: "bg-accent-strong" },
  active: { wrap: "bg-good/12 text-good", dot: "bg-good" },
  lost: { wrap: "bg-bad/10 text-bad", dot: "bg-bad" },
};

export function StageBadge({
  stage,
  size = "sm",
}: {
  stage: Stage;
  size?: "sm" | "md";
}) {
  const s = STYLES[stage];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[12px]",
        s.wrap
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {STAGE_LABELS[stage]}
    </span>
  );
}
