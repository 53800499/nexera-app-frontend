"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type SpinnerProps = {
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "white" | "accent";
  className?: string;
  label?: string;
};

const sizeMap = {
  sm: "h-5 w-5",
  md: "h-9 w-9",
  lg: "h-12 w-12",
} as const;

const variantMap = {
  primary: "text-[var(--color-nexera-primary)]",
  white: "text-white",
  accent: "text-[var(--color-nexera-accent)]",
} as const;

export function Spinner({
  size = "md",
  variant = "primary",
  className,
  label = "Chargement en cours",
}: SpinnerProps) {
  return (
    <Loader2 className={cn("animate-spin", sizeMap[size], variantMap[variant], className)} aria-hidden="true" />
  );
}
