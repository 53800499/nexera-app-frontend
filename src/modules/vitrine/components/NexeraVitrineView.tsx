"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  Activity,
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
  Play,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";

type SuiteKey = "compta" | "commercial" | "operations" | "cabinet";
type HeroPeriod = "mois" | "trimestre" | "exercice";
type EngineTab = "bilan" | "dgi" | "fec";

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

const HERO_PERIOD_DATA: Record<
  HeroPeriod,
  {
    label: string;
    treasury: string;
    treasuryDelta: string;
    revenue: string;
    revenueBadge: string;
    bars: Array<{ month: string; height: number; amount: string }>;
  }
> = {
  mois: {
    label: "Décembre 2026",
    treasury: "41 350 000",
    treasuryDelta: "+9,4% vs nov.",
    revenue: "9 840 000",
    revenueBadge: "42 factures e-MECeF",
    bars: [
      { month: "S1", height: 52, amount: "2,1 M" },
      { month: "S2", height: 68, amount: "2,8 M" },
      { month: "S3", height: 61, amount: "2,4 M" },
      { month: "S4", height: 79, amount: "3,2 M" },
      { month: "S5", height: 72, amount: "2,9 M" },
      { month: "S6", height: 85, amount: "3,6 M" },
      { month: "S7", height: 76, amount: "3,1 M" },
      { month: "S8", height: 92, amount: "4,0 M" },
      { month: "S9", height: 83, amount: "3,5 M" },
      { month: "S10", height: 96, amount: "4,2 M" },
      { month: "S11", height: 90, amount: "3,9 M" },
      { month: "S12", height: 100, amount: "4,5 M" },
    ],
  },
  trimestre: {
    label: "T4 2026 (Oct - Déc)",
    treasury: "41 350 000",
    treasuryDelta: "+12,6% vs T3",
    revenue: "27 450 000",
    revenueBadge: "128 factures e-MECeF",
    bars: [
      { month: "O1", height: 48, amount: "6,2 M" },
      { month: "O2", height: 60, amount: "7,4 M" },
      { month: "O3", height: 55, amount: "6,9 M" },
      { month: "O4", height: 72, amount: "8,5 M" },
      { month: "N1", height: 70, amount: "8,1 M" },
      { month: "N2", height: 82, amount: "9,4 M" },
      { month: "N3", height: 78, amount: "8,9 M" },
      { month: "N4", height: 88, amount: "10,1 M" },
      { month: "D1", height: 84, amount: "9,8 M" },
      { month: "D2", height: 94, amount: "11,0 M" },
      { month: "D3", height: 91, amount: "10,6 M" },
      { month: "D4", height: 100, amount: "11,9 M" },
    ],
  },
  exercice: {
    label: "Exercice 2026 • SYSCOHADA",
    treasury: "41 350 000",
    treasuryDelta: "+14,8% vs N-1",
    revenue: "86 200 000",
    revenueBadge: "100% e-MECeF",
    bars: [
      { month: "Jan", height: 42, amount: "5,1 M" },
      { month: "Fév", height: 58, amount: "6,4 M" },
      { month: "Mar", height: 51, amount: "5,9 M" },
      { month: "Avr", height: 68, amount: "7,2 M" },
      { month: "Mai", height: 76, amount: "8,0 M" },
      { month: "Juin", height: 63, amount: "6,8 M" },
      { month: "Juil", height: 84, amount: "8,9 M" },
      { month: "Août", height: 92, amount: "9,5 M" },
      { month: "Sept", height: 79, amount: "8,2 M" },
      { month: "Oct", height: 96, amount: "10,1 M" },
      { month: "Nov", height: 88, amount: "9,3 M" },
      { month: "Déc", height: 100, amount: "10,8 M" },
    ],
  },
};

const LIVE_HERO_EVENTS = [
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
  {
    tag: "e-MECeF",
    label: "Facture FAC-2026-0412 certifiée DGI Bénin",
    amount: "+8 450 000 FCFA",
    color: "bg-amber-50 text-amber-700",
  },
];

const ENGINE_SNIPPETS: Record<EngineTab, { file: string; badge: string; code: string }> = {
  bilan: {
    file: "nexera-syscohada-bilan.json",
    badge: "ÉQUILIBRE LIVE",
    code: `{
  "referentiel": "SYSCOHADA_REVISE_AUDCIF",
  "exercice": 2026,
  "bilan": {
    "totalActifNet": 148450000,
    "totalPassif": 148450000,
    "ecart": 0,
    "equilibre": true,
    "reportANouveauAuto": "121 / 129"
  },
  "securite": {
    "sessionUnique": true,
    "journalAuditIp": "ACTIF"
  }
}`,
  },
  dgi: {
    file: "liasse-dgi-67-feuilles.json",
    badge: "67 FEUILLES",
    code: `{
  "modele": "Modele_DGI_Systeme_Normal.xlsx",
  "feuillesGenerees": 67,
  "formulesNativesExcel": "100% PRESERVEES",
  "onglets": [
    "GARDE", "FICHE R1..R4", "BILAN",
    "COMPTE_DE_RESULTAT", "TFT", "NOTE 1..35"
  ],
  "apercuObligatoireAvantExport": true,
  "devise": "XOF (FCFA)"
}`,
  },
  fec: {
    file: "fec-arrete-1085.json",
    badge: "SHA-256 OK",
    code: `{
  "norme": "Arrete_N1085_MEF_DGI_DLC",
  "formats": ["CSV", "TXT_TAB", "TXT_PIPE"],
  "champsNormes": 18,
  "lignesControlees": 4812,
  "sequenceContinue": true,
  "empreinteSha256": "9f84c2e1...a71b0d4c",
  "statutConformite": "VALIDE_DGI"
}`,
  },
};

