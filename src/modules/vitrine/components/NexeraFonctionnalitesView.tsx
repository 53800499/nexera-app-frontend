"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  Landmark,
  Layers,
  Lock,
  Package,
  Receipt,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

type CategoryId =
  | "all"
  | "compta"
  | "fiscalite"
  | "commercial"
  | "tresorerie"
  | "operations"
  | "rh"
  | "cabinet"
  | "securite";

interface FeatureItem {
  id: string;
  category: Exclude<CategoryId, "all">;
  title: string;
  summary: string;
  highlights: string[];
  docAnchor: string;
  badge?: string;
}

const CATEGORIES: Array<{ id: CategoryId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "all", label: "Toutes les fonctionnalités", icon: Layers },
  { id: "compta", label: "Comptabilité SYSCOHADA", icon: BookOpen },
  { id: "fiscalite", label: "Fiscalité & DGI", icon: FileSpreadsheet },
  { id: "commercial", label: "Ventes & e-MECeF", icon: Receipt },
  { id: "tresorerie", label: "Trésorerie & Banques", icon: Wallet },
  { id: "operations", label: "Achats, Stocks & Immos", icon: Package },
  { id: "rh", label: "RH & Paie", icon: Users },
  { id: "cabinet", label: "Suite Cabinet & OECCA", icon: Calculator },
  { id: "securite", label: "Sécurité & Gouvernance", icon: ShieldCheck },
];

