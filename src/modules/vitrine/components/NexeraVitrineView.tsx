"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Globe2,
  HelpCircle,
  Landmark,
  Layers,
  Lock,
  Menu,
  Package,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";

type SuiteKey = "compta" | "commercial" | "operations" | "cabinet";

interface SuiteTab {
  key: SuiteKey;
  badge: string;
  label: string;
  headline: string;
  description: string;
  bullets: string[];
  accent: string;
  metrics: Array<{ label: string; value: string; trend?: string }>;
  rows: Array<{ code: string; label: string; value: string; status: string }>;
}

const SUITE_TABS: SuiteTab[] = [
  {
    key: "compta",
    badge: "SYSCOHADA RÉVISÉ & DGI",
    label: "Comptabilité & États DGI",
    headline: "De la saisie d'écriture à la liasse officielle DGI 67 feuilles, sans ressaisie.",
    description:
      "Plan comptable OHADA, journaux auxiliaires, lettrage, rapprochement bancaire, à-nouveaux automatiques (121/129) et export Excel officiel DGI avec formules natives intactes.",
    bullets: [
      "Export Excel officiel DGI (67 feuilles Système Normal & 9 feuilles SMT)",
      "Export FEC conforme Arrêté N°1085 (CSV, TXT tabulé, TXT pipe + SHA-256)",
      "Contrôle d'équilibre temps réel (Actif = Passif) et aperçu obligatoire avant export",
      "Clôture mensuelle & annuelle avec reprise automatique des à-nouveaux",
    ],
    accent: "from-[#635BFF] to-[#00D4FF]",
    metrics: [
      { label: "Total Actif Net", value: "148 450 000 FCFA", trend: "Équilibré" },
      { label: "Résultat Net N", value: "+24 890 000 FCFA", trend: "+18,4%" },
      { label: "Feuilles DGI", value: "67 / 67", trend: "Formules actives" },
    ],
    rows: [
      { code: "BILAN", label: "Actif & Passif SYSCOHADA (Brut / Amort / Net)", value: "148 450 000", status: "Équilibré" },
      { code: "NOTE 3C", label: "Tableau des Amortissements (OD 681 / 28x)", value: "12 400 000", status: "Synchronisé" },
      { code: "FEC", label: "FEC_3202600012345_20261231.txt", value: "4 812 lignes", status: "SHA-256 OK" },
    ],
  },
  {
    key: "commercial",
    badge: "FACTURATION & TRÉSORERIE",
    label: "Ventes, e-MECeF & Cashflow",
    headline: "Accélérez vos encaissements avec une facturation normalisée et connectée.",
    description:
      "Transformez vos devis en commandes puis en factures e-MECeF en un clic. Chaque encaissement met automatiquement à jour la trésorerie Classe 5 et la comptabilité.",
    bullets: [
      "Normalisation e-MECeF DGI Bénin intégrée et factures récurrentes",
      "Portail client dédié pour consulter, télécharger et régler ses factures",
      "Prévisionnel de trésorerie 30 / 60 / 90 jours alimenté par la Classe 5",
      "Relances clients automatisées et balance âgée en temps réel",
    ],
    accent: "from-[#00D4FF] to-[#0ACF83]",
    metrics: [
      { label: "Chiffre d'Affaires HT", value: "86 200 000 FCFA", trend: "+22,1%" },
      { label: "Trésorerie Classe 5", value: "41 350 000 FCFA", trend: "J+90 positif" },
      { label: "Factures e-MECeF", value: "100%", trend: "Certifiées DGI" },
    ],
    rows: [
      { code: "FAC-2026-0412", label: "SOGEA Infrastructure SARL", value: "8 450 000 FCFA", status: "Normalisée" },
      { code: "ENC-0891", label: "Virement BOA Bénin -> Lettrage 411", value: "+8 450 000 FCFA", status: "Lettré" },
      { code: "TRESO-60J", label: "Projection solde cumulé à 60 jours", value: "49 120 000 FCFA", status: "Sain" },
    ],
  },
  {
    key: "operations",
    badge: "OPÉRATIONS & CAPITAL HUMAIN",
    label: "Achats, Stocks, Immos & Paie",
    headline: "Unifiez toute votre chaîne opérationnelle au cœur de votre comptabilité.",
    description:
      "Chaque facture fournisseur, mouvement de stock CMUP, dotation aux amortissements ou bulletin de paie génère automatiquement son écriture comptable équilibrée.",
    bullets: [
      "Achats fournisseurs avec calcul TVA/AIB et imputation 401/60x automatique",
      "Stocks multi-entrepôts, valorisation CMUP et inventaires physiques",
      "Immobilisations : acquisition 2x, dotations 681/28x et cessions Note 3D",
      "Paie RH complète, cotisations CNSS/IPTS et ventilation Note 27B",
    ],
    accent: "from-[#7A73FF] to-[#FF7A59]",
    metrics: [
      { label: "Immobilisations Brutes", value: "64 000 000 FCFA", trend: "18 actifs" },
      { label: "Valeur Stock CMUP", value: "19 750 000 FCFA", trend: "3 entrepôts" },
      { label: "Effectif Paie Actif", value: "42 salariés", trend: "Note 27B prête" },
    ],
    rows: [
      { code: "IMM-0014", label: "Dotations annuelles OD (6813 / 2845)", value: "3 200 000 FCFA", status: "Validée" },
      { code: "ACH-0219", label: "Facture fournisseur + AIB 1% auto", value: "2 150 000 FCFA", status: "Imputée" },
      { code: "PAIE-12/26", label: "Clôture paie mensuelle & OD 661/422", value: "11 840 000 FCFA", status: "Comptabilisée" },
    ],
  },
  {
    key: "cabinet",
    badge: "EXPERT-COMPTABLE & OECCA",
    label: "Suite Cabinet Multi-Dossiers",
    headline: "Supervisez des dizaines d'entreprises depuis un poste d'expert-comptable unifié.",
    description:
      "Conçu pour les cabinets d'expertise comptable OHADA : mandats clients, feuilles maîtresses, moteur d'audit OHADA, plaquette SIG, registre KYC/LBC-FT et honoraires.",
    bullets: [
      "Bascule instantanée sur n'importe quel dossier client avec piste d'audit IP",
      "Feuilles maîtresses comparatives N / N-1 et seuil de signification",
      "Moteur d'audit OHADA automatique, dossiers de travail (DAT) et attestations",
      "Conformité OECCA : registre de vigilance KYC/LBC-FT et lettres de mission",
    ],
    accent: "from-[#FF7A59] to-[#635BFF]",
    metrics: [
      { label: "Dossiers Actifs", value: "38 entreprises", trend: "100% connectés" },
      { label: "Score Audit OHADA", value: "97 / 100", trend: "0 anomalie critique" },
      { label: "Échéances Fiscales", value: "12 à jour", trend: "TVA / IS / AIB" },
    ],
    rows: [
      { code: "AUDIT-OHADA", label: "Contrôle 14 points (Bilan, TVA, AN, 5x)", value: "Conforme", status: "Visé Associé" },
      { code: "SIG-2026", label: "Plaquette Soldes Intermédiaires de Gestion", value: "Prête PDF", status: "Exportable" },
      { code: "KYC-OECCA", label: "Registre LBC-FT & bénéficiaires effectifs", value: "38 / 38", status: "À jour" },
    ],
  },
];

