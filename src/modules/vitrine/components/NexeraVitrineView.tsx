"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  Globe2,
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
    label: "Comptabilité & États Financiers",
    headline: "De la saisie d'écriture à la liasse officielle DGI 67 feuilles, sans ressaisie.",
    description:
      "Plan comptable OHADA complet, journaux auxiliaires, lettrage, rapprochement bancaire, à-nouveaux automatiques (121/129) et export Excel officiel DGI avec formules natives intactes.",
    bullets: [
      "Export Excel officiel DGI (67 feuilles Système Normal & 9 feuilles SMT)",
      "Export FEC conforme Arrêté N°1085 (CSV, TXT tabulé, TXT pipe + SHA-256)",
      "Contrôle d'équilibre temps réel (Actif = Passif) et aperçu PDF avant export",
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
    label: "Achats, Stocks, Immos & Paie RH",
    headline: "Unifiez toute votre chaîne opérationnelle au cœur de votre comptabilité.",
    description:
      "Chaque réception fournisseur, mouvement de stock CMUP, dotation aux amortissements ou bulletin de paie génère automatiquement son écriture comptable équilibrée.",
    bullets: [
      "Achats fournisseurs avec calcul TVA/AIB et imputation 401/60x automatique",
      "Stocks multi-entrepôts, valorisation CMUP et inventaires physiques",
      "Registre des immobilisations : acquisition 2x, dotations 681/28x et cessions 3D",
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
      "Conçu pour les cabinets d'expertise comptable OHADA : mandats clients, feuilles maîtresses, moteur d'audit OHADA, plaquette SIG, registre KYC/LBC-FT et facturation d'honoraires.",
    bullets: [
      "Bascule instantanée sur n'importe quel dossier client avec traçabilité complète",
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
    cta: "Démarrer gratuitement",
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
    cta: "Essayer Business",
    highlighted: true,
    badge: "Le plus populaire",
    features: [
      "Tout Starter PME + États Financiers DGI (67 feuilles)",
      "Achats fournisseurs, Stocks CMUP & Immobilisations",
      "RH, Paie complète, CNSS/IPTS & Note 27B",
      "Comptabilité analytique, budgets & rapprochement bancaire",
      "Liaison directe avec votre Cabinet Expert-Comptable",
      "Utilisateurs illimités & RBAC granulaire",
    ],
  },
  {
    name: "Cabinet Expert",
    tagline: "Pour les cabinets d'expertise comptable et commissaires aux comptes.",
    monthly: 149000,
    annual: 119000,
    cta: "Ouvrir un espace Cabinet",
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

const formatFcfa = (val: number) =>
  `${val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;

export function NexeraVitrineView() {
  const [activeSuite, setActiveSuite] = useState<SuiteKey>("compta");
  const [annualBilling, setAnnualBilling] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentSuite =
    SUITE_TABS.find((t) => t.key === activeSuite) || SUITE_TABS[0];

  return (
    <div className="min-h-screen bg-white text-[#0A2540] antialiased selection:bg-[#635BFF]/20 selection:text-[#0A2540]">
      {/* ================================================================= */}
      {/* HERO SECTION WITH SIGNATURE STRIPE DIAGONAL MESH GRADIENT          */}
      {/* ================================================================= */}
      <div className="relative overflow-hidden">
        {/* Stripe-style angled vibrant gradient backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[620px] sm:h-[680px] -z-0"
          style={{
            clipPath: "polygon(0 0, 100% 0, 100% 62%, 0 92%)",
            background:
              "radial-gradient(at 14% 18%, #FF7A59 0px, transparent 52%), radial-gradient(at 84% 14%, #00D4FF 0px, transparent 50%), radial-gradient(at 52% 42%, #635BFF 0px, transparent 58%), radial-gradient(at 24% 82%, #7A73FF 0px, transparent 55%), linear-gradient(125deg, #4338CA 0%, #635BFF 45%, #0EA5E9 100%)",
          }}
        />

        {/* Subtle Stripe vertical structural grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-6xl border-x border-slate-900/[0.06] grid grid-cols-4"
        >
          <div className="border-r border-slate-900/[0.05]" />
          <div className="border-r border-slate-900/[0.05]" />
          <div className="border-r border-slate-900/[0.05]" />
          <div />
        </div>

        {/* Sticky / Transparent Top Navbar */}
        <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/accueil" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#635BFF] font-black text-lg shadow-md shadow-indigo-950/15 transition-transform group-hover:scale-105">
              N
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              NEXERA
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-white/90">
            <a href="#suites" className="hover:text-white transition">
              Suites
            </a>
            <a href="#conformite" className="hover:text-white transition">
              Conformité OHADA
            </a>
            <a href="#cabinets" className="hover:text-white transition">
              Cabinets
            </a>
            <a href="#tarifs" className="hover:text-white transition">
              Tarifs
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/signin"
              className="rounded-full px-4 py-2 text-sm font-semibold text-white/95 hover:bg-white/15 transition"
            >
              Se connecter
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A2540] shadow-md shadow-indigo-950/15 hover:bg-slate-50 transition"
            >
              Démarrer
              <ChevronRight className="h-4 w-4 text-[#635BFF]" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden rounded-lg bg-white/15 p-2 text-white backdrop-blur-xs"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="relative z-30 mx-4 mb-4 rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-semibold text-[#0A2540]">
              <a href="#suites" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Suites métier
              </a>
              <a href="#conformite" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Conformité OHADA &amp; DGI
              </a>
              <a href="#cabinets" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Espace Cabinets
              </a>
              <a href="#tarifs" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Tarifs en FCFA
              </a>
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
                <Link
                  href="/signin"
                  className="rounded-xl border border-slate-300 py-2.5 text-center text-sm font-semibold text-[#0A2540]"
                >
                  Se connecter
                </Link>
                <Link
                  href="/signup"
                  className="rounded-xl bg-[#635BFF] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Créer mon espace gratuit
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Hero Main Content */}
        <section className="relative z-10 mx-auto max-w-6xl px-6 pt-10 pb-20 lg:pt-16 lg:pb-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-950/25 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md border border-white/20">
                <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
                <span>Nouveau : Export officiel DGI 67 feuilles &amp; e-MECeF natif</span>
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#0A2540] sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
                <span className="text-white drop-shadow-xs">
                  L&apos;infrastructure financière et comptable
                </span>{" "}
                <span className="text-[#0A2540] bg-white/90 px-2 rounded-lg box-decoration-clone">
                  pour faire croître votre entreprise.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#425466] sm:text-lg bg-white/85 backdrop-blur-xs rounded-xl p-4 shadow-xs border border-slate-200/70">
                NEXERA réunit comptabilité SYSCOHADA révisé, facturation normalisée e-MECeF,
                trésorerie, stocks, immobilisations, paie RH et supervision cabinet dans une seule
                plateforme ultra-rapide.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A2540] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 hover:bg-[#16365A] transition"
                >
                  Créer mon compte entreprise
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signin"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0A2540] border border-slate-300 shadow-xs hover:bg-slate-50 transition"
                >
                  Accéder à mon espace
                  <ChevronRight className="h-4 w-4 text-[#635BFF]" />
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#425466]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#00A870]" />
                  Conforme SYSCOHADA &amp; DGI Bénin
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#00A870]" />
                  Mise en route en 2 minutes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#00A870]" />
                  Connexion directe Expert-Comptable
                </span>
              </div>
            </div>

            {/* Right Stripe-style Floating Layered Product UI Mockup */}
            <div className="lg:col-span-6 relative">
              {/* Main Executive Card */}
              <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-[0_30px_60px_-15px_rgba(10,37,64,0.28)] border border-slate-200/90">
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
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Bilan équilibré
                  </span>
                </div>

                {/* Live-style KPI Row */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                    <div className="text-[11px] font-medium text-slate-500">
                      Trésorerie nette (Classe 5)
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#0A2540] font-mono">
                      41 350 000 <span className="text-xs font-semibold text-slate-500">FCFA</span>
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                      <TrendingUp className="h-3 w-3" /> +14,8% vs N-1
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                    <div className="text-[11px] font-medium text-slate-500">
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

                {/* Mini Sparkline Bar Visualization */}
                <div className="mt-4 rounded-xl border border-slate-100 bg-white p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-3">
                    <span>Flux de trésorerie mensuels (Encaissements vs Décaissements)</span>
                    <span className="text-[#635BFF]">Temps réel</span>
                  </div>
                  <div className="flex items-end justify-between gap-2 h-20 px-1">
                    {[42, 58, 51, 68, 76, 63, 84, 92, 79, 96, 88, 100].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-[#635BFF] to-[#00D4FF] transition-all"
                          style={{ height: `${Math.round(h * 0.72)}px` }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Accounting Feed */}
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

              {/* Floating Secondary Badge Card (Stripe depth effect) */}
              <div className="hidden sm:flex items-center gap-3 rounded-xl bg-[#0A2540] px-4 py-3 text-white shadow-xl border border-white/10 absolute -bottom-6 -left-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00D4FF]/20 text-[#00D4FF]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold">Audit OHADA automatique</div>
                  <div className="text-[11px] text-slate-300">
                    Zéro écart Actif/Passif • Session unique sécurisée
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* COMPLIANCE & TRUST BAR                                             */}
      {/* ================================================================= */}
      <section className="border-y border-slate-200/80 bg-slate-50/70 py-8">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-500">
            Conçu nativement pour les exigences réglementaires et fiscales de l&apos;espace OHADA
          </p>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 items-center text-center">
            {[
              "SYSCOHADA Révisé",
              "DGI Bénin e-MECeF",
              "Liasse 67 Feuilles",
              "FEC Arrêté 1085",
              "Normes OECCA",
              "Multi-Devises FCFA",
            ].map((badge) => (
              <div
                key={badge}
                className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-xs font-bold text-[#0A2540] shadow-2xs"
              >
                {badge}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* MODULAR SUITES INTERACTIVE SHOWCASE (STRIPE STYLE)                 */}
      {/* ================================================================= */}
      <section id="suites" className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
        <div className="max-w-2xl">
          <span className="text-sm font-bold tracking-wide text-[#635BFF]">
            Suites modulaires intégrées
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl">
            Une plateforme unifiée, du premier devis jusqu&apos;au dépôt de la liasse fiscale.
          </h2>
          <p className="mt-4 text-base text-[#425466]">
            Fini les fichiers Excel dispersés et les doubles saisies. Chaque module de NEXERA
            dialogue en temps réel avec la comptabilité générale et analytique.
          </p>
        </div>

        {/* Interactive Suite Tabs */}
        <div className="mt-10 flex flex-wrap gap-2.5">
          {SUITE_TABS.map((tab) => {
            const active = tab.key === activeSuite;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSuite(tab.key)}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#0A2540] text-white shadow-md shadow-slate-900/15"
                    : "bg-slate-100 text-[#425466] hover:bg-slate-200/80"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Suite Panel */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-3xl border border-slate-200 bg-slate-50/60 p-6 sm:p-10">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block rounded-full bg-[#635BFF]/10 px-3 py-1 text-xs font-bold text-[#635BFF]">
              {currentSuite.badge}
            </span>
            <h3 className="text-2xl font-extrabold text-[#0A2540] leading-snug">
              {currentSuite.headline}
            </h3>
            <p className="text-sm leading-relaxed text-[#425466]">
              {currentSuite.description}
            </p>
            <ul className="space-y-2.5">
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
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#635BFF] hover:text-[#4F46E5] transition"
              >
                Tester ce module gratuitement
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Interactive Live Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-white p-5 shadow-xl shadow-slate-900/8 border border-slate-200">
              <div
                className={`h-1.5 w-full rounded-full bg-gradient-to-r ${currentSuite.accent} mb-5`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {currentSuite.metrics.map((m, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-slate-50 p-3 border border-slate-100"
                  >
                    <div className="text-[11px] text-slate-500">{m.label}</div>
                    <div className="mt-1 text-sm font-extrabold text-[#0A2540] font-mono">
                      {m.value}
                    </div>
                    {m.trend && (
                      <div className="mt-1 text-[10px] font-semibold text-emerald-600">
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
      {/* STRIPE DARK MIDNIGHT SECTION - RIGUEUR TECHNIQUE & OHADA           */}
      {/* ================================================================= */}
      <section
        id="conformite"
        className="relative bg-[#0A2540] text-white py-24 lg:py-32"
        style={{
          clipPath: "polygon(0 4%, 100% 0, 100% 96%, 0 100%)",
        }}
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-sm font-bold tracking-wide text-[#00D4FF]">
                Conçu pour la rigueur comptable et fiscale
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight">
                Zéro compromis sur l&apos;intégrité des chiffres, l&apos;audit et la sécurité.
              </h2>
              <p className="text-base leading-relaxed text-slate-300">
                NEXERA applique strictement les règles d&apos;intangibilité OHADA, la piste d&apos;audit
                avec journalisation IP complète, la session unique par compte et les contrôles
                automatiques avant chaque export officiel.
              </p>

              <div className="grid grid-cols-2 gap-6 pt-4">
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

            {/* Stripe-style Dark Code / Audit Engine Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#0D2E4E] border border-white/10 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-xs text-slate-300 bg-[#081D33]">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 font-mono text-[11px] text-slate-400">
                      nexera-syscohada-engine.json
                    </span>
                  </div>
                  <span className="rounded bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] text-[#00D4FF]">
                    LIVE ENGINE
                  </span>
                </div>
                <pre className="p-5 text-xs leading-relaxed font-mono text-slate-200 overflow-x-auto">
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
    "empreinteSha256": "e3b0c44298fc1c149afbf4c8996fb924..."
  },
  "securite": {
    "sessionUnique": true,
    "auditIpTraçabilite": "ACTIF"
  }
}`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* ENTREPRISES VS CABINETS SPLIT SECTION                              */}
      {/* ================================================================= */}
      <section id="cabinets" className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-sm font-bold tracking-wide text-[#635BFF]">
            Deux espaces, une synchronisation parfaite
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl">
            Pensé autant pour les dirigeants d&apos;entreprise que pour les experts-comptables.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Entreprise Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm hover:shadow-lg transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#635BFF]/10 text-[#635BFF]">
              <Building2 className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold text-[#0A2540]">
              Espace Entreprise
            </h3>
            <p className="mt-2 text-sm text-[#425466]">
              Pilotez vos ventes, vos achats, votre stock, vos immobilisations, votre paie et votre
              comptabilité au quotidien avec une visibilité immédiate sur votre trésorerie.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-medium text-[#0A2540]">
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
            <div className="mt-7">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#0A2540] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365A] transition"
              >
                Créer mon espace Entreprise
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Cabinet Card */}
          <div className="rounded-3xl border border-[#635BFF]/30 bg-gradient-to-br from-[#635BFF]/[0.04] to-[#00D4FF]/[0.05] p-8 shadow-sm hover:shadow-lg transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A2540] text-[#00D4FF]">
              <Calculator className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold text-[#0A2540]">
              Espace Cabinet &amp; Expert-Comptable
            </h3>
            <p className="mt-2 text-sm text-[#425466]">
              Collaborez en direct avec vos clients sans envoyer de fichiers par email. Révisez,
              auditez, consolidez et émettez vos attestations depuis une console centralisée.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-medium text-[#0A2540]">
              {[
                { icon: Layers, label: "Multi-dossiers clients" },
                { icon: ShieldCheck, label: "Moteur Audit OHADA" },
                { icon: BarChart3, label: "Plaquette SIG & Ratios" },
                { icon: BookOpen, label: "Feuilles maîtresses" },
                { icon: Lock, label: "Registre KYC / LBC-FT" },
                { icon: Globe2, label: "Consolidation groupe" },
              ].map((it, idx) => (
                <div key={idx} className="flex items-center gap-2 rounded-lg bg-white/90 p-2.5 border border-slate-200/70">
                  <it.icon className="h-4 w-4 text-[#635BFF] shrink-0" />
                  <span>{it.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-7">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] transition shadow-md shadow-[#635BFF]/20"
              >
                Ouvrir un espace Cabinet
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* TRANSPARENT PRICING SECTION (FCFA)                                 */}
      {/* ================================================================= */}
      <section id="tarifs" className="border-t border-slate-200/80 bg-slate-50/70 py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-center text-center">
            <span className="text-sm font-bold tracking-wide text-[#635BFF]">
              Tarification transparente
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl">
              Des formules claires en FCFA, adaptées à votre croissance.
            </h2>

            {/* Monthly / Annual Toggle */}
            <div className="mt-7 inline-flex items-center rounded-full border border-slate-200 bg-white p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  !annualBilling ? "bg-[#0A2540] text-white" : "text-slate-600"
                }`}
              >
                Mensuel
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  annualBilling ? "bg-[#0A2540] text-white" : "text-slate-600"
                }`}
              >
                Annuel <span className="ml-1 text-[#00D4FF]">-20%</span>
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_PLANS.map((plan) => {
              const price = annualBilling ? plan.annual : plan.monthly;
              return (
                <div
                  key={plan.name}
                  className={`flex flex-col justify-between rounded-3xl p-7 transition ${
                    plan.highlighted
                      ? "bg-[#0A2540] text-white shadow-2xl shadow-slate-900/20 ring-2 ring-[#635BFF]"
                      : "bg-white text-[#0A2540] border border-slate-200 shadow-xs"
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
                        plan.highlighted ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {plan.tagline}
                    </p>

                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold font-mono tracking-tight">
                        {formatFcfa(price)}
                      </span>
                      <span
                        className={`text-xs ${
                          plan.highlighted ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        / mois
                      </span>
                    </div>

                    <ul className="mt-6 space-y-2.5 text-xs">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check
                            className={`h-4 w-4 shrink-0 mt-0.5 ${
                              plan.highlighted ? "text-[#00D4FF]" : "text-[#635BFF]"
                            }`}
                          />
                          <span className={plan.highlighted ? "text-slate-200" : "text-slate-700"}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8">
                    <Link
                      href="/signup"
                      className={`flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition ${
                        plan.highlighted
                          ? "bg-[#635BFF] text-white hover:bg-[#5248FF]"
                          : "bg-[#0A2540] text-white hover:bg-[#16365A]"
                      }`}
                    >
                      {plan.cta}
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
      {/* FINAL CTA BANNER                                                   */}
      {/* ================================================================= */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="relative overflow-hidden rounded-3xl bg-[#0A2540] px-8 py-14 text-white sm:px-14">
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
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Prêt à moderniser votre gestion financière ?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300">
                Créez votre espace NEXERA en quelques secondes et découvrez la comptabilité
                SYSCOHADA nouvelle génération.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#00D4FF] px-6 py-3.5 text-sm font-bold text-[#0A2540] hover:bg-[#38E1FF] transition"
              >
                Créer mon compte maintenant
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signin"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/15 transition"
              >
                Se connecter
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* STRIPE-STYLE STRUCTURED FOOTER                                     */}
      {/* ================================================================= */}
      <footer className="border-t border-slate-200 bg-white py-14 text-xs text-slate-600">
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
                conçue pour les entreprises ambitieuses d&apos;Afrique de l&apos;Ouest.
              </p>
              <p className="mt-4 text-[11px] text-slate-400">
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
                <li><a href="#cabinets" className="hover:text-[#635BFF]">Registre KYC / LBC-FT</a></li>
              </ul>
            </div>

            <div>
              <div className="font-bold text-[#0A2540] mb-3">Accès rapide</div>
              <ul className="space-y-2">
                <li><Link href="/signin" className="hover:text-[#635BFF]">Connexion</Link></li>
                <li><Link href="/signup" className="hover:text-[#635BFF]">Créer un compte</Link></li>
                <li><a href="#tarifs" className="hover:text-[#635BFF]">Tarifs FCFA</a></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
