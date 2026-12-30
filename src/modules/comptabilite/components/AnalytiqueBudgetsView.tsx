"use client";
import { formatAppCurrency, formatAppNumber, useActiveCurrency } from "@/shared/utils/currency";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CircleHelp,
  Download,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Target,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";
import { useHelpDrawer } from "@/modules/help-center";

interface AnalytiqueSectionRow {
  sectionId: string;
  code: string;
  libelle: string;
  actif: boolean;
  axe: string;
  notes: string | null;
  budgetProduits: number;
  realiseProduits: number;
  ecartProduits: number;
  budgetCharges: number;
  realiseCharges: number;
  ecartCharges: number;
  margePrevue: number;
  margeRealisee: number;
  ecartMarge: number;
  tauxRealisationProduits: number | null;
  tauxConsommationCharges: number | null;
  nbLignes: number;
}

interface AnalytiqueDashboard {
  annee: number;
  totaux: {
    budgetProduits: number;
    realiseProduits: number;
    budgetCharges: number;
    realiseCharges: number;
    margePrevue: number;
    margeRealisee: number;
  };
  sections: AnalytiqueSectionRow[];
}

const AXE_LABELS: Record<string, string> = {
  PROJET: "Projet",
  AGENCE: "Agence / Site",
  CHANTIER: "Chantier",
  DEPARTEMENT: "Département",
};

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const formatXof = (val?: number | null) =>
  formatAppCurrency(Number(val || 0));

const formatAmount = (val?: number | null) =>
  formatAppNumber(Number(val || 0));