const TRUST_BADGES = [
  { title: "SYSCOHADA Révisé", desc: "Plan & états officiels" },
  { title: "DGI Bénin e-MECeF", desc: "Facturation certifiée" },
  { title: "Liasse 67 Feuilles", desc: "Excel formules actives" },
  { title: "FEC Arrêté 1085", desc: "CSV, TXT & SHA-256" },
  { title: "Normes OECCA", desc: "Audit & KYC LBC-FT" },
  { title: "Multi-Devises", desc: "FCFA / XOF par défaut" },
  { title: "Paie CNSS & IPTS", desc: "Note 27B automatisée" },
  { title: "Piste d'Audit IP", desc: "Session unique sécurisée" },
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
  { id: "apercu", label: "Dashboard" },
  { id: "architecture", label: "Architecture" },
  { id: "suites", label: "Suites" },
  { id: "conformite", label: "Conformité" },
  { id: "tarifs", label: "Tarifs" },
];

type ArchNodeId = "ventes" | "achats" | "immo" | "stocks" | "paie" | "ndf";

const ARCH_FLOW_NODES: Array<{
  id: ArchNodeId;
  code: string;
  label: string;
  accounts: string;
  sqlRule: string;
  outputs: string[];
}> = [
  {
    id: "ventes",
    code: "M1 · VENTES",
    label: "Facturation & e-MECeF",
    accounts: "Débit 411x / Crédit 70x + 443x · Encaissement : Débit 52x/55x/57x / Crédit 411x",
    sqlRule: "Agrégation SQL directe Classe 7 & Classe 5 VALIDEE · Exclusion automatique des avoirs CREDIT_NOTE du prévisionnel",
    outputs: ["Journal VE & BQ", "Balance Âgée 411", "Trésorerie Cl. 5", "Déclaration TVA"],
  },
  {
    id: "achats",
    code: "M2 · ACHATS",
    label: "Fournisseurs & AIB",
    accounts: "Débit 60x/61x + 445x / Crédit 401x + 447x (AIB) · Règlement : Débit 401x / Crédit 52x",
    sqlRule: "Calcul TVA déductible + retenue AIB automatique · Alimentation temps réel des sorties prévues 30/60/90j",
    outputs: ["Journal AC", "Dettes Fournisseurs 401", "Attestations AIB", "Plan de Trésorerie"],
  },
  {
    id: "immo",
    code: "M3 · IMMOS",
    label: "Immobilisations & OD",
    accounts: "Acquisition : Débit 2x / Crédit 404x · Dotations : Débit 681x / Crédit 28x/29x",
    sqlRule: "Génération automatique des écritures d'acquisition (ACQ-IMM-*) et dotations annuelles sans doublon",
    outputs: ["Bilan Actif (Brut / Amort / Net)", "Note 3C & 3D DGI", "VNC Dashboard"],
  },
  {
    id: "stocks",
    code: "M4 · STOCKS",
    label: "Entrepôts & CMUP",
    accounts: "Valorisation CMUP temps réel · Inventaires physiques & écarts -> OD 603x / 3x",
    sqlRule: "Moteur offline-first (IndexedDB + file de synchro) et valorisation multi-entrepôts en SQL",
    outputs: ["Valeur Stock CMUP", "Alertes Rupture", "Bilan Actif Circulant"],
  },
  {
    id: "paie",
    code: "M5 · RH & PAIE",
    label: "Paie CNSS & IPTS",
    accounts: "OD Paie : Débit 661x + 664x / Crédit 422x + 431x (CNSS) + 447x (IPTS)",
    sqlRule: "Ventilation automatique des charges de personnel et cotisations sociales vers la Note 27B",
    outputs: ["Bulletins PDF", "Note 27B DGI", "Échéances Paie Trésorerie"],
  },
  {
    id: "ndf",
    code: "M6 · DÉPENSES",
    label: "Notes de Frais & Avances",
    accounts: "Validation NDF -> A_PAYER · Remboursement : Débit 421x / Crédit 521x (NDF-REMB-*)",
    sqlRule: "Impact direct sur la Trésorerie Classe 5 dès remboursement + intégration des NDF A_PAYER au prévisionnel",
    outputs: ["Sorties Prévues 30j", "Grand Livre 521x", "Piste d'Audit IP"],
  },
];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF] focus-visible:ring-offset-2";

