"use client";

import { Spinner } from "./Spinner";

type LoadingScreenProps = {
  label?: string;
};

export function LoadingScreen({ label = "Chargement en cours" }: LoadingScreenProps) {
  return (
    <div
      className="fixed inset-0 z-[9990] flex min-h-screen w-screen flex-col items-center justify-center gap-4 bg-[var(--color-nexera-surface)] p-6 dark:bg-gray-900"
      aria-busy="true"
      aria-live="polite"
    >
      <Spinner size="lg" />
      <p className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">
        {label}
      </p>
    </div>
  );
}
