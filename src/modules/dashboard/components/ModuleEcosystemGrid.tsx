"use client";

import { Banknote, BarChart3, BookOpen, ChevronRight, FileText, Package, Scale, Ticket, Users } from "lucide-react";
import Link from "next/link";
import React from "react";

interface ModuleCardItem {
  id: string;
  name: string;
  category: string;
  description: string;
  href: string;
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
  tag: string;
}

export function ModuleEcosystemGrid() {
  const modules: ModuleCardItem[] = [
    {
      id: "factures",
      name: "Facturation & Devis",
      category: "Ventes & Clients",
      description: "Devis, bons de commande, factures normalisées e-MECeF et avoirs.",
      href: "/factures",
      iconBg: "bg-blue-50 dark:bg-blue-500/10",
      iconColor: "text-blue-600 dark:text-blue-400",
      tag: "e-MECeF DGI",
      icon: (
        <FileText className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "encaissements",
      name: "Trésorerie & Règlements",
      category: "Finance & Cash",
      description: "Encaissements clients, balance âgée, acomptes et rapprochement.",
      href: "/encaissements",
      iconBg: "bg-emerald-50 dark:bg-emerald-500/10",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      tag: "Balance Âgée",
      icon: (
        <Banknote className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "stock",
      name: "Gestion des Stocks",
      category: "Logistique & Entrepôts",
      description: "Entrepôts, valorisation PMP/FIFO, alertes de rupture et inventaires.",
      href: "/stock/mouvements",
      iconBg: "bg-amber-50 dark:bg-amber-500/10",
      iconColor: "text-amber-600 dark:text-amber-400",
      tag: "PMP & Lots",
      icon: (
        <Package className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "comptabilite",
      name: "Comptabilité SYSCOHADA",
      category: "Comptabilité Générale",
      description: "Plan comptable, écritures, grand-livre, balance et clôture mensuelle.",
      href: "/comptabilite",
      iconBg: "bg-indigo-50 dark:bg-indigo-500/10",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      tag: "AUDCIF 2017",
      icon: (
        <BookOpen className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "fiscalite",
      name: "Fiscalité & Déclarations",
      category: "Conformité Légale",
      description: "TVA nette, acomptes IS, retenues AIB, contrôles et fichier FEC.",
      href: "/fiscalite",
      iconBg: "bg-red-50 dark:bg-red-500/10",
      iconColor: "text-red-600 dark:text-red-400",
      tag: "Arrêté 1085-C",
      icon: (
        <Scale className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "rh",
      name: "Ressources Humaines & Paie",
      category: "Social & Collaborateurs",
      description: "Employés, contrats, cycles de paie, bulletins et charges CNSS/IPTS.",
      href: "/rh",
      iconBg: "bg-purple-50 dark:bg-purple-500/10",
      iconColor: "text-purple-600 dark:text-purple-400",
      tag: "Bulletins & CNSS",
      icon: (
        <Users className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "notes-frais",
      name: "Notes de Frais & Avances",
      category: "Dépenses & Débours",
      description: "Dépenses pros, indemnités kilométriques, per diem et remboursements.",
      href: "/notes-frais",
      iconBg: "bg-teal-50 dark:bg-teal-500/10",
      iconColor: "text-teal-600 dark:text-teal-400",
      tag: "Politique Frais",
      icon: (
        <Ticket className="h-5 w-5" aria-hidden="true" />
      ),
    },
    {
      id: "rapports",
      name: "Rapports & Audit Financier",
      category: "Pilotage Stratégique",
      description: "États financiers SYSCOHADA, bilan, compte de résultat et export FEC.",
      href: "/rapports",
      iconBg: "bg-cyan-50 dark:bg-cyan-500/10",
      iconColor: "text-cyan-600 dark:text-cyan-400",
      tag: "Liasse Fiscale",
      icon: (
        <BarChart3 className="h-5 w-5" aria-hidden="true" />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Écosystème des Modules NEXERA
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Accès direct aux 8 domaines fonctionnels interconnectés
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {modules.map((mod) => (
          <Link
            key={mod.id}
            href={mod.href}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/60 dark:hover:border-brand-700"
          >
            <div>
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${mod.iconBg} ${mod.iconColor}`}
                >
                  {mod.icon}
                </div>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                  {mod.tag}
                </span>
              </div>

              <div className="mt-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {mod.category}
                </span>
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                  {mod.name}
                </h3>
                <p className="mt-1 text-xs text-gray-500 line-clamp-2 dark:text-gray-400">
                  {mod.description}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-2 text-xs font-semibold text-brand-600 dark:border-gray-800 dark:text-brand-400">
              <span>Ouvrir l&apos;espace</span>
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
