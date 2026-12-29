"use client";

import React, { useEffect, useState } from "react";
import { useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaExercice, ComptaPeriode } from "../types/comptabilite.types";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  resolveDefaultExercice,
  setStoredActiveExerciceId,
} from "../utils/activeExercice";
import {
  LockClosedIcon,
  PlusIcon,
  EyeIcon,
  CursorArrowRaysIcon,
  ArchiveBoxIcon,
  PowerIcon,
} from "./ComptaIcons";

const MOIS_NOMS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
];

function formatDateSecurisee(dateVal: any, fallback = "-"): string {
  if (!dateVal) return fallback;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString("fr-FR");
}

function formatPeriodeDates(p: ComptaPeriode): string {
  if (p.dateDebut && p.dateFin) {
    const dDebut = new Date(p.dateDebut);
    const dFin = new Date(p.dateFin);
    if (!isNaN(dDebut.getTime()) && !isNaN(dFin.getTime())) {
      return `Du ${dDebut.toLocaleDateString("fr-FR")} au ${dFin.toLocaleDateString("fr-FR")}`;
    }
  }

  if (p.anneeMois) {
    const [yStr, mStr] = p.anneeMois.split("-");
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    if (!isNaN(y) && !isNaN(m)) {
      const dDebut = new Date(y, m - 1, 1);
      const dFin = new Date(y, m, 0);
      return `Du ${dDebut.toLocaleDateString("fr-FR")} au ${dFin.toLocaleDateString("fr-FR")}`;
    }
  }

  return "Période d'activité";
}

function getPeriodeLibelle(p: ComptaPeriode): string {
  if (p.libelle && !p.libelle.startsWith("Période ")) {
    return p.libelle;
  }
  if (p.anneeMois) {
    const [yStr, mStr] = p.anneeMois.split("-");
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    if (!isNaN(m) && m >= 1 && m <= 12) {
      return `${MOIS_NOMS[m - 1]} ${y}`;
    }
  }
  return p.libelle || "Période";
}

function getPeriodeNumero(p: ComptaPeriode): number {
  if (p.numeroPeriode) return p.numeroPeriode;
  if (p.anneeMois) {
    const [, mStr] = p.anneeMois.split("-");
    const m = parseInt(mStr, 10);
    if (!isNaN(m)) return m;
  }
  return 1;
}

