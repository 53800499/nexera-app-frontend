"use client";

import { useQueryClient } from "@tanstack/react-query";
import { triggerOrdersSync } from "../services/ordersSyncActions";
import { useOrdersSyncStore } from "../store/ordersSyncStore";

export function OrdersSyncStatusBadge() {
  const queryClient = useQueryClient();
  const { isSyncing, pendingCount, lastError } = useOrdersSyncStore();

  if (pendingCount === 0 && !isSyncing && !lastError) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      {pendingCount > 0 ? (
        <span className="rounded-full bg-warning-50 px-2.5 py-1 text-xs font-medium text-warning-700 dark:bg-warning-500/10 dark:text-warning-300">
          Commandes · {pendingCount} en attente
        </span>
      ) : null}

      {isSyncing ? (
        <span className="text-xs text-gray-500">Sync. commandes...</span>
      ) : null}

      {pendingCount > 0 || lastError ? (
        <button
          type="button"
          onClick={() => void triggerOrdersSync(queryClient)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800 transition shadow-theme-xs text-gray-700 dark:text-gray-300"
        >
          Synchroniser
        </button>
      ) : null}
    </div>
  );
}