const formatFcfa = (val: number) =>
  `${val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;

/** Composant d'apparition fluide au scroll (respecte prefers-reduced-motion) */
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** Compteur animé au scroll pour les chiffres clés */
function AnimatedCounter({
  target,
  suffix = "",
}: {
  target: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    let rafId = 0;
    const duration = 950;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, target]);

  return (
    <span ref={ref}>
      {count}
      {suffix}
    </span>
  );
}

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
  const [activeArchNode, setActiveArchNode] = useState<ArchNodeId>("ventes");
  const [heroPeriod, setHeroPeriod] = useState<HeroPeriod>("exercice");
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [activeEventIdx, setActiveEventIdx] = useState(0);
  const [engineTab, setEngineTab] = useState<EngineTab>("bilan");
  const [auditState, setAuditState] = useState<"idle" | "running" | "done">("idle");
  const [auditStep, setAuditStep] = useState(0);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("suites");
  const [heroSpot, setHeroSpot] = useState({ x: 50, y: 30 });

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

  // Rotation douce de l'événement actif dans le cockpit Hero
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveEventIdx((prev) => (prev + 1) % LIVE_HERO_EVENTS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  const runSimulatedAudit = () => {
    if (auditState === "running") return;
    setAuditState("running");
    setAuditStep(1);
    window.setTimeout(() => setAuditStep(2), 450);
    window.setTimeout(() => setAuditStep(3), 900);
    window.setTimeout(() => {
      setAuditStep(4);
      setAuditState("done");
    }, 1350);
  };

  const currentSuite =
    SUITE_TABS.find((t) => t.key === activeSuite) || SUITE_TABS[0];
  const currentHero = HERO_PERIOD_DATA[heroPeriod];
  const currentEngine = ENGINE_SNIPPETS[engineTab];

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
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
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
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF] to-[#4338CA] text-white font-black text-lg shadow-sm shadow-[#635BFF]/30 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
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
                  className={`rounded-full px-3 py-2 text-sm font-semibold transition-all duration-200 ${FOCUS_RING} ${
                    isCurrent
                      ? "bg-[#635BFF]/10 text-[#635BFF]"
                      : "text-[#425466] hover:bg-slate-100 hover:text-[#0A2540]"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <Link
              href="/fonctionnalites"
              className={`rounded-full px-3 py-2 text-sm font-semibold text-[#425466] hover:bg-slate-100 hover:text-[#635BFF] transition ${FOCUS_RING}`}
            >
              Fonctionnalités
            </Link>
            <Link
              href="/documentation"
              className={`rounded-full px-3 py-2 text-sm font-semibold text-[#425466] hover:bg-slate-100 hover:text-[#635BFF] transition ${FOCUS_RING}`}
            >
              Documentation
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <span className="hidden lg:inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-[#0A2540]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  {userDisplayName}
                </span>
                <Link
                  href={workspaceHref}
                  className={`group inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#635BFF]/30 hover:bg-[#5248FF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                >
                  Accéder à mon espace
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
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
                  className={`group inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#635BFF]/30 hover:bg-[#5248FF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                >
                  Créer un compte
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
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
          <div className="border-t border-slate-200 bg-white px-6 py-4 shadow-lg md:hidden vitrine-panel-in">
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
              <Link
                href="/fonctionnalites"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-[#635BFF] hover:bg-slate-50"
              >
                Parcourir les fonctionnalités
              </Link>
              <Link
                href="/documentation"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-[#635BFF] hover:bg-slate-50"
              >
                Documentation fonctionnelle
              </Link>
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
        {/* HERO SECTION - AURORA VIVANTE + COCKPIT INTERACTIF                */}
        {/* ================================================================= */}
        <section
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            setHeroSpot({ x, y });
          }}
          className="relative overflow-hidden bg-[#0A2540] text-white"
        >
          {/* Orbes Aurora animés style Stripe */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="vitrine-aurora-slow absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full opacity-55 blur-3xl"
              style={{ background: "radial-gradient(circle, rgba(255,122,89,0.75) 0%, transparent 70%)" }}
            />
            <div
              className="vitrine-aurora-reverse absolute -top-16 right-0 h-[520px] w-[520px] rounded-full opacity-50 blur-3xl"
              style={{ background: "radial-gradient(circle, rgba(0,212,255,0.65) 0%, transparent 70%)" }}
            />
            <div
              className="vitrine-aurora-slow absolute bottom-0 left-1/3 h-[500px] w-[580px] rounded-full opacity-65 blur-3xl"
              style={{ background: "radial-gradient(circle, rgba(99,91,255,0.8) 0%, transparent 70%)" }}
            />
            {/* Halo subtil qui suit le curseur */}
            <div
              className="hidden lg:block absolute inset-0 transition-opacity duration-300"
              style={{
                background: `radial-gradient(520px circle at ${heroSpot.x}% ${heroSpot.y}%, rgba(0,212,255,0.14), transparent 60%)`,
              }}
            />
          </div>

          {/* Grille architecturale subtile */}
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
              {/* Colonne éditoriale */}
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md border border-white/20 shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D4FF] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00D4FF]" />
                  </span>
                  <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
                  <span>Nouveau : Liasse officielle DGI 67 feuilles &amp; e-MECeF natif</span>
                </div>

                <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[52px] lg:leading-[1.08]">
                  L&apos;infrastructure{" "}
                  <span className="vitrine-shimmer-text">financière et comptable</span>{" "}
                  pour faire croître votre entreprise.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  Comptabilité SYSCOHADA révisé, facturation e-MECeF, trésorerie, stocks,
                  immobilisations, paie RH et supervision cabinet dans une seule plateforme rapide.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  {isAuthenticated ? (
                    <Link
                      href={workspaceHref}
                      className={`group inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#635BFF]/40 hover:bg-[#5248FF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                    >
                      Ouvrir mon tableau de bord
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/signup"
                        className={`group inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#635BFF]/40 hover:bg-[#5248FF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                      >
                        Créer mon compte entreprise
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                      <Link
                        href="/signin"
                        className={`group inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20 hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                      >
                        Accéder à mon espace
                        <ChevronRight className="h-4 w-4 text-[#00D4FF] transition-transform group-hover:translate-x-0.5" />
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

              {/* Aperçu produit INTERACTIF & VIVANT style Stripe */}
              <div className="lg:col-span-6 relative">
                {/* Badge flottant supérieur droit (profondeur 3D) */}
                <div
                  aria-hidden="true"
                  className="vitrine-float hidden sm:flex items-center gap-2 absolute -top-5 -right-3 z-20 rounded-xl bg-white/95 backdrop-blur-md px-3.5 py-2 text-[#0A2540] shadow-xl border border-white/60"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      e-MECeF DGI
                    </div>
                    <div className="text-[11px] font-extrabold text-[#0A2540]">
                      Certifié en direct
                    </div>
                  </div>
                </div>

                {/* Badge flottant inférieur gauche */}
                <div
                  aria-hidden="true"
                  className="vitrine-float-delayed hidden sm:flex items-center gap-2 absolute -bottom-5 -left-4 z-20 rounded-xl bg-[#0D2E4E]/95 backdrop-blur-md px-3.5 py-2 text-white shadow-xl border border-white/15"
                >
                  <Zap className="h-4 w-4 text-[#00D4FF]" />
                  <div className="text-[11px] font-semibold">
                    Synchronisation <span className="text-[#00D4FF] font-bold">Classe 5</span> active
                  </div>
                </div>

                <div className="relative z-10 rounded-2xl bg-white/98 p-5 sm:p-6 text-[#0A2540] shadow-[0_32px_80px_-16px_rgba(0,0,0,0.55)] border border-white/30">
                  {/* En-tête cockpit + sélecteur de période interactif */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#635BFF] to-[#00D4FF] text-white font-bold text-xs shadow-sm">
                        NX
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
                          NEXERA Cockpit Exécutif
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">{currentHero.label}</div>
                      </div>
                    </div>

                    <div
                      role="group"
                      aria-label="Période de l'aperçu cockpit"
                      className="inline-flex rounded-full bg-slate-100 p-0.5 text-[11px] font-semibold"
                    >
                      {(
                        [
                          { id: "mois", label: "Mois" },
                          { id: "trimestre", label: "Trim." },
                          { id: "exercice", label: "2026" },
                        ] as Array<{ id: HeroPeriod; label: string }>
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setHeroPeriod(p.id)}
                          className={`rounded-full px-2.5 py-1 transition-all ${
                            heroPeriod === p.id
                              ? "bg-white text-[#635BFF] shadow-2xs"
                              : "text-slate-600 hover:text-[#0A2540]"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cartes KPI réactives */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 transition-colors hover:border-[#635BFF]/30">
                      <div className="text-[11px] font-medium text-slate-600">
                        Trésorerie nette (Classe 5)
                      </div>
                      <div className="mt-1 text-base sm:text-lg font-extrabold text-[#0A2540] font-mono">
                        {currentHero.treasury}{" "}
                        <span className="text-xs font-semibold text-slate-500">FCFA</span>
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <TrendingUp className="h-3 w-3" /> {currentHero.treasuryDelta}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 transition-colors hover:border-[#635BFF]/30">
                      <div className="text-[11px] font-medium text-slate-600">
                        Chiffre d&apos;affaires HT
                      </div>
                      <div className="mt-1 text-base sm:text-lg font-extrabold text-[#0A2540] font-mono">
                        {currentHero.revenue}{" "}
                        <span className="text-xs font-semibold text-slate-500">FCFA</span>
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF]">
                        <Receipt className="h-3 w-3" /> {currentHero.revenueBadge}
                      </div>
                    </div>
                  </div>

                  {/* Graphique interactif avec infobulle au survol */}
                  <div className="mt-4 rounded-xl border border-slate-100 bg-white p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-3">
                      <span className="inline-flex items-center gap-1.5">
                        <Activity className="h-3.5 w-3.5 text-[#635BFF]" />
                        Flux de trésorerie
                      </span>
                      <span className="font-mono text-[#635BFF]">
                        {hoveredBar !== null
                          ? `${currentHero.bars[hoveredBar].month} : ${currentHero.bars[hoveredBar].amount} FCFA`
                          : "Survolez une barre"}
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-1.5 h-24 px-1">
                      {currentHero.bars.map((bar, i) => {
                        const isHovered = hoveredBar === i;
                        return (
                          <button
                            key={bar.month}
                            type="button"
                            onMouseEnter={() => setHoveredBar(i)}
                            onMouseLeave={() => setHoveredBar(null)}
                            onFocus={() => setHoveredBar(i)}
                            onBlur={() => setHoveredBar(null)}
                            aria-label={`${bar.month} : ${bar.amount} FCFA`}
                            className="group flex-1 flex flex-col items-center justify-end h-full focus:outline-none"
                          >
                            <div
                              className={`w-full rounded-t-md transition-all duration-500 ${
                                isHovered
                                  ? "bg-gradient-to-t from-[#5248FF] to-[#00E5FF] scale-x-105 shadow-md shadow-[#635BFF]/30"
                                  : "bg-gradient-to-t from-[#635BFF]/85 to-[#00D4FF]/85 group-hover:opacity-100"
                              }`}
                              style={{ height: `${Math.round(bar.height * 0.78)}px` }}
                            />
                            <span className="mt-1 text-[9px] font-mono text-slate-400 group-hover:text-[#0A2540]">
                              {bar.month}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Flux d'événements comptables en direct (mise en avant rotative) */}
                  <div className="mt-4 space-y-2">
                    {LIVE_HERO_EVENTS.slice(0, 3).map((item, idx) => {
                      const isLive = activeEventIdx % 3 === idx;
                      return (
                        <div
                          key={item.tag}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-all duration-500 ${
                            isLive
                              ? "border-[#635BFF]/40 bg-[#635BFF]/[0.05] shadow-2xs scale-[1.01]"
                              : "border-slate-100 bg-slate-50/70"
                          }`}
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
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Découpe diagonale basse style Stripe */}
          <div
            aria-hidden="true"
            className="h-12 bg-slate-50"
            style={{ clipPath: "polygon(0 100%, 100% 0, 100% 100%)" }}
          />
        </section>

        {/* ================================================================= */}
        {/* RUBAN DE CONFORMITE FLUIDE (MARQUEE MODERNE PAUSE AU SURVOL)      */}
        {/* ================================================================= */}
        <section
          aria-label="Conformités réglementaires"
          className="border-b border-slate-200/80 bg-slate-50 pb-10 pt-2 overflow-hidden"
        >
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-600">
              Conçu nativement pour les normes comptables et fiscales OHADA / UEMOA
            </p>
          </div>
          <div className="relative mt-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-slate-50 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-slate-50 to-transparent"
            />
            <div className="vitrine-marquee-track gap-3 px-3">
              {[...TRUST_BADGES, ...TRUST_BADGES].map((b, i) => (
                <div
                  key={`${b.title}-${i}`}
                  className="w-48 shrink-0 rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-center shadow-2xs transition-all hover:border-[#635BFF]/40 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div className="text-xs font-bold text-[#0A2540]">{b.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{b.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* APERCU REEL DU DASHBOARD + PREUVES DE DIGITALISATION COMPTABLE    */}
        {/* ================================================================= */}
        <section
          id="apercu"
          aria-labelledby="apercu-heading"
          className="mx-auto max-w-6xl px-6 pt-16 pb-8 lg:pt-24 lg:pb-12"
        >
          <Reveal>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <span className="text-sm font-bold tracking-wide text-[#635BFF]">
                  Digitalisation comptable de bout en bout
                </span>
                <h2
                  id="apercu-heading"
                  className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl"
                >
                  Voyez l&apos;interface réelle qui remplace Excel, papier et ressaisies.
                </h2>
                <p className="mt-3 text-base text-[#425466]">
                  Chaque facture, encaissement, mouvement de stock ou amortissement alimente
                  instantanément votre tableau de bord, vos journaux et vos états officiels DGI.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/fonctionnalites"
                  className={`inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-[#0A2540] hover:border-[#635BFF] hover:text-[#635BFF] transition ${FOCUS_RING}`}
                >
                  Parcourir les fonctionnalités
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/documentation"
                  className={`inline-flex items-center gap-1.5 rounded-full bg-[#635BFF]/10 px-4 py-2.5 text-xs font-bold text-[#635BFF] hover:bg-[#635BFF]/15 transition ${FOCUS_RING}`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Documentation fonctionnelle
                </Link>
              </div>
            </div>
          </Reveal>

          {/* Cadre navigateur moderne avec l'image réelle du Dashboard NEXERA */}
          <Reveal delay={90}>
            <div className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-[#0A2540] shadow-[0_28px_70px_-20px_rgba(10,37,64,0.35)]">
              <div className="flex items-center justify-between border-b border-white/10 bg-[#0D2E4E] px-4 py-2.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-3 rounded-md bg-white/10 px-3 py-0.5 font-mono text-[11px] text-slate-200">
                    app.nexera-erp.com / tableau-de-bord
                  </span>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Interface réelle • FCFA
                </span>
              </div>
              <div className="relative bg-slate-100">
                <img
                  src="/images/vitrine/nexera-dashboard-preview.jpg"
                  alt="Aperçu du tableau de bord NEXERA ERP SYSCOHADA avec trésorerie Classe 5, chiffre d'affaires, graphique et journal d'écritures"
                  className="w-full h-auto block object-cover"
                />
              </div>
            </div>
          </Reveal>

          {/* Preuves concrètes de digitalisation comptable complète (Avant -> Après) */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                badge: "ZÉRO RESSAISIE",
                title: "Facture -> Écriture auto",
                before: "Avant : saisie manuelle dans 2 logiciels",
                after: "NEXERA : 100% imputé (411 / 70x / 443 / 5x) en 1 clic",
              },
              {
                badge: "LIASSE OFFICIELLE",
                title: "67 feuilles DGI prêtes",
                before: "Avant : 5 jours de copier-coller sur Excel",
                after: "NEXERA : export DGI complet avec formules natives actives",
              },
              {
                badge: "CONTRÔLE FISCAL",
                title: "FEC Arrêté N°1085",
                before: "Avant : fichiers rejetés ou incohérents",
                after: "NEXERA : 18 champs normés, CSV/TXT & empreinte SHA-256",
              },
              {
                badge: "COLLABORATION LIVE",
                title: "Audit Cabinet en direct",
                before: "Avant : classeurs papier & pièces par email",
                after: "NEXERA : révision temps réel, feuilles maîtresses & audit IP",
              },
            ].map((proof, idx) => (
              <Reveal key={proof.title} delay={idx * 80}>
                <div className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:-translate-y-1 hover:border-[#635BFF]/40 hover:shadow-md">
                  <span className="inline-block rounded-full bg-[#635BFF]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#635BFF]">
                    {proof.badge}
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold text-[#0A2540]">
                    {proof.title}
                  </h3>
                  <p className="mt-2 text-[11px] text-slate-400 line-through">
                    {proof.before}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-emerald-700 leading-relaxed">
                    {proof.after}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ================================================================= */}
        {/* MODULAR SUITES INTERACTIVE SHOWCASE                               */}
        {/* ================================================================= */}
        <section id="suites" aria-labelledby="suites-heading" className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
          <Reveal>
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
          </Reveal>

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
                  className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${FOCUS_RING} ${
                    active
                      ? "bg-[#635BFF] text-white shadow-md shadow-[#635BFF]/30 -translate-y-0.5"
                      : "bg-slate-100 text-[#425466] hover:bg-slate-200/80 hover:text-[#0A2540]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            key={currentSuite.key}
            id={`panel-${currentSuite.key}`}
            role="tabpanel"
            aria-labelledby={`tab-${currentSuite.key}`}
            className="vitrine-panel-in mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50/90 to-white p-6 sm:p-9 shadow-xs"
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
                  href={isAuthenticated ? workspaceHref : "/signup"}
                  className={`group inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] hover:-translate-y-0.5 shadow-sm shadow-[#635BFF]/25 transition-all ${FOCUS_RING}`}
                >
                  {isAuthenticated ? "Ouvrir ce module" : "Essayer ce module"}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-white p-5 shadow-xl shadow-slate-900/8 border border-slate-200/90 transition-transform duration-300 hover:-translate-y-1">
                <div
                  className={`h-1.5 w-full rounded-full bg-gradient-to-r ${currentSuite.accent} mb-5`}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {currentSuite.metrics.map((m, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-slate-50 p-3 border border-slate-100 transition-colors hover:border-[#635BFF]/30"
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
                      className="flex items-center justify-between gap-3 bg-white px-3.5 py-3 text-xs hover:bg-[#635BFF]/[0.04] transition-colors"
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
        {/* ARCHITECTURE & INGENIERIE (BLUEPRINT INTERACTIF SINGLE SOURCE)    */}
        {/* ================================================================= */}
        <section
          id="architecture"
          aria-labelledby="architecture-heading"
          className="border-y border-slate-200/80 bg-slate-50/90 text-[#0A2540] py-20 lg:py-24 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />
          <div className="relative z-10 mx-auto max-w-6xl px-6">
            <Reveal>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#635BFF]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#635BFF]" />
                    Architecture &amp; Single Source of Truth
                  </span>
                  <h2
                    id="architecture-heading"
                    className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0A2540] sm:text-4xl"
                  >
                    Conçu comme un moteur financier, pas comme un simple tableau CRUD.
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-[#425466] leading-relaxed">
                    Chaque module métier écrit dans un noyau comptable unique (
                    <code className="rounded bg-[#635BFF]/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#635BFF]">
                      compta_ecriture_ligne
                    </code>
                    ) en précision{" "}
                    <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#0A2540]">
                      Decimal(18,2)
                    </code>
                    . Cliquez sur un module pour inspecter son flux comptable et ses garanties SQL.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0A2540] shadow-2xs">
                    PostgreSQL SQL Agg
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0A2540] shadow-2xs">
                    Multi-Tenant Isolé
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0A2540] shadow-2xs">
                    Decimal(18,2)
                  </span>
                </div>
              </div>
            </Reveal>

            {/* Blueprint interactif : Sources -> Noyau SYSCOHADA -> Restitutions */}
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              {/* Colonne gauche : Sélecteur des 6 flux sources */}
              <div
                role="tablist"
                aria-label="Flux d'architecture comptable"
                className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5"
              >
                {ARCH_FLOW_NODES.map((node) => {
                  const selected = activeArchNode === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveArchNode(node.id)}
                      className={`group flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${FOCUS_RING} ${
                        selected
                          ? "border-[#635BFF] bg-[#635BFF] text-white shadow-md shadow-[#635BFF]/20"
                          : "border-slate-200 bg-white text-[#0A2540] hover:border-[#635BFF]/40 hover:bg-slate-50 shadow-2xs"
                      }`}
                    >
                      <div>
                        <div
                          className={`font-mono text-[10px] font-bold tracking-wider ${
                            selected ? "text-indigo-100" : "text-[#635BFF]"
                          }`}
                        >
                          {node.code}
                        </div>
                        <div className="mt-0.5 text-sm font-bold">{node.label}</div>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${
                          selected
                            ? "text-white translate-x-0.5"
                            : "text-slate-400 group-hover:text-[#635BFF] group-hover:translate-x-0.5"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Colonne droite : Panneau d'inspection du noyau comptable */}
              {(() => {
                const node =
                  ARCH_FLOW_NODES.find((n) => n.id === activeArchNode) || ARCH_FLOW_NODES[0];
                return (
                  <div
                    key={node.id}
                    role="tabpanel"
                    className="vitrine-panel-in lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-lg shadow-slate-900/5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                        <div>
                          <span className="font-mono text-[11px] font-bold text-[#635BFF]">
                            {node.code} → NOYAU COMPTABLE SYSCOHADA
                          </span>
                          <h3 className="mt-1 text-xl font-extrabold text-[#0A2540]">
                            {node.label}
                          </h3>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          ÉQUILIBRE D = C GARANTI
                        </span>
                      </div>

                      <div className="mt-5 space-y-4">
                        <div className="rounded-xl border border-slate-200 bg-[#0A2540] p-4">
                          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                            Imputation comptable automatique
                          </div>
                          <div className="mt-1.5 font-mono text-xs sm:text-sm text-white leading-relaxed">
                            {node.accounts}
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600">
                            Garantie d&apos;intégrité &amp; moteur SQL
                          </div>
                          <p className="mt-1.5 text-xs sm:text-sm text-[#0A2540] leading-relaxed">
                            {node.sqlRule}
                          </p>
                        </div>

                        <div>
                          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                            États alimentés en temps réel (zéro ressaisie)
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {node.outputs.map((out) => (
                              <span
                                key={out}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#635BFF]/25 bg-[#635BFF]/[0.07] px-3 py-1.5 text-xs font-semibold text-[#0A2540]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#635BFF]" />
                                {out}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-[#425466]">
                      <span className="font-mono text-[11px]">
                        Identité vérifiée : <strong className="text-[#0A2540]">Trésorerie Cl. 5 ≡ Grand Livre</strong>
                      </span>
                      <Link
                        href="/documentation"
                        className={`inline-flex items-center gap-1.5 font-semibold text-[#635BFF] hover:underline ${FOCUS_RING}`}
                      >
                        Lire les spécifications fonctionnelles
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Bento Ingénierie : 4 piliers techniques senior */}
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  code: "01 · SQL",
                  title: "Agrégations SQL natives",
                  desc: "Balance, Grand Livre, Trésorerie et Audit OHADA exécutés en SQL PostgreSQL (Decimal 18,2), sans surcharge mémoire.",
                },
                {
                  code: "02 · DGI",
                  title: "Injection Excel 67 feuilles",
                  desc: "Remplissage dynamique du modèle officiel DGI Système Normal en conservant 100 % des formules natives intactes.",
                },
                {
                  code: "03 · SEC",
                  title: "Isolation & Session unique",
                  desc: "Cloisonnement strict par tenant_id, session active unique, journal d'audit IP réel et scellement SHA-256 FEC.",
                },
                {
                  code: "04 · UX",
                  title: "Ergonomie & Offline-First",
                  desc: "Caches React Query isolés par société, DataTables uniformes paginées, aperçu obligatoire avant tout export et mode hors-ligne Stocks.",
                },
              ].map((card, idx) => (
                <Reveal key={card.code} delay={idx * 70}>
                  <div className="h-full rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:-translate-y-1 hover:border-[#635BFF]/40 hover:shadow-md">
                    <span className="font-mono text-[11px] font-bold text-[#635BFF]">
                      {card.code}
                    </span>
                    <h3 className="mt-2 text-sm font-extrabold text-[#0A2540]">{card.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#425466]">{card.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* STRIPE DARK MIDNIGHT SECTION - TERMINAL INTERACTIF & COMPTEURS    */}
        {/* ================================================================= */}
        <section
          id="conformite"
          aria-labelledby="conformite-heading"
          className="relative overflow-hidden bg-[#0A2540] text-white py-20 lg:py-28"
        >
          <div
            aria-hidden="true"
            className="vitrine-aurora-reverse pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-[#635BFF]/25 blur-3xl"
          />
          <div className="relative z-10 mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <Reveal>
                  <span className="text-sm font-bold tracking-wide text-[#00D4FF]">
                    Rigueur comptable &amp; sécurité bancaire
                  </span>
                  <h2
                    id="conformite-heading"
                    className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl leading-tight"
                  >
                    Zéro compromis sur l&apos;intégrité des chiffres, l&apos;audit et la sécurité.
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-slate-200">
                    NEXERA applique strictement les règles d&apos;intangibilité OHADA, la piste
                    d&apos;audit avec journalisation IP, la session unique par compte et l&apos;aperçu
                    obligatoire avant tout export officiel.
                  </p>
                </Reveal>

                <div className="grid grid-cols-2 gap-6 pt-3">
                  <div className="border-l-2 border-[#00D4FF] pl-4">
                    <div className="text-2xl font-extrabold text-white font-mono">
                      <AnimatedCounter target={67} />
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      Feuilles Excel officielles DGI (formules natives)
                    </div>
                  </div>
                  <div className="border-l-2 border-[#00D4FF] pl-4">
                    <div className="text-2xl font-extrabold text-white font-mono">
                      <AnimatedCounter target={18} />
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      Champs FEC normés Arrêté N°1085 + SHA-256
                    </div>
                  </div>
                  <div className="border-l-2 border-[#00D4FF] pl-4">
                    <div className="text-2xl font-extrabold text-white font-mono">
                      <AnimatedCounter target={100} suffix="%" />
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      Liaison bidirectionnelle inter-modules
                    </div>
                  </div>
                  <div className="border-l-2 border-[#00D4FF] pl-4">
                    <div className="text-2xl font-extrabold text-white font-mono">
                      1 clic
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      Aperçu obligatoire avant tout export PDF/Excel
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl bg-[#0D2E4E] border border-white/15 shadow-2xl overflow-hidden">
                  {/* Barre de fenêtre + onglets interactifs */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 text-xs text-slate-300 bg-[#081D33]">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      <span className="ml-2 font-mono text-[11px] text-slate-300">
                        {currentEngine.file}
                      </span>
                    </div>
                    <span className="rounded bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] text-[#00D4FF]">
                      {currentEngine.badge}
                    </span>
                  </div>

                  {/* Sélecteur de module dans le terminal */}
                  <div className="flex items-center justify-between border-b border-white/10 bg-[#0A2540]/60 px-4 py-2">
                    <div className="flex gap-1.5">
                      {(
                        [
                          { id: "bilan", label: "Bilan OHADA" },
                          { id: "dgi", label: "Liasse DGI 67f" },
                          { id: "fec", label: "FEC SHA-256" },
                        ] as Array<{ id: EngineTab; label: string }>
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setEngineTab(t.id)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                            engineTab === t.id
                              ? "bg-[#635BFF] text-white"
                              : "text-slate-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={runSimulatedAudit}
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30 transition"
                    >
                      {auditState === "running" ? (
                        <RefreshCw className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                      {auditState === "done" ? "Relancer contrôle" : "Tester le contrôle"}
                    </button>
                  </div>

                  <pre
                    key={engineTab}
                    className="vitrine-panel-in p-5 text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto"
                  >
                    {currentEngine.code}
                  </pre>

                  {/* Résultat du contrôle simulé en direct */}
                  {auditState !== "idle" && (
                    <div className="border-t border-white/10 bg-[#081D33] px-5 py-3.5 text-xs space-y-1.5 font-mono">
                      {[
                        { step: 1, text: "Contrôle équilibre Actif = Passif (148 450 000 FCFA) -> OK" },
                        { step: 2, text: "Vérification 67 feuilles DGI & formules natives -> OK" },
                        { step: 3, text: "Scellement FEC Arrêté N°1085 + SHA-256 -> CONFORME" },
                      ].map((row) => {
                        const reached = auditStep >= row.step;
                        return (
                          <div
                            key={row.step}
                            className={`flex items-center gap-2 transition-all duration-300 ${
                              reached ? "opacity-100 text-emerald-300" : "opacity-35 text-slate-400"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>{row.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* ENTREPRISES VS CABINETS                                           */}
        {/* ================================================================= */}
        <section id="cabinets" aria-labelledby="cabinets-heading" className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
          <Reveal>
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
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
            <Reveal delay={60}>
              <div className="h-full rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-[#635BFF]/35">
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
                    <div
                      key={idx}
                      className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 transition-colors hover:bg-[#635BFF]/[0.06]"
                    >
                      <it.icon className="h-4 w-4 text-[#635BFF] shrink-0" />
                      <span>{it.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6">
                  <Link
                    href={isAuthenticated ? workspaceHref : "/signup?type=company"}
                    className={`group inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] transition-all ${FOCUS_RING}`}
                  >
                    {isAuthenticated ? "Ouvrir mon espace Entreprise" : "Créer mon espace Entreprise"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </Reveal>

            <Reveal delay={160}>
              <div className="h-full rounded-2xl border border-[#635BFF]/30 bg-gradient-to-br from-[#635BFF]/[0.05] to-[#00D4FF]/[0.06] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-[#635BFF]/55">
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
                    <div
                      key={idx}
                      className="flex items-center gap-2 rounded-lg bg-white p-2.5 border border-slate-200/70 transition-colors hover:border-[#635BFF]/40"
                    >
                      <it.icon className="h-4 w-4 text-[#635BFF] shrink-0" />
                      <span>{it.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6">
                  <Link
                    href={isAuthenticated ? workspaceHref : "/signup?type=cabinet"}
                    className={`group inline-flex items-center gap-2 rounded-full bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5248FF] transition-all ${FOCUS_RING}`}
                  >
                    {isAuthenticated ? "Ouvrir mon espace Cabinet" : "Ouvrir un espace Cabinet"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================================================================= */}
        {/* TARIFS EN FCFA                                                    */}
        {/* ================================================================= */}
        <section
          id="tarifs"
          aria-labelledby="tarifs-heading"
          className="border-t border-slate-200/80 bg-slate-50/70 py-16 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-6">
            <Reveal>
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
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${FOCUS_RING} ${
                      !annualBilling ? "bg-[#0A2540] text-white shadow-xs" : "text-slate-600 hover:text-[#0A2540]"
                    }`}
                  >
                    Mensuel
                  </button>
                  <button
                    type="button"
                    aria-pressed={annualBilling}
                    onClick={() => setAnnualBilling(true)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${FOCUS_RING} ${
                      annualBilling ? "bg-[#0A2540] text-white shadow-xs" : "text-slate-600 hover:text-[#0A2540]"
                    }`}
                  >
                    Annuel <span className="ml-1 text-[#00D4FF]">-20%</span>
                  </button>
                </div>
              </div>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {PRICING_PLANS.map((plan, idx) => {
                const price = annualBilling ? plan.annual : plan.monthly;
                const annualSavings = (plan.monthly - plan.annual) * 12;
                return (
                  <Reveal key={plan.name} delay={idx * 90}>
                    <div
                      className={`flex h-full flex-col justify-between rounded-2xl p-7 transition-all duration-300 hover:-translate-y-1.5 ${
                        plan.highlighted
                          ? "bg-[#0A2540] text-white shadow-2xl shadow-[#635BFF]/20 ring-2 ring-[#635BFF]"
                          : "bg-white text-[#0A2540] border border-slate-200 shadow-2xs hover:shadow-xl hover:border-[#635BFF]/30"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-lg font-extrabold">{plan.name}</h3>
                          {plan.badge && (
                            <span className="rounded-full bg-[#635BFF] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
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

                        <div
                          key={`${plan.name}-${annualBilling}`}
                          className="vitrine-panel-in mt-5 flex items-baseline gap-1.5"
                        >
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
                          {plan.features.map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2">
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
                          className={`group flex w-full items-center justify-center gap-2 rounded-full bg-[#635BFF] py-3 text-sm font-semibold text-white hover:bg-[#5248FF] transition-all ${FOCUS_RING}`}
                        >
                          {isAuthenticated ? "Accéder à mon espace" : plan.cta}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* FAQ INTERACTIVE (ACCORDEON FLUIDE)                                */}
        {/* ================================================================= */}
        <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-4xl px-6 py-16 lg:py-20">
          <Reveal>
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
          </Reveal>

          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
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
                      className={`h-4 w-4 shrink-0 text-[#635BFF] transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-6 pb-4 text-sm leading-relaxed text-[#425466]">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================= */}
        {/* FINAL CTA BANNER                                                  */}
        {/* ================================================================= */}
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <Reveal>
            <div className="relative overflow-hidden rounded-2xl bg-[#0A2540] px-8 py-12 text-white sm:px-14 shadow-xl">
              <div
                aria-hidden="true"
                className="vitrine-aurora-slow pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#635BFF]/45 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="vitrine-aurora-reverse pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#00D4FF]/30 blur-3xl"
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
                      className={`group inline-flex items-center gap-2 rounded-full bg-[#00D4FF] px-6 py-3.5 text-sm font-bold text-[#0A2540] hover:bg-[#38E1FF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                    >
                      Accéder à mon tableau de bord
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/signup"
                        className={`group inline-flex items-center gap-2 rounded-full bg-[#00D4FF] px-6 py-3.5 text-sm font-bold text-[#0A2540] hover:bg-[#38E1FF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
                      >
                        Créer mon compte maintenant
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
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
          </Reveal>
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
              <div className="font-bold text-[#0A2540] mb-3">Ressources</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/fonctionnalites" className="hover:text-[#635BFF]">
                    Parcourir les fonctionnalités
                  </Link>
                </li>
                <li>
                  <Link href="/documentation" className="hover:text-[#635BFF]">
                    Documentation fonctionnelle
                  </Link>
                </li>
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
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {/* Bouton Retour en haut */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Revenir en haut de la page"
          className={`fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0A2540] text-white shadow-lg hover:bg-[#635BFF] hover:-translate-y-0.5 transition-all ${FOCUS_RING}`}
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