export const ExercicesClotureView: React.FC = () => {
  const { confirm, showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId);
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [selectedExercice, setSelectedExercice] = useState<ComptaExercice | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingPeriodeId, setProcessingPeriodeId] = useState<string | null>(null);

  // Modal Nouvel Exercice
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAnnee, setNewAnnee] = useState(new Date().getFullYear());
  const [newDateDebut, setNewDateDebut] = useState(`${new Date().getFullYear()}-01-01`);
  const [newDateFin, setNewDateFin] = useState(`${new Date().getFullYear()}-12-31`);
  const [isCreating, setIsCreating] = useState(false);

  // Modal Détail Exercice
  const [detailExercice, setDetailExercice] = useState<ComptaExercice | null>(null);

  // Modal Réouverture
  const [showReouvrirModal, setShowReouvrirModal] = useState(false);
  const [periodeToReopen, setPeriodeToReopen] = useState<ComptaPeriode | null>(null);
  const [motifReouverture, setMotifReouverture] = useState("");

  useEffect(() => {
    chargerExercices();
  }, []);

  const chargerExercices = async (preferredId?: string) => {
    try {
      const data = await comptabiliteApi.getExercices();
      setExercices(data);
      setSelectedExercice((prev) => {
        const targetId = preferredId ?? prev?.id;
        if (targetId) {
          const updated = data.find((e) => e.id === targetId);
          if (updated) return updated;
        }
        return resolveDefaultExercice(data, tenantId);
      });
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger les exercices comptables.";
      console.warn("Erreur chargement exercices comptables:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    }
  };

  const handleCreateExercice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    useActionFeedbackStore
      .getState()
      .startLoading(`Ouverture de l'exercice comptable ${newAnnee} en cours...`);
    try {
      const created = await comptabiliteApi.createExercice({
        annee: Number(newAnnee),
        dateDebut: newDateDebut,
        dateFin: newDateFin,
      });
      setShowCreateModal(false);
      await chargerExercices(created?.id);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Exercice créé",
        message: `L'exercice comptable ${newAnnee} a été créé avec ses 12 périodes mensuelles.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur création exercice",
        message: err.message || "Erreur lors de la création de l'exercice.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCloturerPeriode = async (p: ComptaPeriode) => {
    const confirmed = await confirm({
      title: "Clôturer la période",
      message: `Confirmez-vous la clôture de la période ${p.libelle} ? Cette action verrouillera toute nouvelle saisie d'écriture sur ce mois.`,
      confirmLabel: "Clôturer la période",
      cancelLabel: "Annuler",
      variant: "warning",
    });
    if (!confirmed) return;

    setIsProcessing(true);
    setProcessingPeriodeId(p.id);
    useActionFeedbackStore
      .getState()
      .startLoading(`Clôture de la période ${p.libelle} en cours...`);
    try {
      await comptabiliteApi.cloturerPeriode(p.id);
      await chargerExercices(selectedExercice?.id);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Période clôturée",
        message: `La période ${p.libelle} a été clôturée avec succès.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur clôture période",
        message: err.message || "Erreur lors de la clôture de la période.",
      });
    } finally {
      setIsProcessing(false);
      setProcessingPeriodeId(null);
    }
  };

  const handleCloturerExercice = async (exerciceCible?: ComptaExercice) => {
    const cible = exerciceCible ?? selectedExercice;
    if (!cible) return;
    const confirmed = await confirm({
      title: "Clôture définitive de l'exercice",
      message: `Êtes-vous sûr de vouloir clôturer définitivement l'exercice ${cible.annee} ? Cette action générera les écritures de détermination du résultat et les à-nouveaux de réouverture.`,
      confirmLabel: "Clôturer définitivement",
      cancelLabel: "Annuler",
      variant: "danger",
    });
    if (!confirmed) return;

    setIsProcessing(true);
    useActionFeedbackStore
      .getState()
      .startLoading(`Clôture définitive de l'exercice ${cible.annee} en cours...`);
    try {
      await comptabiliteApi.cloturerExercice(cible.id);
      await chargerExercices(cible.id);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Exercice clôturé",
        message: `L'exercice ${cible.annee} a été clôturé avec succès. Les écritures de bilan d'ouverture sont prêtes.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur clôture exercice",
        message: err.message || "Erreur lors de la clôture de l'exercice.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmerReouverture = async () => {
    if (!selectedExercice || !periodeToReopen || !motifReouverture.trim()) {
      showResult({
        variant: "error",
        title: "Motif obligatoire de réouverture",
        message: "Le motif de réouverture est obligatoire pour la traçabilité d'audit.",
      });
      return;
    }

    setIsProcessing(true);
    useActionFeedbackStore
      .getState()
      .startLoading("Réouverture de la période pour régularisation en cours...");
    try {
      await comptabiliteApi.rouvrirExercice(
        selectedExercice.id,
        periodeToReopen.id,
        motifReouverture.trim(),
      );
      setShowReouvrirModal(false);
      setMotifReouverture("");
      setPeriodeToReopen(null);
      await chargerExercices(selectedExercice.id);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Période rouverte",
        message: "Période rouverte pour régularisation avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur réouverture",
        message: err.message || "Erreur lors de la réouverture.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const findPreviousExercice = (target: ComptaExercice | null) => {
    if (!target) return null;
    const targetYear = Number(
      target.annee || (target.dateDebut ? new Date(target.dateDebut).getFullYear() : 0),
    );
    const targetStartMs = target.dateDebut ? new Date(target.dateDebut).getTime() : NaN;

    const candidates = exercices
      .filter((e) => {
        if (e.id === target.id) return false;
        const exYear = Number(
          e.annee || (e.dateDebut ? new Date(e.dateDebut).getFullYear() : 0),
        );
        const exEndMs = e.dateFin ? new Date(e.dateFin).getTime() : NaN;
        const isEarlierByYear = targetYear > 0 && exYear > 0 && exYear < targetYear;
        const isEarlierByDate =
          Number.isFinite(exEndMs) &&
          Number.isFinite(targetStartMs) &&
          exEndMs <= targetStartMs;
        return isEarlierByYear || isEarlierByDate;
      })
      .sort((a, b) => {
        const ya = Number(a.annee || 0);
        const yb = Number(b.annee || 0);
        if (yb !== ya) return yb - ya;
        return new Date(b.dateFin || 0).getTime() - new Date(a.dateFin || 0).getTime();
      });

    return candidates[0] || null;
  };

  const handleGenererANouveaux = async (exerciceCible?: ComptaExercice) => {
    const cible = exerciceCible ?? selectedExercice;
    if (!cible) return;
    const prevEx = findPreviousExercice(cible);
    if (!prevEx) {
      showResult({
        variant: "error",
        title: `Aucun exercice antérieur à ${cible.annee}`,
        message: `Aucun exercice comptable antérieur à ${cible.annee} n'existe dans votre dossier. S'il s'agit de votre premier exercice, saisissez votre balance d'ouverture dans le journal AN ou via le menu Migration.`,
      });
      return;
    }

    const isProvisoire = prevEx.statut === "OUVERT";
    if (isProvisoire) {
      const ok = await confirm({
        title: `Générer des À-Nouveaux provisoires (${prevEx.annee} -> ${cible.annee}) ?`,
        message: `L'exercice ${prevEx.annee} est encore OUVERT. Les soldes validés actuels de ${prevEx.annee} seront repris en À-Nouveaux PROVISOIRES sur ${cible.annee}. Vous pourrez relancer cette action pour les actualiser après la clôture définitive de ${prevEx.annee}.`,
        confirmLabel: "Générer les À-Nouveaux provisoires",
      });
      if (!ok) return;
    }

    setIsProcessing(true);
    useActionFeedbackStore
      .getState()
      .startLoading(
        `Génération des À-Nouveaux${isProvisoire ? " provisoires" : ""} (${prevEx.annee} -> ${cible.annee})...`,
      );
    try {
      const res = await comptabiliteApi.genererANouveaux(cible.id, prevEx.id);
      await chargerExercices(cible.id);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: `À-Nouveaux${isProvisoire ? " provisoires" : ""} ${prevEx.annee} -> ${cible.annee} (REPORT)`,
        message: res.message || "Écriture de reprise des soldes générée.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur génération À-Nouveaux",
        message: err.message || "Impossible de générer les à-nouveaux.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleArchiverExercice = async (exerciceCible?: ComptaExercice) => {
    const cible = exerciceCible ?? selectedExercice;
    if (!cible) return;
    const confirmed = await confirm({
      title: "Archivage & Scellement Légal du FEC",
      message: `ATTENTION ACTION IRRÉVERSIBLE : L'archivage de l'exercice ${cible.annee} scellera définitivement le FEC avec empreinte SHA-256 et interdira toute modification future. Continuer ?`,
      confirmLabel: "Archiver et sceller définitivement",
      cancelLabel: "Annuler",
      variant: "danger",
    });
    if (!confirmed) return;

    setIsProcessing(true);
    useActionFeedbackStore
      .getState()
      .startLoading(`Archivage et scellement légal de l'exercice ${cible.annee} en cours...`);
    try {
      await comptabiliteApi.archiverExercice(cible.id);
      await chargerExercices(cible.id);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Exercice archivé",
        message: `L'exercice ${cible.annee} a été archivé et scellé avec succès.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur archivage",
        message: err.message || "Erreur lors de l'archivage de l'exercice.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Clôtures Périodiques & Exercices
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestion du cycle de vie comptable : clôtures mensuelles, clôture annuelle, à-nouveaux et archivage légal irréversible.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setNewAnnee(new Date().getFullYear());
              setNewDateDebut(`${new Date().getFullYear()}-01-01`);
              setNewDateFin(`${new Date().getFullYear()}-12-31`);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition justify-center"
          >
            <PlusIcon className="w-4 h-4" />
            Nouvel Exercice
          </button>
          {selectedExercice?.statut === "OUVERT" && (() => {
            const prevForSelected = findPreviousExercice(selectedExercice);
            return (
            <>
              <button
                type="button"
                onClick={() => handleGenererANouveaux(selectedExercice)}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/40 dark:text-emerald-300 justify-center transition"
              >
                {isProcessing
                  ? "Génération..."
                  : prevForSelected
                    ? prevForSelected.statut === "OUVERT"
                      ? `À-Nouveaux provisoires (${prevForSelected.annee} -> ${selectedExercice.annee})`
                      : `Reprendre À-Nouveaux (${prevForSelected.annee} -> ${selectedExercice.annee})`
                    : `Reprendre À-Nouveaux (${selectedExercice.annee})`}
              </button>
              <button
                onClick={() => handleCloturerExercice()}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-indigo-500 disabled:opacity-50 justify-center transition"
            >
              <LockClosedIcon className="w-4 h-4" />
              {isProcessing ? "Clôture en cours..." : `Clôturer l'Exercice ${selectedExercice.annee}`}
            </button>
            </>
            );
          })()}
          {selectedExercice?.statut === "CLOTURE" && (
            <button
              onClick={() => handleArchiverExercice()}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-rose-500 disabled:opacity-50 justify-center transition"
            >
              <LockClosedIcon className="w-4 h-4" />
              {isProcessing ? "Archivage en cours..." : "Archiver Définitivement (Scellement)"}
            </button>
          )}
        </div>
      </div>

      {/* Table Synthétique des Exercices */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 bg-gray-50/75 p-3.5 font-bold text-xs uppercase tracking-wider text-gray-700 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-300">
          Liste des Exercices Comptables
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-100 text-gray-500 dark:border-gray-800">
              <th className="py-2.5 px-4">Année Fiscale</th>
              <th className="py-2.5 px-4">Période d'activité</th>
              <th className="py-2.5 px-4 text-center">Périodes Mensuelles</th>
              <th className="py-2.5 px-4 text-center">Statut</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {exercices.map((ex) => {
              const isSelected = selectedExercice?.id === ex.id;
              const periodesCloturees = ex.periodes?.filter((p) => p.statut === "CLOTUREE").length || 0;
              const totalPeriodes = ex.periodes?.length || 12;

              return (
                <tr
                  key={ex.id}
                  className={`transition ${
                    isSelected
                      ? "bg-blue-50/50 dark:bg-blue-950/20"
                      : "hover:bg-gray-50/50 dark:hover:bg-gray-800/30"
                  }`}
                >
                  <td className="py-3 px-4 font-mono font-bold text-sm text-gray-900 dark:text-white">
                    {ex.annee}
                    {isSelected && (
                      <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                        Sélectionné
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                    Du {formatDateSecurisee(ex.dateDebut)} au {formatDateSecurisee(ex.dateFin)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      {periodesCloturees} / {totalPeriodes} clôturées
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        ex.statut === "OUVERT"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : ex.statut === "CLOTURE"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                          : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {ex.statut}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailExercice(ex)}
                        title="Consulter les détails de l'exercice"
                        aria-label="Détail"
                        className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition shadow-theme-xs"
                      ><EyeIcon className="w-3.5 h-3.5" /> <span>Détails</span></button>
                      {!isSelected && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedExercice(ex);
                            setStoredActiveExerciceId(ex.id, tenantId);
                          }}
                          title="Sélectionner pour afficher les périodes"
                          aria-label="Sélectionner"
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                        ><CursorArrowRaysIcon className="w-3.5 h-3.5" /> <span>Sélectionner</span></button>
                      )}
                      {ex.statut === "OUVERT" && (() => {
                        const prev = findPreviousExercice(ex);
                        if (!prev) return null;
                        return (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => {
                            setSelectedExercice(ex);
                            setStoredActiveExerciceId(ex.id, tenantId);
                            handleGenererANouveaux(ex);
                          }}
                          title={
                            prev.statut === "OUVERT"
                              ? `Reprendre des à-nouveaux provisoires depuis ${prev.annee} (ouvert)`
                              : `Reprendre les à-nouveaux depuis l'exercice ${prev.annee}`
                          }
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-teal-200 bg-teal-50/70 text-teal-700 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/20 transition shadow-theme-xs"
                        >
                          <span>{prev.statut === "OUVERT" ? "À-Nouveaux (Prov.)" : "À-Nouveaux"}</span>
                        </button>
                        );
                      })()}
                      {ex.statut === "OUVERT" && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => {
                            setSelectedExercice(ex);
                            handleCloturerExercice(ex);
                          }}
                          title="Clôturer l'exercice comptable"
                          aria-label="Clôturer"
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-600 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20 transition shadow-theme-xs"
                        ><LockClosedIcon className="w-3.5 h-3.5" /> <span>Clôturer</span></button>
                      )}
                      {ex.statut === "CLOTURE" && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => {
                            setSelectedExercice(ex);
                            handleArchiverExercice(ex);
                          }}
                          title="Archiver l'exercice clôturé"
                          aria-label="Archiver"
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 transition shadow-theme-xs"
                        ><ArchiveBoxIcon className="w-3.5 h-3.5" /> <span>Archiver</span></button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      {/* Periods 12-month Grid */}
      {selectedExercice && (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white pb-3 border-b border-gray-100 dark:border-gray-800">
              Périodes Mensuelles de l'Exercice {selectedExercice.annee} (Clôture séquentielle)
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {selectedExercice.periodes?.map((p) => {
                const estCloturee = p.statut === "CLOTUREE";
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-4 transition ${
                      estCloturee
                        ? "border-gray-200 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-800/40"
                        : "border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-950/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-900 dark:text-white">
                        P{String(getPeriodeNumero(p)).padStart(2, "0")} - {getPeriodeLibelle(p)}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          estCloturee
                            ? "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {p.statut}
                      </span>
                    </div>

                    <p className="mt-2 text-[11px] text-gray-500">
                      {formatPeriodeDates(p)}
                    </p>

                    <div className="mt-4 flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                      {!estCloturee ? (
                        <button
                          type="button"
                          onClick={() => handleCloturerPeriode(p)}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs justify-center transition"
                        >
                          <LockClosedIcon className="w-3.5 h-3.5" />
                          {processingPeriodeId === p.id ? "Clôture..." : "Clôturer Mois"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPeriodeToReopen(p);
                            setShowReouvrirModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300 shadow-theme-xs justify-center transition"
                        >
                          <PowerIcon className="w-3.5 h-3.5" />
                          Rouvrir la période
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Réouverture Ponctuelle */}
      {showReouvrirModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Réouverture de Période pour Régularisation
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Contrôle de réouverture : La réouverture ponctuelle exige un motif obligatoire et trace chaque écriture post-clôture.
            </p>

            <div className="mt-4">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Motif réglementaire de la réouverture
              </label>
              <textarea
                rows={3}
                required
                placeholder="Ex: Écriture d'inventaire omise, ajustement amortissement suite à contrôle..."
                value={motifReouverture}
                onChange={(e) => setMotifReouverture(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowReouvrirModal(false);
                  setPeriodeToReopen(null);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 font-medium transition shadow-theme-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!motifReouverture.trim() || isProcessing}
                onClick={handleConfirmerReouverture}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-1.5 text-xs font-medium text-white shadow-theme-xs hover:bg-amber-500 disabled:opacity-50 transition"
              >
                {isProcessing ? "Réouverture en cours..." : "Confirmer la Réouverture"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Créer Nouvel Exercice */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Ouvrir un Nouvel Exercice Comptable
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Conformément à l'AUDCIF, l'exercice couvre 12 mois civils consécutifs avec génération automatique des 12 périodes mensuelles P01 à P12.
            </p>

            <form onSubmit={handleCreateExercice} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Année Fiscale (ex: 2026)
                </label>
                <input
                  type="number"
                  required
                  min={2000}
                  max={2100}
                  value={newAnnee}
                  onChange={(e) => {
                    const y = parseInt(e.target.value, 10);
                    setNewAnnee(y);
                    if (!isNaN(y)) {
                      setNewDateDebut(`${y}-01-01`);
                      setNewDateFin(`${y}-12-31`);
                    }
                  }}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Date de Début
                </label>
                <input
                  type="date"
                  required
                  value={newDateDebut}
                  onChange={(e) => setNewDateDebut(e.target.value)}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Date de Fin
                </label>
                <input
                  type="date"
                  required
                  value={newDateFin}
                  onChange={(e) => setNewDateFin(e.target.value)}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition"
                >
                  {isCreating ? "Création en cours..." : "Créer l'Exercice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Détail Exercice */}
      {detailExercice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                  EXERCICE FISCAL
                </span>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Exercice {detailExercice.annee}
                </h2>
              </div>
              <button
                onClick={() => setDetailExercice(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Statut Comptable</span>
                <p className="mt-1 font-semibold">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-[11px] ${
                      detailExercice.statut === "OUVERT"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : detailExercice.statut === "CLOTURE"
                        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                        : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {detailExercice.statut}
                  </span>
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Périodes Clôturées</span>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  {detailExercice.periodes?.filter((p) => p.statut === "CLOTUREE").length || 0} /{" "}
                  {detailExercice.periodes?.length || 12}
                </p>
              </div>
              <div className="col-span-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Période d'activité légale</span>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  Du {formatDateSecurisee(detailExercice.dateDebut)} au {formatDateSecurisee(detailExercice.dateFin)}
                </p>
              </div>
              <div className="col-span-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Règles SYSCOHADA</span>
                <p className="mt-1 text-gray-700 dark:text-gray-300 text-[11px]">
                  {detailExercice.statut === "OUVERT"
                    ? "Saisies et validations actives. Clôtures mensuelles séquentielles."
                    : detailExercice.statut === "CLOTURE"
                    ? "Exercice clôturé. Écritures de résultat et à-nouveaux (AN) générées."
                    : "Exercice définitivement scellé et archivé. Fichier FEC certifié conforme."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
              <div className="flex gap-2">
                {detailExercice.statut === "OUVERT" && (
                  <button
                    onClick={() => {
                      setSelectedExercice(detailExercice);
                      setDetailExercice(null);
                      handleCloturerExercice();
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 transition"
                  >
                    Clôturer Exercice
                  </button>
                )}
                {detailExercice.statut === "CLOTURE" && (
                  <button
                    onClick={() => {
                      setSelectedExercice(detailExercice);
                      setDetailExercice(null);
                      handleArchiverExercice();
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500 transition"
                  >
                    Archiver Définitivement
                  </button>
                )}
              </div>
              <button
                onClick={() => setDetailExercice(null)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