const FEATURES: FeatureItem[] = [
  {
    id: "plan-syscohada",
    category: "compta",
    title: "Plan comptable SYSCOHADA Révisé & Auxiliaires",
    badge: "Natif OHADA",
    summary: "Initialisation en 1 clic du plan comptable OHADA complet avec comptes auxiliaires Clients (411) et Fournisseurs (401).",
    highlights: [
      "Import CSV/Excel de votre plan comptable existant",
      "Création rapide d'un client 411 ou fournisseur 401 directement depuis la saisie d'écriture",
      "Recherche instantanée par numéro ou intitulé",
    ],
    docAnchor: "demarrage",
  },
  {
    id: "saisie-validation",
    category: "compta",
    title: "Journaux, Saisie d'Écritures & File de Validation",
    summary: "Saisie multi-lignes avec contrôle d'équilibre en temps réel, support des montants négatifs et circuit de validation.",
    highlights: [
      "Filtres rapides par statut (Brouillons, En attente, Validées, Rejetées)",
      "Synchronisation automatique de la période et de l'exercice lors du changement de date",
      "Extourne rapide et traçabilité complète de chaque pièce",
    ],
    docAnchor: "ecritures",
  },
  {
    id: "cloture-an",
    category: "compta",
    title: "Clôtures Mensuelles, Annuelles & À-Nouveaux (121/129)",
    badge: "Automatisé",
    summary: "Clôturez vos exercices en toute sécurité et générez automatiquement le report à nouveau du résultat net.",
    highlights: [
      "Reprise automatique des comptes de bilan (Classes 1 à 5)",
      "Affectation automatique du Résultat net (13x / Classes 6-7-8) en Report à nouveau 121 ou 129",
      "Verrouillage comptable garantissant l'intangibilité OHADA",
    ],
    docAnchor: "cloture",
  },
  {
    id: "liasse-dgi",
    category: "fiscalite",
    title: "Liasse Fiscale Officielle DGI (67 Feuilles Excel)",
    badge: "Modèle Officiel DGI",
    summary: "Remplissage dynamique du classeur officiel DGI Système Normal (67 feuilles) et SMT (9 feuilles) sans casser les formules.",
    highlights: [
      "GARDE, FICHE R1 à R4, Bilan Actif/Passif, Compte de Résultat, TFT et Notes 1 à 35",
      "100% des formules Excel natives conservées et recalculées",
      "Aperçu obligatoire avant téléchargement PDF ou Excel",
    ],
    docAnchor: "etats-dgi",
  },
  {
    id: "export-fec",
    category: "fiscalite",
    title: "Export FEC Conforme Arrêté N°1085 (CSV & TXT)",
    summary: "Génération du Fichier des Écritures Comptables aux 18 champs normés avec empreinte cryptographique SHA-256.",
    highlights: [
      "3 formats de délimitation : CSV point-virgule, TXT tabulé, TXT pipe (|)",
      "Aperçu des 25 premières lignes avant export",
      "Contrôle de continuité séquentielle et scellement SHA-256",
    ],
    docAnchor: "fec",
  },
  {
    id: "facturation-emecef",
    category: "commercial",
    title: "Devis, Commandes, Facturation & e-MECeF DGI Bénin",
    badge: "Certifié DGI",
    summary: "Cycle commercial complet de bout en bout avec normalisation e-MECeF, factures récurrentes et portail client.",
    highlights: [
      "Conversion Devis -> Commande -> Facture en 1 clic",
      "Normalisation e-MECeF et QR code fiscal intégré",
      "Imputation automatique en comptabilité (70x / 443 / 411) et suivi des relances",
    ],
    docAnchor: "facturation",
  },
  {
    id: "tresorerie-classe5",
    category: "tresorerie",
    title: "Trésorerie Classe 5, Banques & Prévisionnel 30/60/90j",
    summary: "Vision temps réel de vos encaissements, décaissements, rapprochements bancaires et projections de cashflow.",
    highlights: [
      "Synchronisation bidirectionnelle Encaissements <-> Comptabilité <-> Dashboard",
      "Prévisionnel de trésorerie alimenté par les échéances clients et fournisseurs",
      "Rapprochement bancaire et suivi multi-comptes",
    ],
    docAnchor: "facturation",
  },
  {
    id: "achats-stocks",
    category: "operations",
    title: "Achats Fournisseurs & Stocks Multi-Entrepôts CMUP",
    summary: "Pilotez vos commandes fournisseurs, TVA/AIB, entrées/sorties de stocks et inventaires avec valorisation CMUP.",
    highlights: [
      "Calcul automatique de la TVA et de l'AIB sur factures fournisseurs",
      "Valorisation CMUP temps réel, alertes de rupture et mouvements tracés",
      "Génération automatique des écritures d'achats (60x / 445 / 401)",
    ],
    docAnchor: "ecritures",
  },
  {
    id: "immobilisations",
    category: "operations",
    title: "Immobilisations, Amortissements & Dotations OD (681/28x)",
    summary: "Suivi complet du cycle de vie des actifs : acquisition, plan d'amortissement linéaire/dégressif, dotations et cessions.",
    highlights: [
      "Sélecteurs SYSCOHADA (compte actif 2x, amortissement 28x, dotation 681x)",
      "Génération automatique des écritures d'acquisition et des dotations annuelles",
      "Alimentation directe du Bilan Actif (colonne Amort/Prov) et des Notes 3C / 3D",
    ],
    docAnchor: "immobilisations",
  },
  {
    id: "rh-paie",
    category: "rh",
    title: "Capital Humain, Bulletins de Paie & Cotisations CNSS/IPTS",
    summary: "Gestion des collaborateurs, calcul des bulletins, déclarations sociales et comptabilisation automatique de la paie.",
    highlights: [
      "Calcul automatique CNSS, IPTS et retenues légales",
      "Génération des OD de paie (661 / 422 / 431) en 1 clic",
      "Ventilation automatique vers la Note 27B de la liasse DGI",
    ],
    docAnchor: "etats-dgi",
  },
  {
    id: "suite-cabinet",
    category: "cabinet",
    title: "Suite Cabinet Multi-Dossiers, Audit OHADA & OECCA",
    badge: "Experts-Comptables",
    summary: "Poste unifié pour superviser vos clients en temps réel, conduire vos missions de révision et assurer la conformité OECCA.",
    highlights: [
      "Mandats clients et bascule instantanée sans échange de fichiers",
      "Moteur d'audit OHADA 14 points, feuilles maîtresses N/N-1 et Plaquette SIG",
      "Consolidation multi-sociétés, dossiers de travail (DAT) et registre KYC/LBC-FT",
    ],
    docAnchor: "cabinet-securite",
  },
  {
    id: "securite-rbac",
    category: "securite",
    title: "Session Unique, RBAC Fin & Piste d'Audit IP",
    summary: "Gouvernance bancaire pour protéger vos données financières sensibles et contrôler chaque accès.",
    highlights: [
      "Session active unique par utilisateur (empêche le partage simultané de compte)",
      "Journal d'audit complet avec adresse IP réelle et description détaillée",
      "Permissions granulaires par module (RBAC) et isolation multi-tenant stricte",
    ],
    docAnchor: "cabinet-securite",
  },
];

