"use client";

import React, { useState } from "react";
import { Spinner, useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";

interface OnboardingPlanComptableBannerProps {
  onCompleted: () => void | Promise<void>;
  onOpenImportModal: () => void;
}

export const OnboardingPlanComptableBanner: React.FC<OnboardingPlanComptableBannerProps> = ({
  onCompleted,
  onOpenImportModal,
}) => {
  const { confirm, showResult } = useActionFeedback();
  const [isInitializing, setIsInitializing] = useState(false);

  const handleInitDefault = async () => {
    const ok = await confirm({
      title: "Charger le plan comptable SYSCOHADA par défaut ?",
      message:
        "Cette action va initialiser les 443 comptes du plan SYSCOHADA officiel issu du référentiel documentaire (ainsi que les journaux standards et l'exercice en cours si absents).",
      confirmLabel: "Utiliser le plan par défaut",
      cancelLabel: "Annuler",
      variant: "default",
    });
    if (!ok) return;

    setIsInitializing(true);
    useActionFeedbackStore
      .getState()
      .startLoading("Initialisation du plan comptable SYSCOHADA par défaut (443 comptes)...");
    try {
      const res = await comptabiliteApi.initialiserPlanDefaut();
      await onCompleted();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Plan comptable initialisé",
        message: res.message || "Le plan comptable SYSCOHADA par défaut a été chargé avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur d'initialisation",
        message: err?.message || "Impossible d'initialiser le plan comptable par défaut.",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-blue-50 to-white p-6 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-gray-900">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300">
            Première configuration — Nouvelle entreprise
          </span>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Choisissez le Plan Comptable de démarrage de votre entreprise
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 max-w-2xl">
            Aucun compte n&apos;est encore configuré dans votre espace comptable. Importez votre propre plan comptable (Excel / CSV) ou utilisez directement le plan SYSCOHADA par défaut (443 comptes du référentiel).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isInitializing}
            onClick={onOpenImportModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 transition"
          >
            Importer mon Plan Comptable (Excel / CSV)
          </button>
          <button
            type="button"
            disabled={isInitializing}
            onClick={handleInitDefault}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition"
          >
            {isInitializing && <Spinner size="xs" variant="white" />}
            <span>Utiliser le Plan par défaut (SYSCOHADA)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