export function AnalytiqueBudgetsView() {
  const { symbol: currencySymbol } = useActiveCurrency();
  const { openHelp } = useHelpDrawer();
  const { showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryClient = useQueryClient();

  const currentYear = new Date().getFullYear();
  const [annee, setAnnee] = useState<number>(currentYear);
  const [axeFilter, setAxeFilter] = useState<string>("ALL");

  const analytiqueQuery = useQuery<AnalytiqueDashboard>({
    queryKey: TENANT_QUERY_KEYS.analytiqueBudgets(tenantId, annee),
    queryFn: () =>
      authorizedFetch<AnalytiqueDashboard>(
        `/compta/analytique/tableau-bord?annee=${annee}`,
      ),
    enabled: tenantId !== "anonymous",
  });

  const data = analytiqueQuery.data ?? null;
  const loading = analytiqueQuery.isLoading;
  const error = analytiqueQuery.error
    ? (analytiqueQuery.error as any)?.message ||
      "Impossible de charger le tableau de bord analytique & budgets."
    : null;

  // Modal Section
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [secCode, setSecCode] = useState("");
  const [secLibelle, setSecLibelle] = useState("");
  const [savingSection, setSavingSection] = useState(false);

  // Modal Budget
  const [budgetTarget, setBudgetTarget] = useState<AnalytiqueSectionRow | null>(null);
  const [budgetAxe, setBudgetAxe] = useState("PROJET");
  const [budgetProduits, setBudgetProduits] = useState(0);
  const [budgetCharges, setBudgetCharges] = useState(0);
  const [budgetNotes, setBudgetNotes] = useState("");
  const [savingBudget, setSavingBudget] = useState(false);

  const load = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.analytiqueAll(tenantId),
    });
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secCode.trim() || !secLibelle.trim()) return;
    setSavingSection(true);
    try {
      await authorizedFetch("/compta/analytique/sections", {
        method: "POST",
        body: JSON.stringify({
          code: secCode.trim().toUpperCase(),
          libelle: secLibelle.trim(),
        }),
      });
      setShowSectionModal(false);
      setSecCode("");
      setSecLibelle("");
      await load();
      await showResult({
        variant: "success",
        title: "Section analytique créée",
        message: "Vous pouvez désormais lui affecter un budget annuel et imputer vos écritures.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Création impossible",
        message: err?.message || "Erreur lors de la création de la section.",
      });
    } finally {
      setSavingSection(false);
    }
  };

  const openBudgetModal = (row: AnalytiqueSectionRow) => {
    setBudgetTarget(row);
    setBudgetAxe(row.axe || "PROJET");
    setBudgetProduits(row.budgetProduits);
    setBudgetCharges(row.budgetCharges);
    setBudgetNotes(row.notes || "");
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetTarget) return;
    setSavingBudget(true);
    try {
      await authorizedFetch("/compta/analytique/budgets", {
        method: "POST",
        body: JSON.stringify({
          sectionAnalytiqueId: budgetTarget.sectionId,
          exerciceAnnee: annee,
          axe: budgetAxe,
          budgetProduits: Number(budgetProduits) || 0,
          budgetCharges: Number(budgetCharges) || 0,
          notes: budgetNotes.trim() || undefined,
        }),
      });
      setBudgetTarget(null);
      await load();
      await showResult({
        variant: "success",
        title: "Budget enregistré",
        message: `Le budget ${annee} de la section ${budgetTarget.code} a été mis à jour.`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Enregistrement impossible",
        message: err?.message || "Erreur lors de la sauvegarde du budget.",
      });
    } finally {
      setSavingBudget(false);
    }
  };

  const visibleSections = (data?.sections || []).filter(
    (s) => axeFilter === "ALL" || s.axe === axeFilter,
  );

  const handleExportCsv = () => {
    if (!data) return;
    const header = [
      "Code",
      "Libelle",
      "Axe",
      `Budget Produits ${annee}`,
      `Realise Produits ${annee}`,
      `Budget Charges ${annee}`,
      `Realise Charges ${annee}`,
      "Marge Prevue",
      "Marge Realisee",
      "Ecart Marge",
    ];
    const rows = visibleSections.map((s) => [
      s.code,
      s.libelle,
      AXE_LABELS[s.axe] || s.axe,
      String(s.budgetProduits),
      String(s.realiseProduits),
      String(s.budgetCharges),
      String(s.realiseCharges),
      String(s.margePrevue),
      String(s.margeRealisee),
      String(s.ecartMarge),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    void previewAndDownloadFile(
      "\uFEFF" + csv,
      `analytique-budgets-${annee}.csv`,
      {
        title: `Analytique & Suivi Budgétaire (${annee})`,
        summary: [{ label: "Sections analytiques", value: `${visibleSections.length}` }],
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Analytique & Budgets" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Comptabilité Analytique & Suivi Budgétaire ({annee})
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pilotez la rentabilité par projet, agence, chantier ou département et comparez vos budgets votés au réalisé comptable.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={!data}>
            <Download className="h-4 w-4" />
            Exporter CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowSectionModal(true)}>
            <Plus className="h-4 w-4" />
            Nouvelle Section
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
        <p>
          Créez vos sections analytiques (ex. <strong>PRJ-01</strong>, <strong>AG-COTONOU</strong>), définissez leurs{" "}
          <strong>budgets Produits &amp; Charges</strong>, puis imputez vos écritures comptables validées (Classes 6 et 7) sur chaque section pour suivre les écarts en temps réel.
        </p>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-36">
            <Select2 value={String(annee)} onValueChange={(v) => setAnnee(Number(v))}>
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={String(y)}>
                  Exercice {y}
                </option>
              ))}
            </Select2>
          </div>
          <div className="w-48">
            <Select2 value={axeFilter} onValueChange={setAxeFilter}>
              <option value="ALL">Tous les axes</option>
              <option value="PROJET">Projets</option>
              <option value="AGENCE">Agences / Sites</option>
              <option value="CHANTIER">Chantiers</option>
              <option value="DEPARTEMENT">Départements</option>
            </Select2>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Actualiser
        </Button>
      </div>

      {loading ? (
        <LoadingBlock label="Calcul des écarts budgétaires analytiques..." />
      ) : error ? (
        <ErrorState title="Erreur Analytique" message={error} onRetry={load} />
      ) : data ? (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-medium text-gray-500">Produits - Réalisé / Budget</p>
              <p className="mt-2 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatXof(data.totaux.realiseProduits)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Budget : {formatXof(data.totaux.budgetProduits)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-medium text-gray-500">Charges - Réalisé / Budget</p>
              <p className="mt-2 text-xl font-bold text-amber-600 dark:text-amber-400">
                {formatXof(data.totaux.realiseCharges)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Budget : {formatXof(data.totaux.budgetCharges)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-medium text-gray-500">Marge Analytique Réalisée</p>
              <p
                className={`mt-2 text-xl font-bold ${
                  data.totaux.margeRealisee >= 0
                    ? "text-gray-900 dark:text-white"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {formatXof(data.totaux.margeRealisee)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Marge prévue : {formatXof(data.totaux.margePrevue)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-medium text-gray-500">Sections Actives</p>
              <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                {data.sections.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">Projets, agences, chantiers &amp; services</p>
            </div>
          </div>

          {/* Table Prévu vs Réalisé */}
          <ComponentCard
            title="Comparatif Budget Voté vs Réalisé par Section"
            desc="Cliquez sur « Définir Budget » pour renseigner ou ajuster le prévisionnel annuel d'une section."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-100 bg-gray-50 text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                  <tr>
                    <th className="px-3 py-3">Section / Axe</th>
                    <th className="px-3 py-3 text-right">Budget Produits ({currencySymbol})</th>
                    <th className="px-3 py-3 text-right">Réalisé Produits ({currencySymbol})</th>
                    <th className="px-3 py-3 text-right">Budget Charges ({currencySymbol})</th>
                    <th className="px-3 py-3 text-right">Réalisé Charges ({currencySymbol})</th>
                    <th className="px-3 py-3 text-right">Marge Réalisée ({currencySymbol})</th>
                    <th className="px-3 py-3 text-center">Conso. Charges</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {visibleSections.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-gray-500">
                        Aucune section analytique configurée. Cliquez sur « Nouvelle Section » pour commencer.
                      </td>
                    </tr>
                  ) : (
                    visibleSections.map((s) => (
                      <tr key={s.sectionId} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/30">
                        <td className="px-3 py-3">
                          <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                            {s.code}
                          </span>{" "}
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {s.libelle}
                          </span>
                          <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                            {AXE_LABELS[s.axe] || s.axe}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          {formatAmount(s.budgetProduits)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatAmount(s.realiseProduits)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          {formatAmount(s.budgetCharges)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                          {formatAmount(s.realiseCharges)}
                        </td>
                        <td
                          className={`px-3 py-3 text-right font-mono font-bold ${
                            s.margeRealisee >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {formatAmount(s.margeRealisee)}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {s.tauxConsommationCharges !== null ? (
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                s.tauxConsommationCharges > 100
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                  : s.tauxConsommationCharges >= 80
                                    ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                              }`}
                            >
                              {s.tauxConsommationCharges}%
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openBudgetModal(s)}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                          >
                            <Target className="h-3.5 w-3.5" />
                            Budget
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </ComponentCard>
        </>
      ) : null}

      {/* Modal Nouvelle Section */}
      <Modal isOpen={showSectionModal} onClose={() => setShowSectionModal(false)}>
        <form onSubmit={handleCreateSection} className="p-6 space-y-4 text-xs">
          <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-brand-500" />
            Nouvelle Section Analytique
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block font-medium mb-1">Code Section <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                maxLength={20}
                value={secCode}
                onChange={(e) => setSecCode(e.target.value.toUpperCase())}
                placeholder="Ex : PRJ-01, AG-COT, CHANT-04"
                className={`${INPUT_CLASS} font-mono uppercase`}
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Libellé <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={secLibelle}
                onChange={(e) => setSecLibelle(e.target.value)}
                placeholder="Ex : Chantier Immeuble Ganhi"
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowSectionModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={savingSection}>
              {savingSection ? "Création..." : "Créer la section"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Budget Annuel */}
      {budgetTarget && (
        <Modal isOpen={!!budgetTarget} onClose={() => setBudgetTarget(null)}>
          <form onSubmit={handleSaveBudget} className="p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Pencil className="h-4 w-4 text-brand-500" />
              Budget {annee} - {budgetTarget.code} ({budgetTarget.libelle})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Axe Analytique</label>
                <Select2 value={budgetAxe} onValueChange={setBudgetAxe}>
                  <option value="PROJET">Projet</option>
                  <option value="AGENCE">Agence / Site</option>
                  <option value="CHANTIER">Chantier</option>
                  <option value="DEPARTEMENT">Département</option>
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Budget Produits (Cl. 7, {currencySymbol})</label>
                <input
                  type="number"
                  min={0}
                  value={budgetProduits}
                  onChange={(e) => setBudgetProduits(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Budget Charges (Cl. 6, {currencySymbol})</label>
                <input
                  type="number"
                  min={0}
                  value={budgetCharges}
                  onChange={(e) => setBudgetCharges(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Notes / Hypothèses budgétaires</label>
                <textarea
                  rows={2}
                  value={budgetNotes}
                  onChange={(e) => setBudgetNotes(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={() => setBudgetTarget(null)}>
                Annuler
              </Button>
              <Button size="sm" variant="primary" type="submit" disabled={savingBudget}>
                {savingBudget ? "Enregistrement..." : "Enregistrer le budget"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

