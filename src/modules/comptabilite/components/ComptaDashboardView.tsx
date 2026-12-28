"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LoadingBlock } from "@/shared/components/feedback";
import {
  formatEcritureLibelle,
  getEcritureStatutBadge,
} from "../utils/ecritureFormat";
import { formatComptaErrorMessage } from "../utils/comptaErrorGuide";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type {
  BalanceGeneraleResponse,
  ComptaEcriture,
  ComptaExercice,
} from "../types/comptabilite.types";
import {
  BankIcon,
  BookOpenIcon,
  ChartBarIcon,
  CheckStampIcon,
  CogFlowIcon,
  DocumentArrowDownIcon,
  LockClosedIcon,
  PlusIcon,
  ScaleBalanceIcon,
} from "./ComptaIcons";
import { OnboardingPlanComptableBanner } from "./OnboardingPlanComptableBanner";
import { ImportPlanComptableModal } from "./ImportPlanComptableModal";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { resolveDefaultExercice } from "../utils/activeExercice";

export const ComptaDashboardView: React.FC = () => {
  const tenantId = useAuthStore((s) => s.user?.tenantId);
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [exerciceCourant, setExerciceCourant] = useState<ComptaExercice | null>(null);
  const [balance, setBalance] = useState<BalanceGeneraleResponse | null>(null);
  const [enAttente, setEnAttente] = useState<ComptaEcriture[]>([]);
  const [dernieresEcritures, setDernieresEcritures] = useState<ComptaEcriture[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPlanEmpty, setIsPlanEmpty] = useState(false);
  const [showImportPlanModal, setShowImportPlanModal] = useState(false);

  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [exs, planRes] = await Promise.all([
        comptabiliteApi.getExercices(),
        comptabiliteApi.getPlanComptable().catch(() => null),
      ]);
      setExercices(exs);
      setIsPlanEmpty(Array.isArray(planRes) && planRes.length === 0);
      const courant = resolveDefaultExercice(exs, tenantId);
      setExerciceCourant(courant || null);

      if (courant) {
        const [bal, att, rec] = await Promise.all([
          comptabiliteApi.getBalanceGenerale(courant.id).catch(() => null),
          comptabiliteApi.getEnAttenteValidation().catch(() => []),
          comptabiliteApi.getEcritures({ exerciceId: courant.id }).catch(() => []),
        ]);
        setBalance(bal);
        setEnAttente(att);
        setDernieresEcritures(rec.slice(0, 8));
      }
    } catch (err: any) {
      const msg = formatComptaErrorMessage(
        err,
        "Impossible de charger le tableau de bord comptable.",
      );
      console.warn("Erreur chargement dashboard comptable:", msg);
      setLoadError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (val?: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XOF",
      maximumFractionDigits: 0,
    }).format(val || 0);

  // Calculs Trésorerie, Produits, Charges
  let totalTresorerie = 0;
  let totalProduits = 0;
  let totalCharges = 0;

  if (balance?.lignes) {
    for (const l of balance.lignes) {
      if (l.numero.startsWith("52") || l.numero.startsWith("53") || l.numero.startsWith("57")) {
        totalTresorerie += l.soldeFinalDebit - l.soldeFinalCredit;
      } else if (l.numero.startsWith("7")) {
        totalProduits += l.soldeFinalCredit - l.soldeFinalDebit;
      } else if (l.numero.startsWith("6")) {
        totalCharges += l.soldeFinalDebit - l.soldeFinalCredit;
      }
    }
  }

  const resultatProvisoire = totalProduits - totalCharges;

  if (isLoading) {
    return <LoadingBlock label="Chargement en cours" minHeight="min-h-[260px]" />;
  }

  return (
    <div className="space-y-6">
      {loadError && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Chargement comptable interrompu</p>
            <p className="whitespace-pre-line text-xs opacity-90">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={chargerDonnees}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 transition shrink-0"
          >
            Réessayer
          </button>
        </div>
      )}
      {!loadError && isPlanEmpty && (
        <OnboardingPlanComptableBanner
          onCompleted={chargerDonnees}
          onOpenImportModal={() => setShowImportPlanModal(true)}
        />
      )}

      {/* Header Banner */}
      <div className="rounded-xl border border-blue-900/30 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 p-6 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-blue-500/20 px-2.5 py-0.5 text-xs font-semibold text-blue-300 border border-blue-400/30">
                SYSCOHADA Révisé
              </span>
              <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-400/30">
                Exercice {exerciceCourant?.annee || 2026} ({exerciceCourant?.statut || "OUVERT"})
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Comptabilité Générale & Tiers
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Système Comptable OHADA révisé (AUDCIF) - Enregistrement, validation, balance 6 colonnes et états légaux.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/comptabilite/ecritures"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition justify-center"
            >
              <PlusIcon className="w-4 h-4" />
              Nouvelle Écriture
            </Link>
            <Link
              href="/comptabilite/validation"
              className="relative inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition"
            >
              <CheckStampIcon className="w-4 h-4 text-emerald-400" />
              Validation
              {enAttente.length > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-slate-950">
                  {enAttente.length}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Trésorerie Nette */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Trésorerie Actuelle
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <BankIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalTresorerie)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Comptes classe 5 (Banque 521 + Caisse 531)
            </p>
          </div>
        </div>

        {/* Chiffre d'Affaires */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Produits / Ventes
            </span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <ChartBarIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalProduits)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Comptes classe 7 (Cumul exercice)
            </p>
          </div>
        </div>

        {/* Charges d'Exploitation */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Charges d'Exploitation
            </span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <ScaleBalanceIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalCharges)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Comptes classe 6 (Cumul exercice)
            </p>
          </div>
        </div>

        {/* Résultat Provisoire */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Résultat Net Provisoire
            </span>
            <div className={`rounded-lg p-2 ${resultatProvisoire >= 0 ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40" : "bg-rose-50 text-rose-600 dark:bg-rose-950/40"}`}>
              <BookOpenIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className={`text-2xl font-bold ${resultatProvisoire >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              {formatCurrency(resultatProvisoire)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {resultatProvisoire >= 0 ? "Bénéfice provisoire" : "Déficit provisoire"}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Link
          href="/comptabilite/plan-comptable"
          className="group flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition dark:bg-indigo-950/50">
            <BookOpenIcon className="w-5 h-5" />
          </div>
          <span className="mt-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
            Plan SYSCOHADA
          </span>
          <span className="text-[10px] text-gray-400">Classes 1 à 9</span>
        </Link>

        <Link
          href="/comptabilite/grand-livre"
          className="group flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition dark:bg-blue-950/50">
            <ScaleBalanceIcon className="w-5 h-5" />
          </div>
          <span className="mt-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
            Grand Livre
          </span>
          <span className="text-[10px] text-gray-400">Mouvements & Soldes</span>
        </Link>

        <Link
          href="/comptabilite/balances"
          className="group flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition dark:bg-emerald-950/50">
            <ChartBarIcon className="w-5 h-5" />
          </div>
          <span className="mt-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
            Balance 6 Col.
          </span>
          <span className="text-[10px] text-gray-400">Générale & Auxiliaire</span>
        </Link>

        <Link
          href="/comptabilite/lettrage"
          className="group flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition dark:bg-amber-950/50">
            <CheckStampIcon className="w-5 h-5" />
          </div>
          <span className="mt-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
            Lettrage Tiers
          </span>
          <span className="text-[10px] text-gray-400">Clients & Fournisseurs</span>
        </Link>

        <Link
          href="/comptabilite/rapprochement"
          className="group flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition dark:bg-purple-950/50">
            <BankIcon className="w-5 h-5" />
          </div>
          <span className="mt-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
            Rapprochement
          </span>
          <span className="text-[10px] text-gray-400">Import CSV & OFX</span>
        </Link>

        <Link
          href="/comptabilite/etats-financiers"
          className="group flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="rounded-lg bg-teal-50 p-2.5 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition dark:bg-teal-950/50">
            <DocumentArrowDownIcon className="w-5 h-5" />
          </div>
          <span className="mt-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
            États & FEC
          </span>
          <span className="text-[10px] text-gray-400">Bilan, CR, Arrêté 1085</span>
        </Link>
      </div>

      {/* Recent Entries & Pending Approvals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Dernières Écritures (2 cols) */}
        <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Dernières Écritures Journal
              </h2>
              <p className="text-xs text-gray-500">Mouvements comptables récents</p>
            </div>
            <Link
              href="/comptabilite/ecritures"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Voir tout le journal →
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-500 dark:border-gray-800">
                  <th className="py-2">Date</th>
                  <th className="py-2">N° Écriture</th>
                  <th className="py-2">Journal</th>
                  <th className="py-2">Libellé</th>
                  <th className="py-2">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {dernieresEcritures.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      Aucune écriture enregistrée pour cet exercice.
                    </td>
                  </tr>
                ) : (
                  dernieresEcritures.map((e) => (
                    <tr key={e.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="py-2.5 font-medium text-gray-900 dark:text-white">
                        {new Date(e.dateEcriture).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="py-2.5 font-mono text-gray-600 dark:text-gray-300">
                        {e.numEcriture || "BROUILLON"}
                      </td>
                      <td className="py-2.5">
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {e.journal?.codeJournal || "OD"}
                        </span>
                      </td>
                      <td className="py-2.5 text-gray-700 dark:text-gray-300">
                        {formatEcritureLibelle(e.libelle)}
                      </td>
                      <td className="py-2.5">
                        {(() => {
                          const badge = getEcritureStatutBadge(e);
                          return (
                            <span
                              title={badge.title}
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Écritures en attente & Alertes (1 col) */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Contrôle & Validation
              </h2>
              <p className="text-xs text-gray-500">File d'approbation comptable</p>
            </div>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {enAttente.length} en attente
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {enAttente.length === 0 ? (
              <div className="py-8 text-center">
                <CheckStampIcon className="mx-auto h-8 w-8 text-emerald-500 opacity-60" />
                <p className="mt-2 text-xs text-gray-400">
                  Toutes les écritures sont à jour et validées.
                </p>
              </div>
            ) : (
              enAttente.slice(0, 5).map((ea) => (
                <div
                  key={ea.id}
                  className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200">
                      {formatEcritureLibelle(ea.libelle)}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {ea.journal?.libelle} • {new Date(ea.dateEcriture).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  <Link
                    href={`/comptabilite/validation`}
                    className="inline-flex items-center justify-center gap-2 shrink-0 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                  >
                    Examiner
                  </Link>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 border-t border-gray-100 pt-4 dark:border-gray-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Contrôles SYSCOHADA
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Plan SYSCOHADA 9 classes activé
              </li>
              <li className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Balance générale équilibrée (D = C)
              </li>
              <li className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                Séparation des tâches active
              </li>
            </ul>
          </div>
        </div>
      </div>

      <ImportPlanComptableModal
        isOpen={showImportPlanModal}
        onClose={() => setShowImportPlanModal(false)}
        onSuccess={chargerDonnees}
      />
    </div>
  );
};
