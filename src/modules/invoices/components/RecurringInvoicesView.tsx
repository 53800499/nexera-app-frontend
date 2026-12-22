"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CircleHelp,
  ExternalLink,
  Info,
  Play,
  Power,
  RefreshCw,
  Trash2,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";
import { useHelpDrawer } from "@/modules/help-center";

interface RecurringItem {
  id: string;
  frequency: string;
  nextExecution?: string;
  nextExecutionDate?: string;
  endDate?: string | null;
  isActive: boolean;
  invoice?: {
    id: string;
    number: string;
    totalTtc: number;
    currency?: string;
    client?: { name: string };
  };
  templateInvoice?: {
    id: string;
    number: string;
    totalTtc: number;
    currency?: string;
    client?: { name: string };
  };
  client?: { name: string };
}

const FREQ_LABELS: Record<string, string> = {
  WEEKLY: "Hebdomadaire",
  MONTHLY: "Mensuelle",
  QUARTERLY: "Trimestrielle",
  SEMI_ANNUAL: "Semestrielle",
  ANNUAL: "Annuelle",
  weekly: "Hebdomadaire",
  monthly: "Mensuelle",
  quarterly: "Trimestrielle",
  annual: "Annuelle",
};

const formatXof = (val?: number | null) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export function RecurringInvoicesView() {
  const { openHelp } = useHelpDrawer();
  const { confirm, showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningBatch, setRunningBatch] = useState(false);

  const recurringQuery = useQuery<RecurringItem[]>({
    queryKey: TENANT_QUERY_KEYS.recurringInvoices(tenantId, 50),
    queryFn: async () => {
      const res = await authorizedFetch<any>("/invoices/recurring?limit=50");
      return Array.isArray(res) ? res : res?.data || res?.items || [];
    },
    enabled: tenantId !== "anonymous",
  });

  const items = recurringQuery.data ?? [];
  const loading = recurringQuery.isLoading;
  const error = recurringQuery.error
    ? (recurringQuery.error as any)?.message ||
      "Impossible de charger les abonnements et factures récurrentes."
    : null;

  const load = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.recurringInvoicesAll(tenantId),
    });
  };

  const handleRunDueJob = async () => {
    setRunningBatch(true);
    try {
      await authorizedFetch("/invoices/recurring/process", { method: "POST" });
      await load();
      await showResult({
        variant: "success",
        title: "Exécution terminée",
        message: "Les factures récurrentes arrivées à échéance ont été générées en brouillon.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Exécution impossible",
        message: err?.message || "Erreur lors de la génération automatique.",
      });
    } finally {
      setRunningBatch(false);
    }
  };

  const handleGenerateNow = async (item: RecurringItem) => {
    setBusyId(item.id);
    try {
      await authorizedFetch(`/invoices/recurring/${item.id}/generate`, { method: "POST" });
      await load();
      await showResult({
        variant: "success",
        title: "Brouillon généré",
        message: "Une nouvelle facture brouillon a été créée depuis cet abonnement. Consultez Factures.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Génération impossible",
        message: err?.message || "Erreur lors de la génération immédiate.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = async (item: RecurringItem) => {
    setBusyId(item.id);
    try {
      await authorizedFetch(`/invoices/recurring/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      await load();
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Mise à jour impossible",
        message: err?.message || "Erreur lors de la modification de l'abonnement.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: RecurringItem) => {
    const ok = await confirm({
      title: "Supprimer cet abonnement ?",
      message: "Les factures déjà générées seront conservées, mais aucune nouvelle échéance ne sera générée.",
      confirmLabel: "Supprimer",
      variant: "danger",
    });
    if (!ok) return;
    setBusyId(item.id);
    try {
      await authorizedFetch(`/invoices/recurring/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Suppression impossible",
        message: err?.message || "Erreur lors de la suppression.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Abonnements & Factures Récurrentes" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Abonnements & Facturation Récurrente
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pilotez vos contrats mensuels, trimestriels ou annuels générés automatiquement par le planificateur.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select2
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as "ALL" | "ACTIVE" | "PAUSED")}
            >
              <option value="ALL">Tous ({items.length})</option>
              <option value="ACTIVE">Actifs</option>
              <option value="PAUSED">En pause</option>
            </Select2>
          </div>
          <Button size="sm" variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button size="sm" variant="primary" onClick={handleRunDueJob} disabled={runningBatch}>
            <Play className="h-4 w-4" />
            {runningBatch ? "Génération..." : "Lancer les échéances dues"}
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
        <p>
          Le planificateur automatique vérifie chaque jour vos abonnements actifs et crée les brouillons de factures 7 jours avant échéance. Pour créer un nouvel abonnement, ouvrez une facture existante dans{" "}
          <Link href="/factures" className="underline font-semibold">
            Factures
          </Link>{" "}
          et planifiez sa récurrence.
        </p>
      </div>

      <ComponentCard title={`Plannings récurrents (${items.length})`}>
        {loading ? (
          <LoadingBlock label="Chargement des abonnements..." />
        ) : error ? (
          <ErrorState title="Erreur" message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500">
            <CalendarClock className="mx-auto mb-2 h-8 w-8 text-gray-400" />
            Aucun abonnement récurrent configuré pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-100 bg-gray-50 text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-3 py-3">Client / Modèle</th>
                  <th className="px-3 py-3">Fréquence</th>
                  <th className="px-3 py-3">Prochaine échéance</th>
                  <th className="px-3 py-3 text-right">Montant TTC</th>
                  <th className="px-3 py-3 text-center">Statut</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {items
                  .filter((it) =>
                    statusFilter === "ALL"
                      ? true
                      : statusFilter === "ACTIVE"
                        ? it.isActive
                        : !it.isActive,
                  )
                  .map((item) => {
                    const tpl = item.templateInvoice || item.invoice;
                    const nextDate = item.nextExecutionDate || item.nextExecution;
                    return (
                  <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                    <td className="px-3 py-3">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {tpl?.client?.name || item.client?.name || "Client"}
                      </p>
                      {tpl?.id ? (
                        <Link
                          href={`/factures/${tpl.id}`}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-brand-600 hover:underline dark:text-brand-400"
                        >
                          Modèle : {tpl.number}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <p className="font-mono text-[11px] text-gray-400">
                          Modèle : {item.id.slice(0, 8)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {FREQ_LABELS[item.frequency] || item.frequency}
                    </td>
                    <td className="px-3 py-3 font-mono">
                      {nextDate
                        ? new Date(nextDate).toLocaleDateString("fr-FR")
                        : "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold">
                      {formatXof(tpl?.totalTtc)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.isActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {item.isActive ? "Actif" : "En pause"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleGenerateNow(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Générer
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleToggle(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {item.isActive ? "Pause" : "Activer"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </ComponentCard>
    </div>
  );
}

