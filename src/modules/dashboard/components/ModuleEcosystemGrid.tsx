"use client";

import {
  Banknote,
  BarChart3,
  BookOpen,
  ChevronRight,
  FileText,
  Landmark,
  Package,
  Scale,
  ShoppingCart,
  Ticket,
  Users,
} from "lucide-react";
import Link from "next/link";
import React from "react";
import type { CommercialDashboard } from "../types/dashboard.types";
import type { ExecutiveAuxiliaryMetrics } from "../hooks/useExecutiveAuxiliaryMetrics";
import { formatDashboardMoney } from "../utils/dashboardFormatters";

interface ModuleCardItem {
  id: string;
  name: string;
  category: string;
  href: string;
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
  tag: string;
  primaryStat: string;
  secondaryStat: string;
}

interface ModuleEcosystemGridProps {
  dashboard: CommercialDashboard;
  metrics: ExecutiveAuxiliaryMetrics;
}

export function ModuleEcosystemGrid({
  dashboard,
  metrics,
}: ModuleEcosystemGridProps) {
  const mods = dashboard.modules;
  const acc = dashboard.accounting;
  const enc = dashboard.encaissements;

  const modules: ModuleCardItem[] = [
    {
      id: "factures",
      name: "Facturation & Devis",
      category: "Ventes & Clients",
      href: "/factures",
      iconBg: "bg-blue-50 dark:bg-blue-500/10",
      iconColor: "text-blue-600 dark:text-blue-400",
      tag: "e-MECeF DGI",
      primaryStat: formatDashboardMoney(dashboard.revenue.revenueHt),
      secondaryStat: `${dashboard.issuedInvoiceCount} facture(s) émise(s) · Impayés : ${formatDashboardMoney(dashboard.totalOverdueAmountTtc)}`,
      icon: <FileText className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "encaissements",
      name: "Trésorerie & Règlements",
      category: "Finance & Cash",
      href: "/encaissements",
      iconBg: "bg-emerald-50 dark:bg-emerald-500/10",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      tag: "Classe 5 Live",
      primaryStat: formatDashboardMoney(acc?.tresorerieComptable ?? 0),
      secondaryStat: `Encaissé période : ${formatDashboardMoney(enc?.totalEncaisseCommercial ?? acc?.encaissementsComptables ?? 0)} (${enc?.nbPaiementsPeriode ?? 0} règl.)`,
      icon: <Banknote className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "achats",
      name: "Achats & Fournisseurs",
      category: "Dépenses & Dettes 401",
      href: "/achats",
      iconBg: "bg-orange-50 dark:bg-orange-500/10",
      iconColor: "text-orange-600 dark:text-orange-400",
      tag: `${mods?.achats.suppliersCount ?? 0} fournisseurs`,
      primaryStat: formatDashboardMoney(mods?.achats.periodTotalTtc ?? 0),
      secondaryStat: `${mods?.achats.periodInvoicesCount ?? 0} facture(s) · Reste dû : ${formatDashboardMoney(mods?.achats.totalRemainingToPay ?? 0)}`,
      icon: <ShoppingCart className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "immobilisations",
      name: "Immobilisations & Amort.",
      category: "Actifs & OD 681/28x",
      href: "/immobilisations",
      iconBg: "bg-sky-50 dark:bg-sky-500/10",
      iconColor: "text-sky-600 dark:text-sky-400",
      tag: `${mods?.immobilisations.activeAssetsCount ?? 0} actifs`,
      primaryStat: `VNC ${formatDashboardMoney(mods?.immobilisations.netBookValue ?? 0)}`,
      secondaryStat: `Brut : ${formatDashboardMoney(mods?.immobilisations.grossValue ?? 0)} · Amort : ${formatDashboardMoney(mods?.immobilisations.postedDepreciationTotal ?? 0)}`,
      icon: <Landmark className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "stock",
      name: "Gestion des Stocks",
      category: "Logistique & Entrepôts",
      href: "/stock/articles",
      iconBg: "bg-amber-50 dark:bg-amber-500/10",
      iconColor: "text-amber-600 dark:text-amber-400",
      tag: `${mods?.stocks.warehousesCount ?? 0} entrepôt(s)`,
      primaryStat: formatDashboardMoney(mods?.stocks.totalStockValue ?? 0),
      secondaryStat: `${mods?.stocks.itemsCount ?? 0} article(s) suivis · ${mods?.stocks.openAlertsCount ?? metrics.stock.openAlertsCount} alerte(s)`,
      icon: <Package className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "comptabilite",
      name: "Comptabilité SYSCOHADA",
      category: mods?.comptabilite.activeExerciceLabel
        ? `Exercice ${mods.comptabilite.activeExerciceLabel}`
        : "Comptabilité Générale",
      href: "/comptabilite",
      iconBg: "bg-indigo-50 dark:bg-indigo-500/10",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      tag: "AUDCIF 2017",
      primaryStat: `${mods?.comptabilite.validatedEntriesCount ?? 0} validée(s)`,
      secondaryStat: `${mods?.comptabilite.pendingEntriesCount ?? acc?.ecrituresEnAttenteCount ?? 0} en attente · Résultat : ${formatDashboardMoney(acc?.resultatNetComptable ?? 0)}`,
      icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "fiscalite",
      name: "Fiscalité & Export FEC",
      category: "Conformité DGI",
      href: "/fiscalite",
      iconBg: "bg-red-50 dark:bg-red-500/10",
      iconColor: "text-red-600 dark:text-red-400",
      tag: `${mods?.fiscalite.fecExportsCount ?? 0} FEC`,
      primaryStat:
        metrics.fiscalite.tvaNetteMois > 0
          ? `TVA ${formatDashboardMoney(metrics.fiscalite.tvaNetteMois)}`
          : metrics.fiscalite.creditTvaReporte > 0
            ? `Crédit ${formatDashboardMoney(metrics.fiscalite.creditTvaReporte)}`
            : "TVA à jour",
      secondaryStat: `${metrics.fiscalite.prochainesEcheancesCount} échéance(s) proche(s) · Arrêté N°1085`,
      icon: <Scale className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "rh",
      name: "Ressources Humaines & Paie",
      category: "Social & CNSS/IPTS",
      href: "/rh",
      iconBg: "bg-purple-50 dark:bg-purple-500/10",
      iconColor: "text-purple-600 dark:text-purple-400",
      tag: `${metrics.rh.totalActifs} salariés`,
      primaryStat: formatDashboardMoney(metrics.rh.masseSalarialeBrute),
      secondaryStat: `Masse brute · ${metrics.rh.absencesEnAttente} absence(s) à valider`,
      icon: <Users className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "notes-frais",
      name: "Notes de Frais & Avances",
      category: "Dépenses & Débours",
      href: "/notes-frais",
      iconBg: "bg-teal-50 dark:bg-teal-500/10",
      iconColor: "text-teal-600 dark:text-teal-400",
      tag: `${metrics.notesFrais.rapportsEnAttenteCount} en attente`,
      primaryStat: formatDashboardMoney(metrics.notesFrais.montantEnAttente),
      secondaryStat:
        metrics.notesFrais.anomaliesCount > 0
          ? `${metrics.notesFrais.anomaliesCount} anomalie(s) détectée(s)`
          : "Aucune anomalie de politique frais",
      icon: <Ticket className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: "etats-financiers",
      name: "États Financiers & Liasse DGI",
      category: "Pilotage & 67 Feuilles",
      href: "/comptabilite/etats-financiers",
      iconBg: "bg-cyan-50 dark:bg-cyan-500/10",
      iconColor: "text-cyan-600 dark:text-cyan-400",
      tag: "Modèle DGI 67f",
      primaryStat: formatDashboardMoney(acc?.resultatNetComptable ?? 0),
      secondaryStat: `CA Cl. 7 : ${formatDashboardMoney(acc?.caComptable ?? 0)} · Charges Cl. 6 : ${formatDashboardMoney(acc?.chargesComptables ?? 0)}`,
      icon: <BarChart3 className="h-5 w-5" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Écosystème temps réel des Modules NEXERA
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Indicateurs réels synchronisés sur l&apos;ensemble des 10 domaines métier
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {modules.map((mod) => (
          <Link
            key={mod.id}
            href={mod.href}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/60 dark:hover:border-brand-700"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${mod.iconBg} ${mod.iconColor}`}
                >
                  {mod.icon}
                </div>
                <span className="truncate rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {mod.tag}
                </span>
              </div>

              <div className="mt-3">
                <span className="block truncate text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {mod.category}
                </span>
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                  {mod.name}
                </h3>
                <div className="mt-2 font-mono text-sm font-extrabold text-gray-900 dark:text-white tabular-nums">
                  {mod.primaryStat}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-500 line-clamp-2 dark:text-gray-400">
                  {mod.secondaryStat}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2 text-xs font-semibold text-brand-600 dark:border-gray-800 dark:text-brand-400">
              <span>Ouvrir</span>
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