export function NexeraFonctionnalitesView() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = Boolean(user);
  const workspaceHref =
    user?.isSuperAdmin && (!user?.tenantId || user.tenantId === "platform")
      ? "/platform/dashboard"
      : user?.workspace === "cabinet" || user?.tenantType === "cabinet"
        ? "/cabinet"
        : "/";

  const [category, setCategory] = useState<CategoryId>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FEATURES.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  return (
    <div className="min-h-screen bg-slate-50 text-[#0A2540] antialiased">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-4">
            <Link href="/accueil" className="flex items-center gap-2.5 group">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF] to-[#4338CA] text-white font-black text-lg shadow-sm">
                N
              </span>
              <div>
                <span className="block text-lg font-extrabold leading-none tracking-tight text-[#0A2540]">
                  NEXERA
                </span>
                <span className="block text-[10px] font-semibold tracking-wider text-slate-500">
                  CATALOGUE FONCTIONNEL
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold">
            <Link
              href="/accueil"
              className="rounded-full px-3.5 py-2 text-[#425466] hover:bg-slate-100 hover:text-[#0A2540] transition"
            >
              Vitrine
            </Link>
            <Link
              href="/fonctionnalites"
              aria-current="page"
              className="rounded-full bg-[#635BFF]/10 px-3.5 py-2 text-[#635BFF]"
            >
              Fonctionnalités
            </Link>
            <Link
              href="/documentation"
              className="rounded-full px-3.5 py-2 text-[#425466] hover:bg-slate-100 hover:text-[#0A2540] transition"
            >
              Documentation
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                href={workspaceHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5248FF] transition"
              >
                Mon espace
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/signin"
                  className="hidden sm:inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0A2540] hover:bg-slate-50 transition"
                >
                  Se connecter
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5248FF] transition"
                >
                  Créer un compte
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Bannière */}
      <section className="relative overflow-hidden bg-[#0A2540] text-white py-14 lg:py-20">
        <div
          aria-hidden="true"
          className="vitrine-aurora-slow pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#635BFF]/40 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <Link
            href="/accueil"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à la vitrine NEXERA
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl max-w-3xl">
            Parcourez toutes les fonctionnalités de la digitalisation comptable NEXERA.
          </h1>
          <p className="mt-4 max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
            De la saisie quotidienne à la liasse officielle DGI 67 feuilles, découvrez chaque module
            intégré pour les entreprises PME/ETI et les cabinets d&apos;expertise comptable OHADA.
          </p>

          {/* Barre de recherche instantanée */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un module (ex. DGI, FEC, e-MECeF, amortissement, paie...)"
                className="w-full rounded-full border border-white/20 bg-white/10 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-300 backdrop-blur-md focus:border-[#00D4FF] focus:outline-none focus:ring-2 focus:ring-[#00D4FF]/30"
              />
            </div>
            <Link
              href="/documentation"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#00D4FF] px-5 py-3 text-sm font-bold text-[#0A2540] hover:bg-[#38E1FF] transition shrink-0"
            >
              <BookOpen className="h-4 w-4" />
              Lire la documentation
            </Link>
          </div>
        </div>
      </section>

      {/* Filtres catégories + Grille */}
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#635BFF] text-white shadow-sm shadow-[#635BFF]/30"
                    : "bg-white border border-slate-200 text-[#425466] hover:border-[#635BFF]/40 hover:text-[#0A2540]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 text-xs font-medium text-slate-500">
          {filtered.length} fonctionnalité{filtered.length > 1 ? "s" : ""} affichée{filtered.length > 1 ? "s" : ""}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-[#635BFF]/40 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#0A2540] leading-snug">
                    {item.title}
                  </h2>
                  {item.badge && (
                    <span className="shrink-0 rounded-full bg-[#635BFF]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#635BFF]">
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#425466]">
                  {item.summary}
                </p>
                <ul className="mt-4 space-y-2">
                  {item.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#0A2540]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                <Link
                  href={`/documentation#${item.docAnchor}`}
                  className="inline-flex items-center gap-1 text-[#635BFF] hover:underline"
                >
                  Guide fonctionnel
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={isAuthenticated ? workspaceHref : "/signup"}
                  className="text-slate-500 hover:text-[#0A2540]"
                >
                  {isAuthenticated ? "Ouvrir" : "Essayer"}
                </Link>
              </div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#0A2540]">
              Aucune fonctionnalité ne correspond à « {query} ».
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
              className="mt-3 rounded-full bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5248FF]"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