const PRICING_PLANS = [
  {
    name: "Starter PME",
    tagline: "Pour les jeunes entreprises et prestataires de services.",
    monthly: 29000,
    annual: 23000,
    cta: "Démarrer avec Starter",
    href: "/signup?type=company",
    highlighted: false,
    features: [
      "Facturation, devis, commandes & e-MECeF",
      "Comptabilité générale SYSCOHADA complète",
      "Balance, Grand Livre, Journaux & Trésorerie",
      "Export FEC Arrêté N°1085 (CSV & TXT)",
      "Jusqu'à 3 utilisateurs inclus",
    ],
  },
  {
    name: "Business & Croissance",
    tagline: "L'ERP complet pour les PME structurées et multi-équipes.",
    monthly: 69000,
    annual: 55000,
    cta: "Démarrer avec Business",
    href: "/signup?type=company",
    highlighted: true,
    badge: "Recommandé",
    features: [
      "Tout Starter + États Financiers DGI (67 feuilles)",
      "Achats fournisseurs, Stocks CMUP & Immobilisations",
      "RH, Paie complète, CNSS/IPTS & Note 27B",
      "Comptabilité analytique, budgets & banques",
      "Liaison directe avec votre Cabinet Expert-Comptable",
      "Utilisateurs illimités & permissions RBAC",
    ],
  },
  {
    name: "Cabinet Expert",
    tagline: "Pour les cabinets d'expertise comptable et commissaires aux comptes.",
    monthly: 149000,
    annual: 119000,
    cta: "Ouvrir un espace Cabinet",
    href: "/signup?type=cabinet",
    highlighted: false,
    features: [
      "Supervision multi-dossiers & bascule instantanée",
      "Moteur d'audit OHADA, feuilles maîtresses & DAT",
      "Consolidation multi-sociétés & Plaquette SIG",
      "Registre KYC / LBC-FT (OECCA) & lettres de mission",
      "Gestion des honoraires & calendrier fiscal consolidé",
      "Support prioritaire & onboarding dédié",
    ],
  },
];

