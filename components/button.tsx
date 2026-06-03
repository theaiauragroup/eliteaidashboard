"use client";

import { ButtonHTMLAttributes, forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary: "btn-accent border-0",
  secondary:
    "border border-border bg-surface text-ink shadow-card hover:bg-surface-hover hover:border-border-strong",
  ghost: "text-ink-mute hover:text-ink hover:bg-surface-hover",
  danger:
    "border border-bad/30 bg-bad/5 text-bad hover:bg-bad hover:text-white hover:border-bad",
};

const SIZES: Record<Size, string> = {
  sm: "px-3 py-1.5 text-[12px] rounded-lg",
  md: "px-3.5 py-2 text-[13px] rounded-lg",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "secondary", size = "md", icon, children, className, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 font-medium tracking-tight transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
});
