"use client";

import { ReactNode } from "react";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast";

export function ComingSoonButton({
  label,
  icon,
  feature,
  variant = "primary",
}: {
  label: string;
  icon?: ReactNode;
  feature: string;
  variant?: "primary" | "secondary";
}) {
  const toast = useToast();
  return (
    <Button
      variant={variant}
      icon={icon}
      onClick={() =>
        toast.push({
          type: "info",
          title: `${feature} builder coming soon`,
          description: "Wiring this up next. Mock click recorded — design is locked.",
        })
      }
    >
      {label}
    </Button>
  );
}
