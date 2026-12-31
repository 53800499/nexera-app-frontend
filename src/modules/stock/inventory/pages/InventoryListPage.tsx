"use client";

import { useState } from "react";
import Link from "next/link";
import { Calculator } from "lucide-react";
import {
  ErrorState,
  LoadingBlock,
  useActionFeedback,
} from "@/shared/components/feedback";
import { inventoryApi } from "../services/inventoryApi.service";
import { RequireStockAccess } from "../../components/RequireStockAccess";
import { StockSubmoduleNav } from "../../components/StockSubmoduleNav";
import { useStockAccess } from "../../hooks/useStockAccess";
import { useInventories } from "../hooks/useInventory";
import { StockSyncStatusBadge } from "../../offline";
import {
  INVENTORY_STATUS_LABELS,
  INVENTORY_TYPE_LABELS,
} from "../utils/inventoryLabels";
import type {
  InventorySession,
  InventorySessionStatus,
} from "../types/inventory.types";

function statusClass(status: InventorySessionStatus) {
  switch (status) {
    case "closed":
    case "validated":
      return "bg-emerald-50 text-emerald-700";
    case "counting":
    case "recount":
      return "bg-sky-50 text-sky-700";
    case "analyzing":
      return "bg-amber-50 text-amber-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function InventoriesTable({ sessions }: { sessions: InventorySession[] }) {
  if (sessions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
        Aucune session d&apos;inventaire.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
      <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
        <thead className="bg-gray-50 dark:bg-gray-900/50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-600">N°</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">
              Entrepôt
            </th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">
              Lignes
            </th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">
              Statut
            </th>
            <th className="px-4 py-3 text-right font-medium text-gray-600 whitespace-nowrap">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {sessions.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-3 font-mono text-xs">{s.number}</td>
              <td className="px-4 py-3">
                {INVENTORY_TYPE_LABELS[s.type] ?? s.type}
              </td>
              <td className="px-4 py-3">
                {s.warehouse
                  ? `${s.warehouse.code} - ${s.warehouse.name}`
                  : "-"}
              </td>
              <td className="px-4 py-3">{s._count?.lines ?? "-"}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(s.status)}`}
                >
                  {INVENTORY_STATUS_LABELS[s.status] ?? s.status}
                </span>
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <Link
                  href={`/stock/inventaires/${s.id}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                >
                  Voir
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function InventoryListPage() {
  const { canManageStock } = useStockAccess();
  const { listQuery } = useInventories();
  const { confirm, showResult } = useActionFeedback();
  const [postingVariation, setPostingVariation] = useState(false);

  const handleComptabiliserVariation = async () => {
    const todayLabel = new Date().toLocaleDateString("fr-FR");
    const ok = await confirm({
      title: `Comptabiliser l'OD de variation de stock (${todayLabel}) ?`,
      message:
        `Compare la valorisation actuelle du stock au CMUP avec le solde comptable des comptes 31x à la date du ${todayLabel}, puis génère l'OD SYSCOHADA correspondante (3111 / 6031).`,
      confirmLabel: "Comptabiliser l'OD",
    });
    if (!ok) return;

    try {
      setPostingVariation(true);
      const res = await inventoryApi.comptabiliserVariation();
      if (res.skipped) {
        await showResult({
          variant: "success",
          title: "Aucune variation à comptabiliser",
          message:
            res.message ||
            `Stock CMUP (${res.stockFinalCmup.toLocaleString("fr-FR")} FCFA) déjà aligné sur le stock comptable 31x.`,
        });
      } else {
        await showResult({
          variant: "success",
          title: "OD de variation de stock comptabilisée",
          message: `${res.sens || "Variation"} : ${Math.abs(res.variation).toLocaleString("fr-FR")} FCFA (Stock CMUP : ${res.stockFinalCmup.toLocaleString("fr-FR")} FCFA vs Comptable 31x : ${res.stockComptableActuel.toLocaleString("fr-FR")} FCFA).`,
        });
      }
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Comptabilisation impossible",
        message:
          err?.message ||
          "Impossible de générer l'OD de variation de stock.",
      });
    } finally {
      setPostingVariation(false);
    }
  };

  return (
    <RequireStockAccess>
      <div className="space-y-4">
        <StockSubmoduleNav />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
                Inventaires physiques
              </h1>
              <StockSyncStatusBadge />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Planifiez vos comptages totaux ou tournants, contrôlez les écarts et validez les ajustements.
            </p>
          </div>
          {canManageStock ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleComptabiliserVariation}
                disabled={postingVariation}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20 transition shadow-theme-xs"
              >
                <Calculator className="w-4 h-4" />
                {postingVariation
                  ? "Comptabilisation..."
                  : "OD Variation stock (3111/6031)"}
              </button>
              <Link
                href="/stock/inventaires/nouveau"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
              >
                Nouvel inventaire
              </Link>
            </div>
          ) : null}
        </div>

        {listQuery.isLoading && (
          <LoadingBlock label="Chargement des inventaires..." />
        )}
        {listQuery.isError && (
          <ErrorState
            title="Impossible de charger les inventaires"
            message="Le chargement des sessions d'inventaire a échoué. Que faire : vérifiez votre connexion puis cliquez sur Réessayer."
            onRetry={() => listQuery.refetch()}
          />
        )}
        {listQuery.data ? (
          <InventoriesTable sessions={listQuery.data} />
        ) : null}
      </div>
    </RequireStockAccess>
  );
}