const FAQ_ITEMS = [
  {
    q: "L'export des États Financiers est-il vraiment conforme au modèle officiel DGI ?",
    a: "Oui. NEXERA remplit dynamiquement le classeur officiel DGI Système Normal (67 feuilles : GARDE, FICHE R1 à R4, Bilan, Actif, Passif, Compte de Résultat, TFT et Notes 1 à 35) tout en préservant 100% des formules natives Excel. Le Système Minimal de Trésorerie (SMT 9 feuilles) est également inclus.",
  },
  {
    q: "Comment fonctionne la liaison entre mon entreprise et mon cabinet d'expertise comptable ?",
    a: "Votre cabinet vous envoie un mandat directement depuis son Espace Cabinet. Une fois accepté dans vos paramètres, votre expert-comptable consulte vos écritures, réalise la révision et lance l'audit OHADA en temps réel sans échange de fichiers par email.",
  },
  {
    q: "Puis-je importer mon plan comptable ou mes écritures existantes ?",
    a: "Oui. Vous pouvez initialiser le plan SYSCOHADA révisé en 1 clic, importer votre propre plan comptable (CSV/Excel) ou migrer vos balances et historiques depuis un autre logiciel comptable.",
  },
  {
    q: "Comment mes données financières sont-elles sécurisées ?",
    a: "Chaque organisation est strictement isolée (architecture multi-tenant), la connexion est limitée à une session active unique par compte pour éviter les partages non autorisés, et chaque action sensible est tracée dans le journal d'audit avec l'adresse IP réelle.",
  },
];

const NAV_LINKS = [
  { id: "suites", label: "Suites" },
  { id: "demarrer", label: "Parcours" },
  { id: "conformite", label: "Conformité" },
  { id: "cabinets", label: "Cabinets" },
  { id: "tarifs", label: "Tarifs" },
  { id: "faq", label: "FAQ" },
];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF] focus-visible:ring-offset-2";

