"use client";

import React, { useEffect, useState } from "react";
import { LoadingBlock, useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { useAuthUser } from "@/modules/auth/hooks/useAuthUser";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaEcriture } from "../types/comptabilite.types";
import { CheckStampIcon, CheckCircleIcon, XCircleIcon } from "./ComptaIcons";
import {
  formatEcritureLibelle,
  formatEcritureOrigine,
  formatPieceRef,
  getEcritureStatutBadge,
} from "../utils/ecritureFormat";

export const ValidationWorkflowView: React.FC = () => {
  const { confirm, showResult } = useActionFeedback();
  const user = useAuthUser();
  const [enAttente, setEnAttente] = useState<ComptaEcriture[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeEcriture, setActiveEcriture] = useState<ComptaEcriture | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Rejet
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [motifRejet, setMotifRejet] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    chargerFile();
  }, []);

  const chargerFile = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await comptabiliteApi.getEnAttenteValidation();
      setEnAttente(data);
      setActiveEcriture((prev) => {
        if (prev) {
          const updated = data.find((item) => item.id === prev.id);
          if (updated) return updated;
        }
        return data[0] ?? null;
      });
    } catch (err: any) {
      const msg =
        err?.message ||
        "Impossible de charger la file d'attente de validation. Réessayez dans quelques instants.";
      console.warn("Erreur chargement file d'attente de validation:", msg);
      setLoadError(msg);
      setEnAttente([]);
      setActiveEcriture(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    const eligibles = enAttente.filter((e) => e.saisiPar !== user?.id);
    if (selectedIds.length === eligibles.length && eligibles.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligibles.map((e) => e.id));
    }
  };

  const handleValiderUnique = async (ecriture: ComptaEcriture) => {
    if (ecriture.saisiPar === user?.id) {
      showResult({
        variant: "error",
        title: "Séparation des tâches (EF-028)",
        message: "Vous ne pouvez pas valider votre propre saisie comptable. Un autre profil habilité doit valider cette écriture.",
      });
      return;
    }

    const confirmed = await confirm({
      title: "Valider l'écriture comptable",
      message: `Confirmez-vous la validation de l'écriture "${ecriture.pieceRef || ecriture.libelle}" ? Elle sera scellée et inaltérable.`,
      confirmLabel: "Valider et sceller",
      cancelLabel: "Annuler",
      variant: "default",
    });
    if (!confirmed) return;

    setIsProcessing(true);
    setProcessingId(ecriture.id);
    useActionFeedbackStore
      .getState()
      .startLoading("Validation définitive et scellement de l'écriture en cours...");
    try {
      await comptabiliteApi.deciderEcriture(ecriture.id, { decision: "VALIDEE" });
      setSelectedIds((prev) => prev.filter((i) => i !== ecriture.id));
      await chargerFile();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Écriture validée",
        message: "L'écriture comptable a été validée et scellée avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur validation",
        message: err.message || "Erreur lors de la validation de l'écriture.",
      });
    } finally {
      setIsProcessing(false);
      setProcessingId(null);
    }
  };

  const handleValiderLot = async () => {
    if (selectedIds.length === 0) return;

    // Vérifier séparation stricte des tâches EF-028 pour le lot (quel que soit le rôle)
    const propreSaisie = enAttente.filter(
      (e) => selectedIds.includes(e.id) && e.saisiPar === user?.id,
    );
    if (propreSaisie.length > 0) {
      showResult({
        variant: "error",
        title: "Séparation des tâches (EF-028)",
        message: `Le lot sélectionné contient ${propreSaisie.length} écriture(s) dont vous êtes l'auteur. Veuillez les désélectionner.`,
      });
      return;
    }

    const confirmed = await confirm({
      title: "Validation groupée par lot",
      message: `Confirmez-vous la validation définitive de ces ${selectedIds.length} écriture(s) en attente ?`,
      confirmLabel: `Valider (${selectedIds.length})`,
      cancelLabel: "Annuler",
      variant: "default",
    });
    if (!confirmed) return;

    setIsProcessing(true);
    useActionFeedbackStore
      .getState()
      .startLoading(`Validation définitive de ${selectedIds.length} écriture(s) en cours...`);
    try {
      const res = await comptabiliteApi.validerLot({
        ecritureIds: selectedIds,
        decision: "VALIDEE",
      });
      setSelectedIds([]);
      await chargerFile();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Validation par lot terminée",
        message: `${res.results?.length || 0} écriture(s) ont été validées avec succès.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur validation par lot",
        message: err.message || "Erreur lors de la validation du lot d'écritures.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmerRejet = async () => {
    if (!rejectingId || !motifRejet.trim()) {
      showResult({
        variant: "error",
        title: "Motif obligatoire",
        message: "Le motif de rejet est obligatoire pour expliciter les corrections requises.",
      });
      return;
    }

    setIsProcessing(true);
    setProcessingId(rejectingId);
    useActionFeedbackStore
      .getState()
      .startLoading("Rejet de l'écriture et mise à jour de son statut...");
    try {
      await comptabiliteApi.deciderEcriture(rejectingId, {
        decision: "REJETEE",
        motifRejet: motifRejet.trim(),
      });
      setShowRejectModal(false);
      setRejectingId(null);
      setMotifRejet("");
      await chargerFile();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Écriture rejetée",
        message: "L'écriture a été renvoyée à son auteur avec le motif de rejet spécifié.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur rejet écriture",
        message: err.message || "Erreur lors du rejet de l'écriture.",
      });
    } finally {
      setIsProcessing(false);
      setProcessingId(null);
    }
  };

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XOF",
      maximumFractionDigits: 0,
    }).format(val || 0);

  const formatSaisiPar = (ecriture: ComptaEcriture) => {
    if (ecriture.saisiParNom && ecriture.saisiParNom.trim()) {
      return ecriture.saisiParNom;
    }
    const raw = String(ecriture.saisiPar || "").trim();
    if (!raw || raw.toUpperCase() === "SYSTEM" || raw.toUpperCase().startsWith("AUTO")) {
      return "Système (Automatique)";
    }
    if (user?.id && raw === user.id) {
      const full = `${(user as any).firstName || ""} ${(user as any).lastName || ""}`.trim();
      return full || user.email || "Vous";
    }
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) {
      return ecriture.origine && ecriture.origine !== "MANUELLE"
        ? "Système (Automatique)"
        : "Utilisateur interne";
    }
    return raw;
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Circuit de Validation des Écritures
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Contrôle d'imputations, principe de séparation des tâches et attribution du N° séquentiel définitif.
          </p>
        </div>
        {selectedIds.length > 0 && (
          <button
            onClick={handleValiderLot}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-emerald-500 disabled:opacity-50 transition justify-center"
          >
            <CheckStampIcon className="w-4 h-4" />
            {isProcessing ? "Validation en cours..." : `Valider la Sélection (${selectedIds.length})`}
          </button>
        )}
      </div>

      {/* Bannière d'erreur non bloquante */}
      {loadError && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Chargement de la file de validation impossible</p>
            <p className="text-xs opacity-90">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={chargerFile}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900/50 transition shrink-0"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Main Grid: Queue on Left (2 cols), Details Drawer on Right (1 col) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Table de file d'attente (2 cols) */}
        <div className="lg:col-span-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/75 p-3.5 dark:border-gray-800 dark:bg-gray-800/50">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={selectedIds.length === enAttente.length && enAttente.length > 0}
                onChange={handleSelectAll}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                {enAttente.length} écriture(s) en attente d'approbation
              </span>
            </div>
            <button
              onClick={chargerFile}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Actualiser
            </button>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {isLoading ? (
              <LoadingBlock bare size="md" label="Chargement en cours" />
            ) : enAttente.length === 0 ? (
              <div className="py-16 text-center">
                <CheckStampIcon className="mx-auto h-12 w-12 text-emerald-500 opacity-80" />
                <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">
                  File de validation vide
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Toutes les écritures manuelles et événements amont ont été examinés.
                </p>
              </div>
            ) : (
              enAttente.map((e) => {
                const totalDeb = e.lignes.reduce((s, l) => s + Number(l.montantDebit || 0), 0);
                const isSelected = selectedIds.includes(e.id);
                const isActive = activeEcriture?.id === e.id;
                const estAuteur = e.saisiPar === user?.id;

                return (
                  <div
                    key={e.id}
                    onClick={() => setActiveEcriture(e)}
                    className={`flex items-center justify-between p-4 cursor-pointer transition ${
                      isActive
                        ? "bg-blue-50/70 border-l-4 border-blue-600 dark:bg-blue-950/30"
                        : "hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={estAuteur}
                        onChange={(evt) => {
                          evt.stopPropagation();
                          if (!estAuteur) handleToggleSelect(e.id);
                        }}
                        className="rounded border-gray-300 text-blue-600 disabled:opacity-40"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {e.journal?.codeJournal || "OD"}
                          </span>
                          <span className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                            {formatEcritureLibelle(e.libelle)}
                          </span>
                          {estAuteur && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              Votre propre saisie
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-gray-500">
                          {new Date(e.dateEcriture).toLocaleDateString("fr-FR")} • Réf: {formatPieceRef(e.pieceRef)} • Origine: {formatEcritureOrigine(e.origine)}
                        </p>
                        {/* Aperçu des comptes */}
                        {e.lignes && e.lignes.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            <span className="text-[10px] text-gray-400">Comptes :</span>
                            {Array.from(
                              new Set(
                                e.lignes
                                  .map((l) => l.compte?.numero || l.compte?.numeroCompte || l.compteNumero)
                                  .filter(Boolean)
                              )
                            ).map((num) => (
                              <span
                                key={String(num)}
                                className="font-mono text-[10px] font-semibold rounded bg-gray-100 px-1.5 py-0.5 text-gray-700 border border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700"
                              >
                                {num}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {formatCurrency(totalDeb)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(evt) => {
                            evt.stopPropagation();
                            handleValiderUnique(e);
                          }}
                          disabled={estAuteur || isProcessing}
                          title={estAuteur ? "Séparation des tâches (EF-028) : validation par un autre profil habilité requise" : "Valider et sceller l'écriture"}
                          aria-label="Valider l'écriture"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300 transition shadow-xs whitespace-nowrap"
                        >
                          <CheckCircleIcon className="w-3.5 h-3.5" />
                          <span>Valider</span>
                        </button>
                        <button
                          type="button"
                          onClick={(evt) => {
                            evt.stopPropagation();
                            setRejectingId(e.id);
                            setShowRejectModal(true);
                          }}
                          title="Rejeter l'écriture (avec motif)"
                          aria-label="Rejeter l'écriture"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300 transition shadow-xs whitespace-nowrap"
                        >
                          <XCircleIcon className="w-3.5 h-3.5" />
                          <span>Rejeter</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Détail de l'écriture active (1 col) */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {activeEcriture ? (
            <div className="space-y-4">
              <div className="pb-3 border-b border-gray-200 dark:border-gray-800">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Détail de la Pièce
                </span>
                <h3 className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                  {formatEcritureLibelle(activeEcriture.libelle)}
                </h3>
                <p className="text-xs text-gray-500">
                  Journal {activeEcriture.journal?.libelle} ({activeEcriture.journal?.codeJournal})
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-400">Date :</span>
                  <p className="font-medium text-gray-800 dark:text-gray-200">
                    {new Date(activeEcriture.dateEcriture).toLocaleDateString("fr-FR")}
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Pièce Réf :</span>
                  <p className="font-medium text-gray-800 dark:text-gray-200 font-mono">
                    {formatPieceRef(activeEcriture.pieceRef)}
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Saisi par :</span>
                  <p className="font-medium text-gray-800 dark:text-gray-200">
                    {formatSaisiPar(activeEcriture)}
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Statut actuel :</span>
                  {(() => {
                    const badge = getEcritureStatutBadge(activeEcriture);
                    return (
                      <p className="mt-0.5">
                        <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                      </p>
                    );
                  })()}
                </div>
              </div>

              {/* Lignes débit / crédit */}
              <div>
                <div className="flex items-center justify-between pb-2">
                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">
                    Imputations Comptables SYSCOHADA :
                  </h4>
                  <span className="text-[11px] text-gray-400">
                    {activeEcriture.lignes.length} ligne{activeEcriture.lignes.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="space-y-2">
                  {activeEcriture.lignes.map((l, i) => {
                    const numCompte = l.compte?.numero || l.compte?.numeroCompte || l.compteNumero || "Compte";
                    const intituleCompte = l.compte?.intitule || l.compte?.libelle || l.compteIntitule || "";
                    const codeAux = l.compteAuxiliaire?.codeAuxiliaire || (l.compteAuxiliaire as any)?.code || "";
                    const intituleAux = l.compteAuxiliaire?.intitule || "";
                    const debit = Number(l.montantDebit || 0);
                    const credit = Number(l.montantCredit || 0);

                    return (
                      <div
                        key={i}
                        className="rounded-lg border border-gray-200 bg-gray-50/70 p-2.5 text-xs dark:border-gray-800 dark:bg-gray-800/40 space-y-1.5"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="inline-flex items-center px-2 py-0.5 rounded font-mono font-bold text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800 shrink-0">
                              {numCompte}
                            </span>
                            <span className="font-semibold text-gray-900 dark:text-white truncate" title={intituleCompte}>
                              {intituleCompte || "—"}
                            </span>
                          </div>
                          <div className="shrink-0 font-mono font-bold">
                            {debit > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800">
                                Débit: {formatCurrency(debit)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800">
                                Crédit: {formatCurrency(credit)}
                              </span>
                            )}
                          </div>
                        </div>

                        {codeAux && (
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-600 dark:text-gray-400 pl-1">
                            <span className="text-gray-400">Tiers / Aux :</span>
                            <span className="font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-1 rounded border border-amber-200 dark:border-amber-800">
                              {codeAux}
                            </span>
                            {intituleAux && <span className="truncate">{intituleAux}</span>}
                          </div>
                        )}

                        {l.libelleLigne && (
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 pl-1">
                            {formatEcritureLibelle(l.libelleLigne)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Récapitulatif Totaux & Équilibre */}
                {(() => {
                  const totDeb = activeEcriture.lignes.reduce((s, l) => s + Number(l.montantDebit || 0), 0);
                  const totCred = activeEcriture.lignes.reduce((s, l) => s + Number(l.montantCredit || 0), 0);
                  const diff = Math.abs(totDeb - totCred);
                  return (
                    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-2.5 dark:border-gray-800 dark:bg-gray-850 text-xs space-y-1.5">
                      <div className="flex justify-between items-center text-gray-600 dark:text-gray-300">
                        <span>Total Débit : <strong className="font-mono text-blue-600 dark:text-blue-400">{formatCurrency(totDeb)}</strong></span>
                        <span>Total Crédit : <strong className="font-mono text-purple-600 dark:text-purple-400">{formatCurrency(totCred)}</strong></span>
                      </div>
                      <div className="pt-1.5 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
                        <span className="text-[11px] text-gray-500">Contrôle d'équilibre :</span>
                        {diff < 0.01 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            ✓ Écriture équilibrée
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            ⚠ Déséquilibre : {formatCurrency(diff)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectingId(activeEcriture.id);
                    setShowRejectModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300 justify-center transition"
                >
                  <XCircleIcon className="w-3.5 h-3.5" />
                  Rejeter
                </button>
                <button
                  type="button"
                  onClick={() => handleValiderUnique(activeEcriture)}
                  disabled={activeEcriture.saisiPar === user?.id || isProcessing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white shadow-theme-xs hover:bg-emerald-500 disabled:opacity-50 justify-center transition"
                >
                  <CheckCircleIcon className="w-3.5 h-3.5" />
                  {processingId === activeEcriture.id ? "Validation en cours..." : "Valider Définitivement"}
                </button>
              </div>
            </div>
          ) : (
            <p className="py-12 text-center text-xs text-gray-400">
              Sélectionnez une écriture pour afficher ses lignes détaillées.
            </p>
          )}
        </div>
      </div>

      {/* Modal Rejet */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Rejeter l'écriture comptable
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Un motif précis de rejet est obligatoire pour assurer la traçabilité et la correction.
            </p>

            <div className="mt-4">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Motif du rejet
              </label>
              <textarea
                rows={3}
                required
                placeholder="Ex: Compte de TVA 443 manquant, pièce justificative illisible..."
                value={motifRejet}
                onChange={(e) => setMotifRejet(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectingId(null);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 font-medium transition shadow-theme-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!motifRejet.trim() || isProcessing}
                onClick={handleConfirmerRejet}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-medium text-white shadow-theme-xs hover:bg-rose-500 disabled:opacity-50 transition"
              >
                {isProcessing ? "Rejet en cours..." : "Confirmer le Rejet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
