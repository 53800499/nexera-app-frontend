"use client";
import { formatAppCurrency } from "@/shared/utils/currency";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleHelp,
  Download,
  Info,
  Landmark,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import { ErrorState, LoadingBlock } from "@/shared/components/feedback";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";
import { useHelpDrawer } from "@/modules/help-center";
import {
  ImportReleveBancaireTab,
  JournalCaisseMobileMoneyTab,
} from "../components/TresorerieOperationsTabs";

interface TresorerieForecast {
  generatedAt: string;
  exerciceId?: string | null;
  exerciceLabel?: string | null;
  exercices?: Array<{ id: string; code: string; libelle: string; statut: string }>;
  soldeBanques: number;
  soldeCaisses: number;
  soldeMobileMoney?: number;
  soldeCreditsTresorerie?: number;
  soldeAutresClasse5?: number;
  totalDebitClasse5?: number;
  totalCreditClasse5?: number;
  soldeActuel: number;
  encaissements30j: number;
  decaissements30j: number;
  fluxNet30j: number;
  soldePrevisionnel90j: number;
  comptesTresorerie: Array<{
    numeroCompte: string;
    libelle: string;
    totalDebit?: number;
    totalCredit?: number;
    solde: number;
  }>;
  horizons: Array<{
    key: "ECHU" | "J0_30" | "J31_60" | "J61_90";
    label: string;
    entrees: number;
    sorties: number;
    fluxNet: number;
    soldeCumule: number;
  }>;
  echeancesEntrees: Array<{
    id: string;
    reference: string;
    tiers: string;
    dueDate: string;
    montant: number;
  }>;
  echeancesSorties: Array<{
    id: string;
    reference: string;
    tiers: string;
    dueDate: string;
    montant: number;
  }>;
}

const formatCurrency = (val?: number | null) =>
  formatAppCurrency(Number(val || 0));

const formatDate = (iso?: string | null) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("fr-FR");
};