const formatFcfa = (val: number) =>
  `${val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;

export function NexeraVitrineView() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = Boolean(user);
  const workspaceHref =
    user?.isSuperAdmin && (!user?.tenantId || user.tenantId === "platform")
      ? "/platform/dashboard"
      : user?.workspace === "cabinet" || user?.tenantType === "cabinet"
        ? "/cabinet"
        : "/";
  const userDisplayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.email ||
    "Mon compte";

  const [activeSuite, setActiveSuite] = useState<SuiteKey>("compta");
  const [annualBilling, setAnnualBilling] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("suites");

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0);
      setShowBackToTop(scrollTop > 500);

      for (const item of [...NAV_LINKS].reverse()) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 140) {
          setActiveSection(item.id);
          break;
        }
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const currentSuite =
    SUITE_TABS.find((t) => t.key === activeSuite) || SUITE_TABS[0];

  return (
    <div className="min-h-screen bg-white text-[#0A2540] antialiased scroll-smooth selection:bg-[#635BFF]/20 selection:text-[#0A2540]">
      {/* Accessibilité & Compatibilité : Lien d'évitement clavier */}
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[#0A2540] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu principal
      </a>

      {/* ================================================================= */}
      {/* STICKY TOP NAVBAR + BARRE DE PROGRESSION (GUIDAGE PERMANENT)       */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="h-0.5 bg-gradient-to-r from-[#635BFF] via-[#00D4FF] to-[#FF7A59] transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link
            href="/accueil"
            className={`flex items-center gap-2.5 rounded-lg group ${FOCUS_RING}`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#635BFF] text-white font-black text-lg shadow-sm transition-transform group-hover:scale-105">
              N
            </span>
            <div>
              <span className="block text-lg font-extrabold leading-none tracking-tight text-[#0A2540]">
                NEXERA
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-slate-500">
                ERP SYSCOHADA
              </span>
            </div>
          </Link>

          <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isCurrent = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  aria-current={isCurrent ? "location" : undefined}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${FOCUS_RING} ${
                    isCurrent
                      ? "bg-[#635BFF]/10 text-[#635BFF]"
                      : "text-[#425466] hover:bg-slate-100 hover:text-[#0A2540]"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <span className="hidden lg:inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-[#0A2540]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {userDisplayName}
                </span>
                <Link
                  href={workspaceHref}
                  className={`inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                >
                  Accéder à mon espace
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/signin"
                  className={`rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0A2540] hover:bg-slate-50 transition ${FOCUS_RING}`}
                >
                  Se connecter
                </Link>
                <Link
                  href="/signup"
                  className={`inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                >
                  Créer un compte
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className={`md:hidden rounded-lg border border-slate-200 bg-white p-2 text-[#0A2540] ${FOCUS_RING}`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-6 py-4 shadow-lg md:hidden">
            <nav aria-label="Navigation mobile" className="flex flex-col gap-1 text-sm font-semibold text-[#0A2540]">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 hover:bg-slate-50"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
                {isAuthenticated ? (
                  <Link
                    href={workspaceHref}
                    className="rounded-full bg-[#635BFF] py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Accéder à mon espace ({userDisplayName})
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/signin"
                      className="rounded-full border border-slate-300 py-2.5 text-center text-sm font-semibold text-[#0A2540]"
                    >
                      Se connecter
                    </Link>
                    <Link
                      href="/signup"
                      className="rounded-full bg-[#635BFF] py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Créer mon compte gratuit
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="contenu-principal">
        {/* ================================================================= */}
        {/* HERO SECTION - CONTRASTE WCAG AAA + GRADIENT DIAGONAL STRIPE      */}
        {/* ================================================================= */}
        <section className="relative overflow-hidden bg-[#0A2540] text-white">
          {/* Dégradé diagonal signature Stripe (sans jamais couper la lisibilité du texte) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-95"
            style={{
              background:
                "radial-gradient(at 10% 15%, rgba(255,122,89,0.55) 0px, transparent 48%), radial-gradient(at 88% 12%, rgba(0,212,255,0.50) 0px, transparent 46%), radial-gradient(at 52% 48%, rgba(99,91,255,0.75) 0px, transparent 58%), linear-gradient(135deg, #0A2540 0%, #1B1F6B 52%, #0A2540 100%)",
            }}
          />

          {/* Lignes architecturales subtiles style Stripe */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-6xl border-x border-white/[0.08] grid grid-cols-4"
          >
            <div className="border-r border-white/[0.06]" />
            <div className="border-r border-white/[0.06]" />
            <div className="border-r border-white/[0.06]" />
            <div />
          </div>

          <div className="relative z-10 mx-auto max-w-6xl px-6 pt-14 pb-24 lg:pt-20 lg:pb-28">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Colonne éditoriale (haute lisibilité sur fond sombre) */}
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md border border-white/20">
                  <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
                  <span>Nouveau : Liasse officielle DGI 67 feuilles &amp; e-MECeF natif</span>
                </div>

                <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[52px] lg:leading-[1.08]">
                  L&apos;infrastructure financière et comptable pour faire croître votre entreprise.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  Comptabilité SYSCOHADA révisé, facturation e-MECeF, trésorerie, stocks,
                  immobilisations, paie RH et supervision cabinet dans une seule plateforme rapide.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  {isAuthenticated ? (
                    <Link
                      href={workspaceHref}
                      className={`inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/35 hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                    >
                      Ouvrir mon tableau de bord
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/signup"
                        className={`inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/35 hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                      >
                        Créer mon compte entreprise
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href="/signin"
                        className={`inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20 transition ${FOCUS_RING}`}
                      >
                        Accéder à mon espace
                        <ChevronRight className="h-4 w-4 text-[#00D4FF]" />
                      </Link>
                    </>
                  )}
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#00D4FF]" />
                    Conforme SYSCOHADA &amp; DGI Bénin
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#00D4FF]" />
                    Prise en main en 2 minutes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#00D4FF]" />
                    Liaison directe Expert-Comptable
                  </span>
                </div>
              </div>

              {/* Aperçu produit flottant style Stripe */}
              <div className="lg:col-span-6 relative">
                <div className="rounded-2xl bg-white p-5 sm:p-6 text-[#0A2540] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.45)] border border-white/20">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF] text-white font-bold text-xs">
                        NX
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[#0A2540]">
                          NEXERA Cockpit Exécutif
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Exercice 2026 • SYSCOHADA Système Normal
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Bilan équilibré
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                      <div className="text-[11px] font-medium text-slate-600">
                        Trésorerie nette (Classe 5)
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-[#0A2540] font-mono">
                        41 350 000 <span className="text-xs font-semibold text-slate-500">FCFA</span>
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <TrendingUp className="h-3 w-3" /> +14,8% vs N-1
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                      <div className="text-[11px] font-medium text-slate-600">
                        Chiffre d&apos;affaires HT
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-[#0A2540] font-mono">
                        86 200 000 <span className="text-xs font-semibold text-slate-500">FCFA</span>
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF]">
                        <Receipt className="h-3 w-3" /> 100% e-MECeF
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-100 bg-white p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-3">
                      <span>Flux de trésorerie mensuels</span>
                      <span className="text-[#635BFF]">Temps réel</span>
                    </div>
                    <div className="flex items-end justify-between gap-2 h-20 px-1" aria-hidden="true">
                      {[42, 58, 51, 68, 76, 63, 84, 92, 79, 96, 88, 100].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-[#635BFF] to-[#00D4FF]"
                            style={{ height: `${Math.round(h * 0.72)}px` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {[
                      {
                        tag: "OD-AMORT",
                        label: "Dotations amortissements 2026 (6813 / 2845)",
                        amount: "3 200 000 FCFA",
                        color: "bg-indigo-50 text-[#635BFF]",
                      },
                      {
                        tag: "DGI-XL",
                        label: "Liasse officielle DGI générée (67 feuilles)",
                        amount: "Prête",
                        color: "bg-emerald-50 text-emerald-700",
                      },
                      {
                        tag: "FEC-1085",
                        label: "Scellement SHA-256 & contrôle séquentiel",
                        amount: "Valide",
                        color: "bg-sky-50 text-sky-700",
                      },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${item.color}`}
                          >
                            {item.tag}
                          </span>
                          <span className="truncate font-medium text-[#0A2540]">
                            {item.label}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono font-bold text-[#0A2540] ml-2">
                          {item.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Découpe diagonale basse style Stripe */}
          <div
            aria-hidden="true"
            className="h-10 bg-slate-50"
            style={{ clipPath: "polygon(0 100%, 100% 0, 100% 100%)" }}
          />
        </section>

        {/* ================================================================= */}
        {/* COMPLIANCE & TRUST BAR (SIGNIFIANCE & CREDIBILITE)                */}
        {/* ================================================================= */}
        <section
          aria-label="Conformités réglementaires"
          className="border-b border-slate-200/80 bg-slate-50 pb-10 pt-2"
        >
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-600">
              Conçu nativement pour les normes comptables et fiscales OHADA / UEMOA
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-center">
              {[
                { title: "SYSCOHADA Révisé", desc: "Plan & états officiels" },
                { title: "DGI Bénin e-MECeF", desc: "Facturation certifiée" },
                { title: "Liasse 67 Feuilles", desc: "Excel formules actives" },
                { title: "FEC Arrêté 1085", desc: "CSV, TXT & SHA-256" },
                { title: "Normes OECCA", desc: "Audit & KYC LBC-FT" },
                { title: "Multi-Devises", desc: "FCFA / XOF par défaut" },
              ].map((b) => (
                <div
                  key={b.title}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-2xs"
                >
                  <div className="text-xs font-bold text-[#0A2540]">{b.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{b.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* MODULAR SUITES INTERACTIVE SHOWCASE (CONTROLE EXPLICITE & ARIA)   */}
        {/* ================================================================= */}
        <section id="suites" aria-labelledby="suites-heading" className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
          <div className="max-w-2xl">
            <span className="text-sm font-bold tracking-wide text-[#635BFF]">
              Suites modulaires intégrées
            </span>
            <h2
              id="suites-heading"
              className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl"
            >
              Une plateforme unifiée, du premier devis jusqu&apos;à la liasse fiscale.
            </h2>
            <p className="mt-3 text-base text-[#425466]">
              Sélectionnez un pilier ci-dessous pour découvrir comment chaque module alimente
              automatiquement votre comptabilité sans double saisie.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Suites métier NEXERA"
            className="mt-8 flex flex-wrap gap-2.5"
          >
            {SUITE_TABS.map((tab) => {
              const active = tab.key === activeSuite;
              return (
                <button
                  key={tab.key}
                  id={`tab-${tab.key}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${tab.key}`}
                  onClick={() => setActiveSuite(tab.key)}
                  className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${FOCUS_RING} ${
                    active
                      ? "bg-[#635BFF] text-white shadow-md shadow-[#635BFF]/25"
                      : "bg-slate-100 text-[#425466] hover:bg-slate-200/80 hover:text-[#0A2540]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            id={`panel-${currentSuite.key}`}
            role="tabpanel"
            aria-labelledby={`tab-${currentSuite.key}`}
            className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-9"
          >
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-block rounded-full bg-[#635BFF]/10 px-3 py-1 text-xs font-bold text-[#635BFF]">
                {currentSuite.badge}
              </span>
              <h3 className="text-2xl font-extrabold text-[#0A2540] leading-snug">
                {currentSuite.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[#425466]">
                {currentSuite.description}
              </p>
              <ul className="space-y-2.5 pt-1">
                {currentSuite.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-[#0A2540]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#635BFF]/10 text-[#635BFF]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  href="/signup"
                  className={`inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                >
                  Essayer ce module
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-white p-5 shadow-lg shadow-slate-900/6 border border-slate-200">
                <div
                  className={`h-1.5 w-full rounded-full bg-gradient-to-r ${currentSuite.accent} mb-5`}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {currentSuite.metrics.map((m, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-slate-50 p-3 border border-slate-100"
                    >
                      <div className="text-[11px] text-slate-600">{m.label}</div>
                      <div className="mt-1 text-sm font-extrabold text-[#0A2540] font-mono">
                        {m.value}
                      </div>
                      {m.trend && (
                        <div className="mt-1 text-[10px] font-semibold text-emerald-700">
                          {m.trend}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-100 overflow-hidden">
                  {currentSuite.rows.map((r, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-3 bg-white px-3.5 py-3 text-xs hover:bg-slate-50/70 transition"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] font-bold text-[#635BFF]">
                          {r.code}
                        </span>
                        <div className="truncate font-medium text-[#0A2540] mt-0.5">
                          {r.label}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-[#0A2540]">{r.value}</div>
                        <span className="inline-block mt-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* GUIDAGE : PARCOURS EN 3 ETAPES SIMPLES                            */}
        {/* ================================================================= */}
        <section
          id="demarrer"
          aria-labelledby="demarrer-heading"
          className="border-y border-slate-200/80 bg-slate-50/70 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <span className="text-sm font-bold tracking-wide text-[#635BFF]">
                Prise en main guidée
              </span>
              <h2
                id="demarrer-heading"
                className="mt-2 text-2xl font-extrabold tracking-tight text-[#0A2540] sm:text-3xl"
              >
                Opérationnel en 3 étapes claires, sans paramétrage complexe.
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Créez votre espace en 2 min",
                  desc: "Renseignez votre raison sociale, votre IFU et votre devise (FCFA par défaut). Votre plan comptable SYSCOHADA et vos journaux sont prêts immédiatement.",
                },
                {
                  step: "02",
                  title: "Facturez, gérez & automatisez",
                  desc: "Émettez vos factures e-MECeF, enregistrez vos achats, stocks, immobilisations et paies : chaque opération génère son écriture comptable équilibrée.",
                },
                {
                  step: "03",
                  title: "Exportez vos états officiels",
                  desc: "Prévisualisez puis téléchargez votre liasse officielle DGI 67 feuilles, votre FEC Arrêté 1085 ou vos rapports PDF prêts pour la DGI et votre cabinet.",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#635BFF]/10 font-mono text-sm font-extrabold text-[#635BFF]">
                    {s.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-[#0A2540]">{s.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#425466]">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* STRIPE DARK MIDNIGHT SECTION - RIGUEUR & SECURITE                 */}
        {/* ================================================================= */}
        <section
          id="conformite"
          aria-labelledby="conformite-heading"
          className="relative bg-[#0A2540] text-white py-20 lg:py-28"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <span className="text-sm font-bold tracking-wide text-[#00D4FF]">
                  Rigueur comptable &amp; sécurité bancaire
                </span>
                <h2
                  id="conformite-heading"
                  className="text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight"
                >
                  Zéro compromis sur l&apos;intégrité des chiffres, l&apos;audit et la sécurité.
                </h2>
                <p className="text-base leading-relaxed text-slate-200">
                  NEXERA applique strictement les règles d&apos;intangibilité OHADA, la piste
                  d&apos;audit avec journalisation IP, la session unique par compte et l&apos;aperçu
                  obligatoire avant tout export officiel.
                </p>

                <div className="grid grid-cols-2 gap-6 pt-3">
                  {[
                    { val: "67", label: "Feuilles Excel officielles DGI (formules natives)" },
                    { val: "18", label: "Champs FEC normés Arrêté N°1085 + SHA-256" },
                    { val: "100%", label: "Liaison bidirectionnelle inter-modules" },
                    { val: "1 clic", label: "Aperçu obligatoire avant tout export PDF/Excel" },
                  ].map((stat, i) => (
                    <div key={i} className="border-l-2 border-[#00D4FF] pl-4">
                      <div className="text-2xl font-extrabold text-white font-mono">
                        {stat.val}
                      </div>
                      <div className="mt-1 text-xs text-slate-300">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl bg-[#0D2E4E] border border-white/10 shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-xs text-slate-300 bg-[#081D33]">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      <span className="ml-2 font-mono text-[11px] text-slate-300">
                        nexera-syscohada-engine.json
                      </span>
                    </div>
                    <span className="rounded bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] text-[#00D4FF]">
                      CONTRÔLE LIVE
                    </span>
                  </div>
                  <pre className="p-5 text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto">
{`{
  "referentiel": "SYSCOHADA_REVISE_AUDCIF",
  "exercice": 2026,
  "bilan": {
    "totalActif": 148450000,
    "totalPassif": 148450000,
    "equilibre": true,
    "reportANouveauAuto": "121 / 129"
  },
  "exports": {
    "liasseDGI": "Modele_DGI_67_Feuilles.xlsx",
    "fecArrete1085": ["CSV", "TXT_TAB", "TXT_PIPE"],
    "apercuObligatoire": true
  },
  "securite": {
    "sessionUnique": true,
    "journalAuditIp": "ACTIF"
  }
}`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* ENTREPRISES VS CABINETS (ADAPTABILITE PAR PROFIL)                 */}
        {/* ================================================================= */}
        <section id="cabinets" aria-labelledby="cabinets-heading" className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-sm font-bold tracking-wide text-[#635BFF]">
              Adapté à chaque métier
            </span>
            <h2
              id="cabinets-heading"
              className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl"
            >
              Deux espaces dédiés, une synchronisation en temps réel.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs hover:shadow-md transition">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#635BFF]/10 text-[#635BFF]">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-xl font-extrabold text-[#0A2540]">
                Espace Entreprise (PME &amp; ETI)
              </h3>
              <p className="mt-2 text-sm text-[#425466]">
                Pilotez vos ventes, achats, stocks, immobilisations, paie et comptabilité au
                quotidien avec une visibilité immédiate sur votre trésorerie.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs font-medium text-[#0A2540]">
                {[
                  { icon: Receipt, label: "Facturation & e-MECeF" },
                  { icon: Wallet, label: "Trésorerie & Banques" },
                  { icon: Package, label: "Stocks & Achats" },
                  { icon: Landmark, label: "Immobilisations" },
                  { icon: Users, label: "RH & Paie CNSS" },
                  { icon: FileSpreadsheet, label: "États DGI 67 feuilles" },
                ].map((it, idx) => (
                  <div key={idx} className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5">
                    <it.icon className="h-4 w-4 text-[#635BFF] shrink-0" />
                    <span>{it.label}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <Link
                  href={isAuthenticated ? workspaceHref : "/signup?type=company"}
                  className={`inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                >
                  {isAuthenticated ? "Ouvrir mon espace Entreprise" : "Créer mon espace Entreprise"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-[#635BFF]/30 bg-gradient-to-br from-[#635BFF]/[0.04] to-[#00D4FF]/[0.05] p-7 shadow-xs hover:shadow-md transition">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A2540] text-[#00D4FF]">
                <Calculator className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-xl font-extrabold text-[#0A2540]">
                Espace Cabinet &amp; Expert-Comptable
              </h3>
              <p className="mt-2 text-sm text-[#425466]">
                Collaborez en direct avec vos clients sans échange de fichiers. Révisez, auditez,
                consolidez et émettez vos attestations depuis une console centralisée.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs font-medium text-[#0A2540]">
                {[
                  { icon: Layers, label: "Multi-dossiers clients" },
                  { icon: ShieldCheck, label: "Moteur Audit OHADA" },
                  { icon: BarChart3, label: "Plaquette SIG & Ratios" },
                  { icon: BookOpen, label: "Feuilles maîtresses" },
                  { icon: Lock, label: "Registre KYC / LBC-FT" },
                  { icon: Globe2, label: "Consolidation groupe" },
                ].map((it, idx) => (
                  <div key={idx} className="flex items-center gap-2 rounded-lg bg-white p-2.5 border border-slate-200/70">
                    <it.icon className="h-4 w-4 text-[#635BFF] shrink-0" />
                    <span>{it.label}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <Link
                  href={isAuthenticated ? workspaceHref : "/signup?type=cabinet"}
                  className={`inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] transition ${FOCUS_RING}`}
                >
                  {isAuthenticated ? "Ouvrir mon espace Cabinet" : "Ouvrir un espace Cabinet"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* TARIFS EN FCFA (CONTROLE EXPLICITE MENSUEL / ANNUEL)              */}
        {/* ================================================================= */}
        <section
          id="tarifs"
          aria-labelledby="tarifs-heading"
          className="border-t border-slate-200/80 bg-slate-50/70 py-16 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col items-center text-center">
              <span className="text-sm font-bold tracking-wide text-[#635BFF]">
                Tarification transparente
              </span>
              <h2
                id="tarifs-heading"
                className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl"
              >
                Des formules claires en FCFA, sans frais cachés.
              </h2>

              <div
                role="group"
                aria-label="Périodicité de facturation"
                className="mt-6 inline-flex items-center rounded-full border border-slate-200 bg-white p-1 shadow-2xs"
              >
                <button
                  type="button"
                  aria-pressed={!annualBilling}
                  onClick={() => setAnnualBilling(false)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${FOCUS_RING} ${
                    !annualBilling ? "bg-[#0A2540] text-white" : "text-slate-600 hover:text-[#0A2540]"
                  }`}
                >
                  Mensuel
                </button>
                <button
                  type="button"
                  aria-pressed={annualBilling}
                  onClick={() => setAnnualBilling(true)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${FOCUS_RING} ${
                    annualBilling ? "bg-[#0A2540] text-white" : "text-slate-600 hover:text-[#0A2540]"
                  }`}
                >
                  Annuel <span className="ml-1 text-[#00D4FF]">-20%</span>
                </button>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {PRICING_PLANS.map((plan) => {
                const price = annualBilling ? plan.annual : plan.monthly;
                const annualSavings = (plan.monthly - plan.annual) * 12;
                return (
                  <div
                    key={plan.name}
                    className={`flex flex-col justify-between rounded-2xl p-7 transition ${
                      plan.highlighted
                        ? "bg-[#0A2540] text-white shadow-xl ring-2 ring-[#635BFF]"
                        : "bg-white text-[#0A2540] border border-slate-200 shadow-2xs"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-extrabold">{plan.name}</h3>
                        {plan.badge && (
                          <span className="rounded-full bg-[#635BFF] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            {plan.badge}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-2 text-xs leading-relaxed ${
                          plan.highlighted ? "text-slate-300" : "text-slate-600"
                        }`}
                      >
                        {plan.tagline}
                      </p>

                      <div className="mt-5 flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold font-mono tracking-tight">
                          {formatFcfa(price)}
                        </span>
                        <span
                          className={`text-xs ${
                            plan.highlighted ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          / mois
                        </span>
                      </div>
                      {annualBilling && (
                        <div
                          className={`mt-1 text-[11px] font-semibold ${
                            plan.highlighted ? "text-[#00D4FF]" : "text-emerald-700"
                          }`}
                        >
                          Économisez {formatFcfa(annualSavings)} / an
                        </div>
                      )}

                      <ul className="mt-5 space-y-2.5 text-xs">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check
                              className={`h-4 w-4 shrink-0 mt-0.5 ${
                                plan.highlighted ? "text-[#00D4FF]" : "text-[#635BFF]"
                              }`}
                            />
                            <span className={plan.highlighted ? "text-slate-100" : "text-slate-700"}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7">
                      <Link
                        href={isAuthenticated ? workspaceHref : plan.href}
                        className={`flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition ${FOCUS_RING} ${
                          plan.highlighted
                            ? "bg-[#635BFF] text-white hover:bg-[#5248FF]"
                            : "bg-[#635BFF] text-white hover:bg-[#5248FF]"
                        }`}
                      >
                        {isAuthenticated ? "Accéder à mon espace" : plan.cta}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* FAQ INTERACTIVE (DIVULGATION PROGRESSIVE / CHARGE DE TRAVAIL)     */}
        {/* ================================================================= */}
        <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-4xl px-6 py-16 lg:py-20">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold tracking-wide text-[#635BFF]">
              <HelpCircle className="h-4 w-4" />
              Questions fréquentes
            </span>
            <h2
              id="faq-heading"
              className="mt-2 text-2xl font-extrabold tracking-tight text-[#0A2540] sm:text-3xl"
            >
              Tout ce qu&apos;il faut savoir avant de démarrer
            </h2>
          </div>

          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className={`flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-bold text-[#0A2540] hover:bg-slate-50 transition ${FOCUS_RING}`}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#635BFF] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-sm leading-relaxed text-[#425466]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================= */}
        {/* FINAL CTA BANNER                                                  */}
        {/* ================================================================= */}
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="relative overflow-hidden rounded-2xl bg-[#0A2540] px-8 py-12 text-white sm:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#635BFF]/40 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#00D4FF]/25 blur-3xl"
            />
            <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Prêt à moderniser votre gestion financière ?
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-200">
                  Créez votre espace NEXERA en quelques secondes et découvrez la comptabilité
                  SYSCOHADA nouvelle génération.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {isAuthenticated ? (
                  <Link
                    href={workspaceHref}
                    className={`inline-flex items-center gap-2 rounded-full bg-[#00D4FF] px-6 py-3.5 text-sm font-bold text-[#0A2540] hover:bg-[#38E1FF] transition ${FOCUS_RING}`}
                  >
                    Accéder à mon tableau de bord
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/signup"
                      className={`inline-flex items-center gap-2 rounded-full bg-[#00D4FF] px-6 py-3.5 text-sm font-bold text-[#0A2540] hover:bg-[#38E1FF] transition ${FOCUS_RING}`}
                    >
                      Créer mon compte maintenant
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/signin"
                      className={`inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition ${FOCUS_RING}`}
                    >
                      Se connecter
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================================================================= */}
      {/* FOOTER STRUCTURE                                                  */}
      {/* ================================================================= */}
      <footer className="border-t border-slate-200 bg-white py-12 text-xs text-slate-600">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
            <div className="col-span-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF] text-white font-black text-sm">
                  N
                </span>
                <span className="text-lg font-extrabold tracking-tight text-[#0A2540]">
                  NEXERA
                </span>
              </div>
              <p className="mt-3 max-w-xs leading-relaxed text-slate-500">
                Plateforme ERP, Comptabilité SYSCOHADA Révisé, Fiscalité DGI et Suite Cabinet
                conçue pour les entreprises et experts-comptables de l&apos;espace OHADA.
              </p>
              <p className="mt-4 text-[11px] text-slate-500">
                © {new Date().getFullYear()} NEXERA ERP. Tous droits réservés.
              </p>
            </div>

            <div>
              <div className="font-bold text-[#0A2540] mb-3">Suites</div>
              <ul className="space-y-2">
                <li><a href="#suites" className="hover:text-[#635BFF]">Comptabilité SYSCOHADA</a></li>
                <li><a href="#suites" className="hover:text-[#635BFF]">Facturation &amp; e-MECeF</a></li>
                <li><a href="#suites" className="hover:text-[#635BFF]">Achats &amp; Stocks</a></li>
                <li><a href="#suites" className="hover:text-[#635BFF]">Immobilisations &amp; Paie</a></li>
              </ul>
            </div>

            <div>
              <div className="font-bold text-[#0A2540] mb-3">Conformité</div>
              <ul className="space-y-2">
                <li><a href="#conformite" className="hover:text-[#635BFF]">Liasse DGI 67 feuilles</a></li>
                <li><a href="#conformite" className="hover:text-[#635BFF]">Export FEC Arrêté 1085</a></li>
                <li><a href="#cabinets" className="hover:text-[#635BFF]">Audit OHADA &amp; OECCA</a></li>
                <li><a href="#faq" className="hover:text-[#635BFF]">Questions fréquentes</a></li>
              </ul>
            </div>

            <div>
              <div className="font-bold text-[#0A2540] mb-3">Accès rapide</div>
              <ul className="space-y-2">
                {isAuthenticated ? (
                  <li>
                    <Link href={workspaceHref} className="hover:text-[#635BFF]">
                      Mon tableau de bord
                    </Link>
                  </li>
                ) : (
                  <>
                    <li><Link href="/signin" className="hover:text-[#635BFF]">Connexion</Link></li>
                    <li><Link href="/signup" className="hover:text-[#635BFF]">Créer un compte</Link></li>
                  </>
                )}
                <li><a href="#tarifs" className="hover:text-[#635BFF]">Tarifs FCFA</a></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {/* Bouton Retour en haut (Guidage & Contrôle explicite) */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Revenir en haut de la page"
          className={`fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0A2540] text-white shadow-lg hover:bg-[#635BFF] transition ${FOCUS_RING}`}
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
