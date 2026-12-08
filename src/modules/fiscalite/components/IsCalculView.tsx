"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { fiscaliteApi } from "../services/fiscaliteApi.service";
import type { TaxContribuable, TaxExerciceFiscal, DonneesComptablesIs } from "../types/fiscalite.types";
import { CalculatorIcon, SyncIcon } from "./FiscaliteIcons";
import { ChevronLeftIcon, PlusIcon, CheckCircleIcon, DocsIcon } from "@/icons";
import { useActionFeedback, useToast } from "@/shared/components/feedback";
import { useFiscalitePdf } from "../pdf";
import { FiscalitePdfPreviewModal } from "./FiscalitePdfPreviewModal";
import { FormErrorAlert, useFormError } from "./FormErrorAlert";
import { Select2 } from "@/components/ui/Select2";

export const IsCalculView: React.FC = () => {
  const { confirm, showResult } = useActionFeedback();
  const toast = useToast();
  const {
    isExporting,
    preview,
    closePreview,
    previewIs,
    downloadIs,
  } = useFiscalitePdf();

  const [contribuable, setContribuable] = useState<TaxContribuable | null>(null);
  const [exercices, setExercices] = useState<TaxExerciceFiscal[]>([]);
  const [selectedEx, setSelectedEx] = useState<TaxExerciceFiscal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [comptaSyncData, setComptaSyncData] = useState<DonneesComptablesIs | null>(null);
  const [isSyncingCompta, setIsSyncingCompta] = useState(false);
  const [showComptaDetails, setShowComptaDetails] = useState(false);

  // Gestion des erreurs de formulaire
  const { error: exerciceError, captureError: captureExerciceError, clearError: clearExerciceError } = useFormError();
  const { error: retraitementError, captureError: captureRetraitementError, clearError: clearRetraitementError } = useFormError();

  // Formulaire création exercice
  const [newDateDebut, setNewDateDebut] = useState("2026-01-01");
  const [newDateFin, setNewDateFin] = useState("2026-12-31");

  // Formulaire calcul & retraitements
  const [resComptable, setResComptable] = useState<number>(35000000);
  const [produitsEncaissables, setProduitsEncaissables] = useState<number>(280000000);
  const [showAddRetraitement, setShowAddRetraitement] = useState(false);
  const [retraitementSens, setRetraitementSens] = useState<"REINTEGRATION" | "DEDUCTION">("REINTEGRATION");
  const [retraitementLibelle, setRetraitementLibelle] = useState("Amendes et pénalités non déductibles (CGI Art. 47)");
  const [retraitementMontant, setRetraitementMontant] = useState<number>(1500000);
  const [retraitementBaseLegale, setRetraitementBaseLegale] = useState("CGI 2026 Art. 47 § 2");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const p = await fiscaliteApi.getMonProfil();
      setContribuable(p);
      if (p?.id) {
        const list = await fiscaliteApi.listExercicesIs(p.id);
        setExercices(list);
        if (list.length > 0) {
          const detailed = await fiscaliteApi.getExerciceIs(list[0].id);
          setSelectedEx(detailed);
          if (detailed.calculIs) {
            setResComptable(detailed.calculIs.resultatComptableNet || 0);
            setProduitsEncaissables(detailed.calculIs.produitsEncaissables || 0);
          }
        }
      }
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger les données fiscales. Réessayez dans quelques instants.";
      console.warn("Erreur chargement IS:", msg);
      toast.error("Chargement impossible", msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectExercice = async (id: string) => {
    try {
      const detailed = await fiscaliteApi.getExerciceIs(id);
      setSelectedEx(detailed);
      if (detailed.calculIs) {
        setResComptable(detailed.calculIs.resultatComptableNet || 0);
        setProduitsEncaissables(detailed.calculIs.produitsEncaissables || 0);
      }
      try {
        const cData = await fiscaliteApi.getDonneesComptablesPourIs(id);
        setComptaSyncData(cData);
      } catch {
        setComptaSyncData(null);
      }
    } catch (e: any) {
      const msg = e?.message || "Impossible de charger cet élément.";
      console.warn("Erreur chargement fiscalité:", msg);
      toast.error("Chargement impossible", msg);
    }
  };

  const handleSyncCompta = async () => {
    if (!selectedEx) return;
    setIsSyncingCompta(true);
    try {
      const res = await fiscaliteApi.synchroniserIsAvecCompta(selectedEx.id);
      setComptaSyncData(res.donneesComptables);
      setResComptable(res.donneesComptables.resultatComptableNet);
      setProduitsEncaissables(res.donneesComptables.produitsEncaissables);
      await handleSelectExercice(selectedEx.id);
      await loadData();
      toast.success(
        "Synchronisation avec la Comptabilité réussie ✓",
        `Résultat net extrait : ${formatCurrency(res.donneesComptables.resultatComptableNet)} • Produits : ${formatCurrency(res.donneesComptables.produitsEncaissables)} (${res.donneesComptables.nombreEcrituresComptabilisees} écritures analysées)`
      );
    } catch (err: any) {
      toast.error("Erreur de synchronisation", err.message || "Impossible d'extraire les données du Grand Livre comptable.");
    } finally {
      setIsSyncingCompta(false);
    }
  };

  const handleCreateExercice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribuable) return;
    clearExerciceError();
    setActionLoading(true);
    try {
      await fiscaliteApi.createExerciceIs({
        taxContribuableId: contribuable.id,
        dateDebut: newDateDebut,
        dateFin: newDateFin,
      });
      setIsCreating(false);
      toast.success("Exercice fiscal créé", "L'exercice fiscal a été initialisé avec succès.");
      await loadData();
    } catch (err: any) {
      captureExerciceError(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddRetraitement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEx) return;
    clearRetraitementError();
    setActionLoading(true);
    try {
      await fiscaliteApi.addRetraitement(selectedEx.id, {
        sens: retraitementSens,
        libelle: retraitementLibelle,
        montant: Number(retraitementMontant),
        baseLegale: retraitementBaseLegale,
      });
      setShowAddRetraitement(false);
      toast.success("Retraitement ajouté", "L'ajustement fiscal a été enregistré.");
      await handleSelectExercice(selectedEx.id);
    } catch (err: any) {
      captureRetraitementError(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRetraitement = async (id: string) => {
    const confirmed = await confirm({
      title: "Supprimer ce retraitement fiscal ?",
      message: "Cette opération supprimera définitivement cet ajustement fiscal et recalculera l'assiette imposable.",
      confirmLabel: "Supprimer le retraitement",
      cancelLabel: "Conserver",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await fiscaliteApi.deleteRetraitement(id);
      toast.success("Retraitement supprimé", "L'ajustement a été retiré de l'exercice fiscal.");
      if (selectedEx) await handleSelectExercice(selectedEx.id);
    } catch (err: any) {
      toast.error("Erreur suppression", err.message || "Impossible de supprimer le retraitement");
    }
  };

  const handleCalculerIs = async () => {
    if (!selectedEx) return;
    setActionLoading(true);
    try {
      await fiscaliteApi.calculerEtEnregistrerIs(selectedEx.id, {
        resultatComptableNet: Number(resComptable),
        produitsEncaissables: Number(produitsEncaissables),
      });
      toast.success("Calcul actualisé", "Le résultat fiscal et l'impôt sur les sociétés ont été calculés avec succès.");
      await handleSelectExercice(selectedEx.id);
      await loadData();
    } catch (err: any) {
      toast.error("Erreur calcul IS", err.message || "Impossible d'exécuter le calcul d'IS");
    } finally {
      setActionLoading(false);
    }
  };

  const handleValiderTransmissionM3 = async () => {
    if (!selectedEx) return;
    const confirmed = await confirm({
      title: "Valider le calcul et comptabiliser l'impôt ?",
      message:
        "Cette action fige le calcul d'IS pour l'exercice et génère l'écriture comptable d'impôt sur les sociétés (comptes 695 / 444) dans le Grand Livre.",
      confirmLabel: "Valider & Comptabiliser",
      cancelLabel: "Annuler",
      variant: "warning",
    });
    if (!confirmed) return;

    setActionLoading(true);
    try {
      const res = await fiscaliteApi.validerIsTransmissionM3(selectedEx.id);
      await showResult({
        variant: "success",
        title: "Validation & Comptabilisation de l'IS",
        message: res.message || "L'IS est validé définitivement. L'écriture d'impôt sur les sociétés (comptes 695 / 444) a été enregistrée en comptabilité.",
        closeLabel: "Parfait",
      });
      await handleSelectExercice(selectedEx.id);
      await loadData();
    } catch (err: any) {
      toast.error("Erreur de comptabilisation", err.message || "Erreur lors de la validation et comptabilisation de l'IS");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePayerAcompte = async (acompteId: string, montant: number) => {
    const confirmed = await confirm({
      title: "Enregistrer le règlement d'acompte ?",
      message: `Confirmez-vous le paiement effectif de cet acompte (${formatCurrency(montant)}) auprès de la DGI / Trésor Public ?`,
      confirmLabel: "Confirmer le paiement",
      cancelLabel: "Annuler",
      variant: "default",
    });
    if (!confirmed) return;

    setActionLoading(true);
    try {
      await fiscaliteApi.payerAcompteIs(acompteId, montant);
      await showResult({
        variant: "success",
        title: "Règlement d'acompte enregistré",
        message: "Le paiement de l'acompte provisionnel d'IS a été validé et enregistré auprès de la DGI.",
        closeLabel: "OK",
      });
      if (selectedEx) await handleSelectExercice(selectedEx.id);
      await loadData();
    } catch (err: any) {
      toast.error("Erreur acompte", err.message || "Erreur enregistrement acompte");
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (val?: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XOF",
      maximumFractionDigits: 0,
    }).format(val || 0);

  const calc = selectedEx?.calculIs;
  const retraitements = selectedEx?.retraitements || [];
  const acomptes = selectedEx?.acomptes || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-gray-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 font-bold">
              <CalculatorIcon className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Impôt sur les Sociétés (IS) &amp; Acomptes
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            CGI Bénin 2026 Art. 46-51 • Taux : 30% (activités générales) ou 25% (industries) • Minimum de perception : MAX(0,5% CA, 500 000 FCFA).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreating(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs transition justify-center"
          >
            <PlusIcon className="h-4 w-4 shrink-0" />
            <span>Nouvel Exercice Fiscal</span>
          </button>
        </div>
      </div>

      {/* Bannière Règle Fiscale Bénin */}
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-900/40 dark:bg-amber-950/20 text-sm text-amber-900 dark:text-amber-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-bold">Règle légale :</span>
          <span>
            L&apos;IS dû est obligatoirement le maximum entre le taux proportionnel au résultat fiscal et le minimum de perception. La validation génère automatiquement l&apos;écriture d&apos;impôt (comptes 695 / 444) en comptabilité.
          </span>
        </div>
        <span className="hidden sm:inline font-mono text-xs font-semibold px-2.5 py-1 bg-amber-200/60 dark:bg-amber-900/60 rounded">
          3 acomptes : 10 mai • 10 juil. • 10 oct.
        </span>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne Gauche : Liste des Exercices */}
          <div className="lg:col-span-1 space-y-3">
            <h2 className="text-base font-bold text-gray-900 dark:text-white pb-1">
              Exercices Fiscaux ({exercices.length})
            </h2>

            {exercices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500">
                Aucun exercice fiscal ouvert. Cliquez sur &quot;Nouvel Exercice Fiscal&quot; pour démarrer.
              </div>
            ) : (
              exercices.map((ex) => {
                const isSelected = selectedEx?.id === ex.id;
                const annee = new Date(ex.dateDebut).getFullYear();
                return (
                  <div
                    key={ex.id}
                    onClick={() => handleSelectExercice(ex.id)}
                    className={`cursor-pointer rounded-xl border p-4 transition ${isSelected
                        ? "border-amber-500 bg-amber-50/40 shadow-sm dark:border-amber-500 dark:bg-amber-950/20"
                        : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-800/80"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900 dark:text-white text-base">
                        Exercice {annee}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${ex.statut === "CLOTURE"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300"
                            : ex.statut === "OUVERT"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                          }`}
                      >
                        {ex.statut}
                      </span>
                    </div>

                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Du {new Date(ex.dateDebut).toLocaleDateString("fr-FR")} au{" "}
                      {new Date(ex.dateFin).toLocaleDateString("fr-FR")}
                    </div>

                    {ex.calculIs && (
                      <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between text-xs">
                        <span className="text-gray-600 dark:text-gray-300">IS Dû Net :</span>
                        <span className="font-bold text-amber-700 dark:text-amber-400 text-sm">
                          {formatCurrency(ex.calculIs.isDu)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Colonne Droite : Moteur de Calcul IS & Retraitements */}
          <div className="lg:col-span-2 space-y-6">
            {selectedEx ? (
              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-800/80 space-y-6">
                {/* En-tête de l'exercice sélectionné */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 dark:border-gray-700 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      Calcul &amp; Retraitements Fiscaux — Exercice {new Date(selectedEx.dateDebut).getFullYear()}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500 dark:text-gray-400">Statut du calcul :</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          calc?.statut === "VALIDE" || calc?.statut === "TRANSMIS_M3"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                            : calc?.statut === "BROUILLON"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {calc?.statut || "NON_CALCULE"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleSyncCompta}
                      disabled={isSyncingCompta || actionLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition shadow-theme-xs justify-center"
                      title="Importer les données réelles de la comptabilité générale (Grand Livre)"
                    >
                      <SyncIcon className={`h-3.5 w-3.5 shrink-0 ${isSyncingCompta ? "animate-spin" : ""}`} />
                      <span>{isSyncingCompta ? "Importation..." : "Importer de la comptabilité"}</span>
                    </button>
                    <button
                      onClick={handleCalculerIs}
                      disabled={actionLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs justify-center"
                    >
                      <SyncIcon className={`h-3.5 w-3.5 shrink-0 ${actionLoading ? "animate-spin" : ""}`} />
                      <span>{calc ? "Recalculer l'IS" : "Calculer l'IS"}</span>
                    </button>

                    {calc && calc.statut !== "VALIDE" && calc.statut !== "TRANSMIS_M3" ? (
                      <button
                        onClick={handleValiderTransmissionM3}
                        disabled={actionLoading}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition shadow-theme-xs justify-center"
                      >
                        <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Valider &amp; Comptabiliser (695 / 444)</span>
                      </button>
                    ) : calc ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                        <span>Validé &amp; Comptabilisé</span>
                      </span>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => selectedEx && previewIs(selectedEx, contribuable)}
                      disabled={isExporting || !selectedEx}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs justify-center"
                      title="Aperçu avant impression du bordereau officiel d'IS"
                    >
                      <DocsIcon className="h-3.5 w-3.5 text-amber-600" />
                      <span>Aperçu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => selectedEx && downloadIs(selectedEx, contribuable)}
                      disabled={isExporting || !selectedEx}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs justify-center"
                      title="Télécharger le bordereau de calcul IS officiel en PDF"
                    >
                      <span>{isExporting ? "Export..." : "Bordereau IS (PDF)"}</span>
                    </button>
                  </div>
                </div>

                {/* Panneau de Liaison Comptabilité M3 (EF-044 / EF-019) */}
                <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/50 via-white to-indigo-50/30 p-4 dark:border-indigo-900/50 dark:from-indigo-950/20 dark:via-gray-800 dark:to-indigo-950/10 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-indigo-100 dark:border-indigo-900/40 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200">
                        Données de la Comptabilité Générale (Grand Livre SYSCOHADA)
                      </span>
                      {comptaSyncData && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300 font-semibold">
                          Exercice comptable : {comptaSyncData.statutExerciceComptable}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {comptaSyncData && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {comptaSyncData.nombreEcrituresComptabilisees} écriture(s) • {comptaSyncData.nombreLignesAnalyses} ligne(s)
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={handleSyncCompta}
                        disabled={isSyncingCompta}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                      >
                        <SyncIcon className={`h-3 w-3 ${isSyncingCompta ? "animate-spin" : ""}`} />
                        <span>{isSyncingCompta ? "Lecture..." : "Actualiser soldes"}</span>
                      </button>
                    </div>
                  </div>

                  {comptaSyncData ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-white/80 dark:bg-gray-800/80 p-2.5 rounded-lg border border-indigo-100 dark:border-indigo-900/30">
                          <span className="text-gray-500 dark:text-gray-400 block">Total Produits (Cl. 7)</span>
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                            {formatCurrency(comptaSyncData.totalProduitsClasse7)}
                          </span>
                        </div>
                        <div className="bg-white/80 dark:bg-gray-800/80 p-2.5 rounded-lg border border-indigo-100 dark:border-indigo-900/30">
                          <span className="text-gray-500 dark:text-gray-400 block">Total Charges (Cl. 6)</span>
                          <span className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5 block">
                            {formatCurrency(comptaSyncData.totalChargesClasse6)}
                          </span>
                        </div>
                        <div className="bg-white/80 dark:bg-gray-800/80 p-2.5 rounded-lg border border-indigo-100 dark:border-indigo-900/30">
                          <span className="text-gray-500 dark:text-gray-400 block">Résultat Net (7 - 6)</span>
                          <span className={`text-sm font-bold mt-0.5 block ${comptaSyncData.resultatComptableNet >= 0 ? "text-indigo-900 dark:text-indigo-200" : "text-rose-600"}`}>
                            {formatCurrency(comptaSyncData.resultatComptableNet)}
                          </span>
                        </div>
                        <div className="bg-white/80 dark:bg-gray-800/80 p-2.5 rounded-lg border border-indigo-100 dark:border-indigo-900/30">
                          <span className="text-gray-500 dark:text-gray-400 block">CA Encaissable (70x)</span>
                          <span className="text-sm font-bold text-gray-900 dark:text-white mt-0.5 block">
                            {formatCurrency(comptaSyncData.chiffreAffairesClasse70)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <button
                          type="button"
                          onClick={() => setShowComptaDetails(!showComptaDetails)}
                          className="text-xs text-indigo-700 dark:text-indigo-300 font-semibold hover:underline"
                        >
                          {showComptaDetails ? "Masquer le détail des comptes Classes 6 & 7 ▲" : "Afficher le détail des comptes Classes 6 & 7 ▼"}
                        </button>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          Dernière synchronisation comptable : {new Date(comptaSyncData.derniereLecture).toLocaleTimeString("fr-FR")}
                        </span>
                      </div>

                      {showComptaDetails && (
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs max-h-48 overflow-y-auto border-t border-indigo-100 dark:border-indigo-900/30 pt-2">
                          <div className="space-y-1">
                            <span className="font-bold text-rose-700 dark:text-rose-300 block">Charges Classe 6</span>
                            {comptaSyncData.detailsClasses.classe6Charges.length === 0 ? (
                              <p className="text-gray-400 italic">Aucune charge mouvementée.</p>
                            ) : (
                              comptaSyncData.detailsClasses.classe6Charges.map((c) => (
                                <div key={c.numero} className="flex justify-between py-0.5 border-b border-gray-100 dark:border-gray-800 text-[11px]">
                                  <span className="truncate pr-2">{c.numero} • {c.libelle}</span>
                                  <span className="font-semibold text-rose-600">{formatCurrency(c.solde)}</span>
                                </div>
                              ))
                            )}
                          </div>
                          <div className="space-y-1">
                            <span className="font-bold text-emerald-700 dark:text-emerald-300 block">Produits Classe 7</span>
                            {comptaSyncData.detailsClasses.classe7Produits.length === 0 ? (
                              <p className="text-gray-400 italic">Aucun produit mouvementé.</p>
                            ) : (
                              comptaSyncData.detailsClasses.classe7Produits.map((p) => (
                                <div key={p.numero} className="flex justify-between py-0.5 border-b border-gray-100 dark:border-gray-800 text-[11px]">
                                  <span className="truncate pr-2">{p.numero} • {p.libelle}</span>
                                  <span className="font-semibold text-emerald-600">{formatCurrency(p.solde)}</span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-indigo-800 dark:text-indigo-300">
                      <span>Cliquez sur &quot;Importer de la comptabilité&quot; pour charger automatiquement les soldes réels des comptes de charges et de produits.</span>
                      <button
                        type="button"
                        onClick={handleSyncCompta}
                        disabled={isSyncingCompta}
                        className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 shadow-theme-xs transition"
                      >
                        {isSyncingCompta ? "Importation..." : "Importer maintenant"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Paramètres d'assiette */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-700/30 p-4 rounded-xl">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Résultat comptable net avant impôt
                    </label>
                    <input
                      type="number"
                      value={resComptable}
                      onChange={(e) => setResComptable(Number(e.target.value))}
                      className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Produits encaissables (Assiette du minimum de perception)
                    </label>
                    <input
                      type="number"
                      value={produitsEncaissables}
                      onChange={(e) => setProduitsEncaissables(Number(e.target.value))}
                      className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-semibold"
                    />
                  </div>
                </div>

                {/* Synthèse du calcul */}
                {calc && (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700/40">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Résultat Fiscal</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                        {formatCurrency(calc.resultatFiscal)}
                      </p>
                      <span className="text-[10px] text-gray-500">
                        {calc.tauxIsApplique ?? calc.tauxApplicable ?? 30}% appliqué
                      </span>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700/40">
                      <p className="text-xs text-gray-500 dark:text-gray-400">IS au Taux</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                        {formatCurrency(calc.isCalculeTaux)}
                      </p>
                      <span className="text-[10px] text-gray-500">Base résultat fiscal</span>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700/40">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Minimum Perception</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                        {formatCurrency(calc.minimumPerceptionMontant)}
                      </p>
                      <span className="text-[10px] text-gray-500">
                        0,5% CA ou 500k min
                      </span>
                    </div>

                    <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3">
                      <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                        {calc.appliqueMinimumPerception ? "IS Dû (Minimum)" : "IS Dû Net"}
                      </p>
                      <p className="text-xl font-bold text-amber-900 dark:text-amber-200 mt-1">
                        {formatCurrency(calc.isDu)}
                      </p>
                      <span className="text-[10px] text-amber-700 dark:text-amber-400">
                        MAX(Taux, Minimum)
                      </span>
                    </div>
                  </div>
                )}

                {/* Section Retraitements Extracomptables (EF-017) */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      Retraitements Fiscaux Extracomptables (Réintégrations &amp; Déductions)
                    </h3>
                    <button
                      onClick={() => setShowAddRetraitement(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 transition shadow-theme-xs"
                    >
                      + Ajouter Retraitement
                    </button>
                  </div>

                  {retraitements.length === 0 ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400 italic py-3 text-center border border-dashed rounded-lg">
                      Aucun retraitement fiscal. Le résultat fiscal correspond au résultat comptable.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                        <thead className="bg-gray-50 dark:bg-gray-800">
                          <tr>
                            <th className="px-3 py-2 text-left font-semibold text-gray-600 dark:text-gray-300">Sens</th>
                            <th className="px-3 py-2 text-left font-semibold text-gray-600 dark:text-gray-300">Libellé</th>
                            <th className="px-3 py-2 text-left font-semibold text-gray-600 dark:text-gray-300">Base Légale</th>
                            <th className="px-3 py-2 text-right font-semibold text-gray-600 dark:text-gray-300">Montant</th>
                            <th className="px-3 py-2 text-right font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60 bg-white dark:bg-gray-800/60">
                          {retraitements.map((r) => (
                            <tr key={r.id}>
                              <td className="px-3 py-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${r.sens === "REINTEGRATION"
                                      ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                                    }`}
                                >
                                  {r.sens === "REINTEGRATION" ? "+ Réintégration" : "- Déduction"}
                                </span>
                              </td>
                              <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">
                                {r.libelle}
                              </td>
                              <td className="px-3 py-2 text-gray-500 dark:text-gray-400">
                                {r.baseLegale || "CGI 2026"}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-gray-900 dark:text-white">
                                {formatCurrency(r.montant)}
                              </td>
                              <td className="px-3 py-2 text-right whitespace-nowrap">
                                <button
                                  onClick={() => handleDeleteRetraitement(r.id)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                                >
                                  Supprimer
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Section Acomptes Provisionnels Trimestriels (EF-018) */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Échéancier des 3 Acomptes Provisionnels d&apos;IS (CGI Art. 51)
                  </h3>

                  {acomptes.length === 0 ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400 italic py-3 text-center border border-dashed rounded-lg">
                      Les acomptes sont générés automatiquement lors du calcul de l&apos;IS.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {acomptes.map((ac: any) => {
                        const isPaye = ac.statut === "PAYE";
                        return (
                          <div
                            key={ac.id}
                            className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 bg-gray-50/50 dark:bg-gray-800/50 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm text-gray-900 dark:text-white">
                                {ac.numeroAcompte === 1 && "1er Acompte (10 Mai)"}
                                {ac.numeroAcompte === 2 && "2e Acompte (10 Juillet)"}
                                {ac.numeroAcompte === 3 && "3e Acompte (10 Octobre)"}
                              </span>
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${isPaye
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                  }`}
                              >
                                {ac.statut}
                              </span>
                            </div>

                            <p className="text-lg font-bold text-gray-900 dark:text-white">
                              {formatCurrency(ac.montantDu)}
                            </p>

                            <p className="text-xs text-gray-500">
                              Limite : {new Date(ac.dateEcheance).toLocaleDateString("fr-FR")}
                            </p>

                            {!isPaye && (
                              <button
                                onClick={() => handlePayerAcompte(ac.id, ac.montantDu)}
                                disabled={actionLoading}
                                className="inline-flex items-center justify-center gap-2 w-full mt-2 rounded-lg bg-emerald-600 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 transition"
                              >
                                Enregistrer Règlement
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-800/80">
                Sélectionnez un exercice fiscal pour accéder au calcul d&apos;IS et aux acomptes.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Nouvel Exercice */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Créer un nouvel exercice fiscal
            </h3>
            <form onSubmit={handleCreateExercice} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Date de début (Généralement 1er Janvier)
                </label>
                <input
                  type="date"
                  value={newDateDebut}
                  onChange={(e) => setNewDateDebut(e.target.value)}
                  required
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Date de clôture (Généralement 31 Décembre)
                </label>
                <input
                  type="date"
                  value={newDateFin}
                  onChange={(e) => setNewDateFin(e.target.value)}
                  required
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              {/* Alerte d'erreur instructive */}
              <FormErrorAlert error={exerciceError} onClose={clearExerciceError} />

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => { setIsCreating(false); clearExerciceError(); }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-60 transition"
                >
                  {actionLoading ? "Création..." : "Ouvrir l’Exercice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ajout Retraitement */}
      {showAddRetraitement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Ajouter un retraitement fiscal
            </h3>
            <form onSubmit={handleAddRetraitement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Sens du retraitement
                </label>
                <Select2
                  value={retraitementSens}
                  onChange={(e) => setRetraitementSens(e.target.value as any)}
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="REINTEGRATION">+ Réintégration fiscale (Augmente le résultat)</option>
                  <option value="DEDUCTION">- Déduction extracomptable (Diminue le résultat)</option>
                </Select2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Libellé du motif
                </label>
                <input
                  type="text"
                  value={retraitementLibelle}
                  onChange={(e) => setRetraitementLibelle(e.target.value)}
                  required
                  placeholder="Ex: Amendes et pénalités non déductibles"
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Base légale (CGI Bénin)
                </label>
                <input
                  type="text"
                  value={retraitementBaseLegale}
                  onChange={(e) => setRetraitementBaseLegale(e.target.value)}
                  placeholder="Ex: CGI 2026 Art. 47 § 2"
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Montant (FCFA)
                </label>
                <input
                  type="number"
                  value={retraitementMontant}
                  onChange={(e) => setRetraitementMontant(Number(e.target.value))}
                  min={1}
                  required
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              {/* Alerte d'erreur instructive */}
              <FormErrorAlert error={retraitementError} onClose={clearRetraitementError} />

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => { setShowAddRetraitement(false); clearRetraitementError(); }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-60 transition"
                >
                  {actionLoading ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de prévisualisation et impression PDF intégré */}
      <FiscalitePdfPreviewModal preview={preview} onClose={closePreview} />
    </div>
  );
};
