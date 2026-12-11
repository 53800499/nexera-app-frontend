"use client";

import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

type LoadingBlockProps = {
  label?: string;
  className?: string;
  minHeight?: string;
  size?: "xs" | "sm" | "md" | "lg";
  variant?: "primary" | "white" | "accent" | "current";
  fullScreen?: boolean;
  bare?: boolean;
};

export function LoadingBlock({
  label = "Chargement en cours",
  className,
  minHeight = "min-h-[220px]",
  size = "lg",
  variant = "primary",
  fullScreen = false,
  bare = false,
}: LoadingBlockProps) {
  if (fullScreen) {
    return (
      <div
        className={cn(
          "fixed inset-0 z-[9990] flex min-h-screen w-screen flex-col items-center justify-center gap-4 bg-[var(--color-nexera-surface)] p-6 dark:bg-gray-900",
          className,
        )}
        aria-busy="true"
        aria-live="polite"
      >
        <Spinner size={size} variant={variant} />
        {label ? (
          <p className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">
            {label}
          </p>
        ) : null}
      </div>
    );
  }

  if (bare) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-3 py-8",
          className,
        )}
        aria-busy="true"
        aria-live="polite"
      >
        <Spinner size={size} variant={variant} />
        {label ? (
          <p className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">
            {label}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900",
        minHeight,
        className,
      )}
      aria-busy="true"
      aria-live="polite"
    >
      <Spinner size={size} variant={variant} />
      {label ? (
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {label}
        </p>
      ) : null}
    </div>
  );
}