export default function TresoreriePage() {
  const { openHelp } = useHelpDrawer();
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"previsionnel" | "caisses" | "import">("previsionnel");
  const [selectedExerciceId, setSelectedExerciceId] = useState<string>("");

  const forecastQuery = useQuery<TresorerieForecast>({
    queryKey: [...TENANT_QUERY_KEYS.tresorerieForecast(tenantId), selectedExerciceId || "auto"],
    queryFn: () =>
      authorizedFetch<TresorerieForecast>(
        selectedExerciceId
          ? `/dashboard/tresorerie?exerciceId=${encodeURIComponent(selectedExerciceId)}`
          : "/dashboard/tresorerie",
      ),
    enabled: tenantId !== "anonymous",
  });

  const data = forecastQuery.data ?? null;
  const isLoading = forecastQuery.isLoading;
  const error = forecastQuery.error
    ? (forecastQuery.error as any)?.message ||
      "Impossible de charger le tableau de trésorerie et le prévisionnel."
    : null;

  const load = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.tresorerieAll(tenantId),
    });
  };

  const handleExportCsv = () => {
    if (!data) return;
    const header = [
      "Horizon",
      "Entrees Prevues (FCFA)",
      "Sorties Prevues (FCFA)",
      "Flux Net (FCFA)",
      "Solde Cumule Projete (FCFA)",
    ];
    const rows = data.horizons.map((h) => [
      h.label,
      String(h.entrees),
      String(h.sorties),
      String(h.fluxNet),
      String(h.soldeCumule),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    void previewAndDownloadFile(
      "\uFEFF" + csv,
      `previsionnel-tresorerie-${new Date().toISOString().slice(0, 10)}.csv`,
      {
        title: "Trésorerie & Prévisionnel 30 / 60 / 90 jours",
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Trésorerie & Prévisionnel" />

      {/* En-tête & Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Trésorerie Classe 5 & Prévisionnel 30 / 60 / 90 jours
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pilotage en temps réel des soldes Banques/Caisses et projection des encaissements clients vs décaissements fournisseurs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data?.exercices && data.exercices.length > 0 && (
            <select
              aria-label="Exercice comptable"
              value={selectedExerciceId || data.exerciceId || ""}
              onChange={(e) => setSelectedExerciceId(e.target.value)}
              className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-gray-800 shadow-theme-xs focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              {data.exercices.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.libelle || ex.code} ({ex.statut})
                </option>
              ))}
            </select>
          )}
          <Link
            href="/comptabilite/grand-livre"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 transition"
          >
            Grand Livre
          </Link>
          <Button variant="outline" size="sm" onClick={load} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportCsv}
            disabled={!data || isLoading}
          >
            <Download className="h-4 w-4" />
            Exporter CSV
          </Button>
        </div>
      </div>

      {/* Bandeau de guidage */}
      <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
        <p>
          Le solde actuel (Trésorerie Nette SYSCOHADA) est calculé depuis vos écritures comptables validées de{" "}
          <strong>Classe 5 (Banques 52x/53x, Mobile Money 55x, Caisses 57x et Crédits de trésorerie/découverts 56x)</strong>. La projection à 90 jours
          croise automatiquement vos{" "}
          <Link href="/factures" className="underline font-semibold">
            factures clients impayées
          </Link>{" "}
          et vos{" "}
          <Link href="/achats" className="underline font-semibold">
            factures fournisseurs (401) à régler
          </Link>
          .
        </p>
      </div>

      {/* Onglets Trésorerie */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <nav className="-mb-px flex flex-wrap gap-6">
          {[
            { key: "previsionnel", label: "Vue Consolidée & Prévisionnel 30/60/90j" },
            { key: "caisses", label: "Journal de Caisse & Mobile Money" },
            { key: "import", label: "Import Relevés Bancaires (CSV / OFX)" },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as any)}
              className={`border-b-2 py-2.5 text-sm font-medium transition ${
                activeTab === t.key
                  ? "border-brand-500 text-brand-600 dark:text-brand-400"
                  : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "caisses" ? (
        <JournalCaisseMobileMoneyTab />
      ) : activeTab === "import" ? (
        <ImportReleveBancaireTab />
      ) : isLoading ? (
        <LoadingBlock label="Calcul du solde Classe 5 et des projections de trésorerie..." />
      ) : error ? (
        <ErrorState
          title="Erreur de chargement"
          message={error}
          onRetry={load}
        />
      ) : data ? (
        <>
          {/* 4 KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Solde Actuel (Cl. 5)
                </p>
                <Landmark className="h-4 w-4 text-brand-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(data.soldeActuel)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Banques : {formatCurrency(data.soldeBanques)} • Caisses :{" "}
                {formatCurrency(data.soldeCaisses)}
                {Number(data.soldeMobileMoney || 0) !== 0
                  ? ` • Mobile Money : ${formatCurrency(data.soldeMobileMoney)}`
                  : ""}
                {Number(data.soldeCreditsTresorerie || 0) !== 0
                  ? ` • Crédits tréso (56x) : ${formatCurrency(data.soldeCreditsTresorerie)}`
                  : ""}
                {Number(data.soldeAutresClasse5 || 0) !== 0
                  ? ` • Autres Cl. 5 : ${formatCurrency(data.soldeAutresClasse5)}`
                  : ""}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Flux Net (30 derniers j)
                </p>
                <Wallet className="h-4 w-4 text-emerald-500" />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  data.fluxNet30j >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {data.fluxNet30j > 0 ? "+" : ""}
                {formatCurrency(data.fluxNet30j)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                +{formatCurrency(data.encaissements30j)} / -{formatCurrency(data.decaissements30j)}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Solde Prévisionnel 90j
                </p>
                <TrendingUp className="h-4 w-4 text-indigo-500" />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  data.soldePrevisionnel90j >= 0
                    ? "text-gray-900 dark:text-white"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {formatCurrency(data.soldePrevisionnel90j)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Incluant créances & dettes échues + 90j
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Échéances Suivies
                </p>
                <ArrowDownLeft className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {data.echeancesEntrees.length + data.echeancesSorties.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {data.echeancesEntrees.length} clients • {data.echeancesSorties.length} fournisseurs
              </p>
            </div>
          </div>

          {/* Tableau Prévisionnel par Horizon */}
          <ComponentCard
            title="Plan de Trésorerie Prévisionnel par Horizon"
            desc="Projection cumulée à partir du solde comptable validé en Classe 5."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-3">Horizon</th>
                    <th className="px-4 py-3 text-right">Entrées prévues (Clients)</th>
                    <th className="px-4 py-3 text-right">Sorties prévues (Fournisseurs)</th>
                    <th className="px-4 py-3 text-right">Flux Net</th>
                    <th className="px-4 py-3 text-right">Solde Cumulé Projeté</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {data.horizons.map((h) => (
                    <tr key={h.key} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                        {h.key === "ECHU" ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            {h.label}
                          </span>
                        ) : (
                          h.label
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(h.entrees)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-rose-600 dark:text-rose-400">
                        -{formatCurrency(h.sorties)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold ${
                          h.fluxNet >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {h.fluxNet > 0 ? "+" : ""}
                        {formatCurrency(h.fluxNet)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-bold ${
                          h.soldeCumule >= 0
                            ? "text-gray-900 dark:text-white"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatCurrency(h.soldeCumule)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ComponentCard>

          {/* Détail des comptes Classe 5 (Aligné sur le Grand Livre : Débit, Crédit, Solde) */}
          {data.comptesTresorerie.length > 0 && (
            <ComponentCard
              title={`Détail des Comptes de Trésorerie (Classe 5)${data.exerciceLabel ? ` - ${data.exerciceLabel}` : ""}`}
              desc="Totaux Débit, Crédit et Soldes issus des écritures comptables validées de l'exercice actif (alignés avec le Grand Livre)."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      <th className="px-4 py-3">Compte</th>
                      <th className="px-4 py-3">Libellé</th>
                      <th className="px-4 py-3 text-right">Total Débit</th>
                      <th className="px-4 py-3 text-right">Total Crédit</th>
                      <th className="px-4 py-3 text-right">Solde (D − C)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.comptesTresorerie.map((c) => (
                      <tr key={c.numeroCompte}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                          {c.numeroCompte}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {c.libelle}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(c.totalDebit ?? 0)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-rose-700 dark:text-rose-400">
                          {formatCurrency(c.totalCredit ?? 0)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-bold ${
                            c.solde >= 0
                              ? "text-gray-900 dark:text-white"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {formatCurrency(c.solde)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2} className="px-4 py-3 text-right font-semibold">
                        Totaux Classe 5 :
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(data.totalDebitClasse5 ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-rose-700 dark:text-rose-400">
                        {formatCurrency(data.totalCreditClasse5 ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {formatCurrency(data.soldeActuel)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </ComponentCard>
          )}

          {/* 2 Colonnes : Prochaines Entrées vs Prochaines Sorties */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ComponentCard
              title="Encaissements Attendus (Clients)"
              desc={`${data.echeancesEntrees.length} facture(s) client(s) en attente de règlement`}
            >
              {data.echeancesEntrees.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Aucune créance client ouverte.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {data.echeancesEntrees.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <ArrowDownLeft className="h-4 w-4 text-emerald-500 shrink-0" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {item.tiers}
                          </p>
                          <p className="text-gray-500">
                            {item.reference} • Échéance {formatDate(item.dueDate)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(item.montant)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </ComponentCard>

            <ComponentCard
              title="Décaissements Prévus (Fournisseurs 401)"
              desc={`${data.echeancesSorties.length} facture(s) d'achat à régler`}
            >
              {data.echeancesSorties.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Aucune dette fournisseur ouverte.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {data.echeancesSorties.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <ArrowUpRight className="h-4 w-4 text-rose-500 shrink-0" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {item.tiers}
                          </p>
                          <p className="text-gray-500">
                            {item.reference} • Échéance {formatDate(item.dueDate)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                        -{formatCurrency(item.montant)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </ComponentCard>
          </div>
        </>
      ) : null}
    </div>
  );
}
