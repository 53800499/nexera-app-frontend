"use client";

import React, { useMemo, useState } from "react";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Layers,
  Search,
  Sparkles,
  Wrench,
} from "lucide-react";
import { PlatformPageHeader } from "./PlatformPageHeader";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";

type SpaceKey = "ENTREPRISE" | "CABINET" | "ADMIN";
type FeatureStatus = "OPERATIONNEL" | "PARTIEL";

interface EndToEndFeature {
  id: string;
  space: SpaceKey;
  domain: string;
  title: string;
  route: string;
  status: FeatureStatus;
  flowSteps: string[];
  interModuleLinks: string[];
  remainingNote?: string;
}

const FEATURES_CATALOG: EndToEndFeature[] = [
  // ===================== PANEL ENTREPRISE =====================
  {
    id: "ent-ventes-emecef",
    space: "ENTREPRISE",
    domain: "Ventes & Facturation",
    title: "Cycle Commercial Devis → Commande → Facture e-MECeF & Portail Client",
    route: "/factures",
    status: "OPERATIONNEL",
    flowSteps: [
      "Création client & catalogue articles/services",
      "Émission Devis → Conversion Commande → Facture brouillon",
      "Émission légale (FAC-AAAA-XXXXXX) & Normalisation e-MECeF DGI",
      "Partage lien Portail Client externe (/portail-client/[token], valide 30j)",
      "Encaissement & lettrage automatique",
    ],
    interModuleLinks: ["Stocks (sortie)", "Comptabilité (VE / BQ)", "Fiscalité (TVA collectée)"],
    remainingNote: "Paiement en ligne direct (Mobile Money/CB) sur le Portail Client à connecter en V3.",
  },
  {
    id: "ent-recurrentes",
    space: "ENTREPRISE",
    domain: "Ventes & Facturation",
    title: "Abonnements & Facturation Récurrente Automatique",
    route: "/factures/recurrentes",
    status: "OPERATIONNEL",
    flowSteps: [
      "Planification de récurrence depuis une facture modèle (mensuelle, trimestrielle, annuelle)",
      "Génération automatique des brouillons J-7 par planificateur quotidien",
      "Activation / Mise en pause / Génération immédiate à la demande",
    ],
    interModuleLinks: ["Facturation", "Notifications client"],
  },
  {
    id: "ent-achats-fournisseurs",
    space: "ENTREPRISE",
    domain: "Achats & Fournisseurs",
    title: "Fournisseurs (401), Factures d'Achat, TVA/AIB & Entrée Stock 1-clic",
    route: "/achats",
    status: "OPERATIONNEL",
    flowSteps: [
      "Référentiel fournisseurs (IFU, RCCM, compte 401, délai de paiement)",
      "Saisie facture d'achat avec TVA déductible & AIB opérée (1% / 5%)",
      "Validation : génération auto de l'écriture ACH + alimentation TVA/AIB & Note 17",
      "Génération 1-clic du Bon d'entrée de stock fournisseur (IN_SUPPLIER)",
      "Règlement avec blocage plafond légal espèces ≥ 100 000 FCFA & génération auto de l'écriture 4011 / 521-571",
    ],
    interModuleLinks: ["Stocks (IN_SUPPLIER)", "Comptabilité (ACH & Règlement 4011/52x)", "Fiscalité (TVA/AIB)", "Trésorerie", "États Financiers (Note 17)"],
  },
  {
    id: "ent-stocks",
    space: "ENTREPRISE",
    domain: "Stocks & Logistique",
    title: "Stocks Multi-Entrepôts, CMUP, Lots/Séries, Transferts & Inventaires",
    route: "/stock/mouvements",
    status: "OPERATIONNEL",
    flowSteps: [
      "Paramétrage entrepôts, emplacements & articles stockés",
      "Entrées fournisseurs, sorties ventes/consommation, transferts inter-entrepôts",
      "Valorisation CMUP temps réel, alertes seuils mini/péremption",
      "Sessions d'inventaire physique & écritures de régularisation",
    ],
    interModuleLinks: ["Achats", "Ventes", "Comptabilité (variations de stocks)"],
  },
  {
    id: "ent-immobilisations",
    space: "ENTREPRISE",
    domain: "Patrimoine & Actifs",
    title: "Registre des Immobilisations, Amortissements & Dotations OD (681/28x)",
    route: "/immobilisations",
    status: "OPERATIONNEL",
    flowSteps: [
      "Enregistrement actif (catégorie, compte 2x, durée, linéaire/dégressif)",
      "Calcul automatique du plan d'amortissement annuel & VNC",
      "Modification fiche (localisation, n° série, fournisseur) & export CSV",
      "Comptabilisation annuelle groupée en OD (681 / 28x) & écriture SYSCOHADA auto de cession/sortie (28* + 812 / 2* et 485 / 822)",
    ],
    interModuleLinks: ["Comptabilité (OD 681/28x & Cession 812/822)", "États Financiers (Notes 3A & 3D)"],
  },
  {
    id: "ent-tresorerie",
    space: "ENTREPRISE",
    domain: "Trésorerie & Cash-Flow",
    title: "Trésorerie Classe 5, Prévisionnel 30/60/90j, Journal Caisse/Mobile Money & CSV/OFX",
    route: "/tresorerie",
    status: "OPERATIONNEL",
    flowSteps: [
      "Soldes temps réel Banques (52x/53x) & Caisses (57x) issus des écritures validées",
      "Plan prévisionnel Échu / 0–30j / 31–60j / 61–90j (Clients, Fournisseurs 401, TVA DGI, Notes de frais & Cycles de Paie)",
      "Journal de Caisse quotidien & Portefeuilles Mobile Money (clôture avec génération auto d'écriture 571/521 & Mali/Boni 658/758)",
      "Import & pré-analyse de relevés bancaires CSV / OFX avec lien rapprochement",
    ],
    interModuleLinks: ["Factures clients", "Achats 401", "Fiscalité (TVA)", "Notes de Frais", "RH & Paie", "Comptabilité (Classe 5 & Rapprochement)"],
  },
  {
    id: "ent-comptabilite",
    space: "ENTREPRISE",
    domain: "Comptabilité SYSCOHADA",
    title: "Tenue SYSCOHADA complète, Circuit de Validation EF-028, États Financiers & FEC",
    route: "/comptabilite",
    status: "OPERATIONNEL",
    flowSteps: [
      "Import / initialisation Plan Comptable SYSCOHADA, création rapide de compte en saisie & édition complète des journaux",
      "Saisie manuelle (avec modèles récurrents & section analytique) + écritures auto amont",
      "Circuit de validation avec séparation stricte des tâches EF-028 & résolution nom auteur",
      "Grand Livre, Balance 6 colonnes, Lettrage Tiers, Rapprochement bancaire",
      "États Financiers Excel (Bilan, Compte de Résultat, TFT, Notes) & Export FEC Arrêté 1085-C",
    ],
    interModuleLinks: ["Ventes", "Achats", "Immobilisations", "RH & Paie", "Fiscalité", "Cabinet"],
  },
  {
    id: "ent-analytique",
    space: "ENTREPRISE",
    domain: "Comptabilité Analytique",
    title: "Sections Analytiques & Suivi Budgétaire (Prévu vs Réalisé)",
    route: "/comptabilite/analytique",
    status: "OPERATIONNEL",
    flowSteps: [
      "Création des sections analytiques (Projets, Agences, Chantiers, Départements)",
      "Saisie des budgets annuels Produits (Cl. 7) & Charges (Cl. 6)",
      "Imputation analytique dès la saisie comptable & suivi des écarts / taux de conso.",
      "Export CSV du comparatif budgétaire",
    ],
    interModuleLinks: ["Saisie d'écritures comptables"],
  },
  {
    id: "ent-fiscalite",
    space: "ENTREPRISE",
    domain: "Fiscalité Bénin (CGI 2026)",
    title: "TVA, IS, AIB, Patente, Liasse Fiscale SYSCOHADA, FEC & Contrôles Fiscaux",
    route: "/fiscalite",
    status: "OPERATIONNEL",
    flowSteps: [
      "Profil contribuable (IFU 13 chiffres) & calendrier fiscal automatisé",
      "Déclarations TVA, calcul IS, retenues AIB & autres taxes",
      "Compilation Liasse Fiscale SN/SMT avec visa Cabinet & export PDF",
      "Export FEC 18 colonnes branché sur les écritures validées & gestion contrôles/veille",
    ],
    interModuleLinks: ["Comptabilité", "Facturation", "Achats", "Cabinet (visa liasse)"],
  },
  {
    id: "ent-rh-paie",
    space: "ENTREPRISE",
    domain: "RH & Paie Bénin",
    title: "Dossiers Salariés, Contrats, Temps/Congés, Cycles de Paie, Bulletins & OD Paie",
    route: "/rh",
    status: "OPERATIONNEL",
    flowSteps: [
      "Gestion salariés, contrats, plannings horaires, congés & espace collaborateur",
      "Calcul des cycles de paie (ITS, VPS, CNSS, Quotient Art. 126 CGI)",
      "Génération bulletins, Solde de Tout Compte & déclarations sociales/fiscales",
      "Export automatique des écritures comptables OD de paie + audit RH",
    ],
    interModuleLinks: ["Comptabilité (OD Paie)", "Cabinet (contrôle paie)"],
    remainingNote: "Valider les taux/plafonds CNSS définitifs en Paramètres RH avant production.",
  },
  {
    id: "ent-notes-frais",
    space: "ENTREPRISE",
    domain: "Notes de Frais",
    title: "Dépenses, Reçus, Missions/Avances, Validation Manager & Remboursements",
    route: "/notes-frais",
    status: "PARTIEL",
    flowSteps: [
      "Saisie dépenses & justificatifs, rapports de frais et missions/avances",
      "Validation managériale & suivi des remboursements",
      "Génération des écritures comptables associées",
    ],
    interModuleLinks: ["Comptabilité", "RH (collaborateurs)"],
    remainingNote: "Le scan OCR intelligent des reçus fonctionne actuellement en mode assisté/saisie (connecteur OCR IA externe à brancher si requis).",
  },
  {
    id: "ent-users-rbac",
    space: "ENTREPRISE",
    domain: "Administration & Sécurité",
    title: "Utilisateurs, Matrice RBAC détaillée, Paramètres Société & Partage Cabinet",
    route: "/utilisateurs",
    status: "OPERATIONNEL",
    flowSteps: [
      "Création/édition utilisateurs avec détail des rôles et aperçu cumulé des permissions en français",
      "Matrice RBAC granulaire par module & gestion 2FA / sessions sécurisées",
      "Autorisation d'un cabinet comptable par code d'invitation & droits fins (consultation ou tenue complète)",
    ],
    interModuleLinks: ["Tous les modules", "Espace Cabinet"],
  },

  // ===================== PANEL CABINET =====================
  {
    id: "cab-cockpit-tenue",
    space: "CABINET",
    domain: "Portefeuille & Tenue",
    title: "Cockpit Multi-Dossiers & Mode Tenue Complète Déléguée (Habilitations fines)",
    route: "/cabinet",
    status: "OPERATIONNEL",
    flowSteps: [
      "Vue consolidée de tous les dossiers clients autorisés",
      "Bascule sécurisée en Mode Tenue Complète bornée par le niveau collaborateur (Consultation, Annotation, Validation, Signature)",
      "Double traçabilité déontologique (Cabinet + Journal d'audit Entreprise)",
    ],
    interModuleLinks: ["Comptabilité Entreprise", "Fiscalité Entreprise", "Paie Entreprise"],
  },
  {
    id: "cab-onboarding-mandats",
    space: "CABINET",
    domain: "Portefeuille & Mandats",
    title: "Onboarding Client initié par le Cabinet, Mandats & Lettres de Mission",
    route: "/cabinet/dossiers",
    status: "OPERATIONNEL",
    flowSteps: [
      "Pré-création dossier client & génération de lien d'invitation sécurisé (14j) pour le dirigeant",
      "Suivi des invitations en attente avec copie du lien en 1 clic",
      "Formalisation des mandats, affectation responsable & lettres de mission",
    ],
    interModuleLinks: ["Inscription Entreprise", "Portefeuille Cabinet"],
  },
  {
    id: "cab-feuilles-maitresses",
    space: "CABINET",
    domain: "Révision Comptable",
    title: "Feuilles Maîtresses par Cycles OHADA (N vs N-1) & Seuil de Signification",
    route: "/cabinet/dossiers",
    status: "OPERATIONNEL",
    flowSteps: [
      "Comparatif automatique N vs N-1 sur les 11 cycles SYSCOHADA (écritures validées)",
      "Réglage du seuil de signification (FCFA) & filtre « Écarts significatifs »",
      "Drill-down dépliable par compte & export CSV de la feuille de travail",
    ],
    interModuleLinks: ["Comptabilité Entreprise"],
  },
  {
    id: "cab-revision-visa",
    space: "CABINET",
    domain: "Révision & Certification",
    title: "Validation d'Écritures, Visa Liasse Fiscale, Supervision & Signatures",
    route: "/cabinet/validations",
    status: "OPERATIONNEL",
    flowSteps: [
      "Contrôle comptable, fiscal et paie directement dans la fiche dossier client",
      "Points de revue, checklists de contrôle qualité & circuits de validation",
      "Apposition du visa légal (niveau Signature) sur la liasse fiscale du client",
    ],
    interModuleLinks: ["Comptabilité", "Fiscalité (Liasse)", "RH & Paie"],
  },
  {
    id: "cab-comm-relances",
    space: "CABINET",
    domain: "Relation Client",
    title: "Demandes de Pièces, Relances Auto (@Cron), Messagerie & Coffre-Fort Partagé",
    route: "/cabinet/communication",
    status: "OPERATIONNEL",
    flowSteps: [
      "Création de demandes de pièces avec date limite de réponse",
      "Relance automatique du lundi au vendredi à 08h (@Cron) + bouton manuel < 48h",
      "Messagerie directe & dépôt de justificatifs synchronisés avec l'entreprise",
    ],
    interModuleLinks: ["Paramètres → Cabinet côté Entreprise"],
  },
  {
    id: "cab-honoraires-emecef",
    space: "CABINET",
    domain: "Facturation & Gestion Interne Cabinet",
    title: "Mon Cabinet (Compta/Paie interne), Rentabilité, Balance Âgée & e-MECeF Cabinet",
    route: "/cabinet/suite",
    status: "OPERATIONNEL",
    flowSteps: [
      "Bascule 1-clic « Mon Cabinet » pour tenir la comptabilité, paie et fiscalité internes du cabinet",
      "Rentabilité temps réel par dossier & collaborateur (Temps × Coût horaire vs Honoraires HT)",
      "Balance âgée des honoraires (0–30j / 31–60j / +60j) & relance automatique > 30j",
      "Paramétrage e-MECeF DGI du cabinet (IFU, NIM, Jeton API, Sandbox/Prod) & normalisation honoraires",
    ],
    interModuleLinks: ["Missions Cabinet", "Comptabilité Interne", "Messagerie Client"],
  },
  {
    id: "cab-expert-engine-v24",
    space: "CABINET",
    domain: "Moteur Expert-Comptable V2.4",
    title: "Scanner Audit OHADA, Passage Fiscal IS, DAT/Workpapers, Attestations SHA-256, OCR, Cut-Off & Plaquette SIG",
    route: "/cabinet/suite",
    status: "OPERATIONNEL",
    flowSteps: [
      "Scanner automatique d'audit avant clôture (8 contrôles OHADA + score /100 : caisses 57, attente 471/58, tiers 401/411, cadrage TVA & Paie, immobilisations)",
      "Tableau de passage Résultat Comptable → Résultat Fiscal (réintégrations, déductions, déficits N-1..N-3, calcul IS / IMF / Solde IS)",
      "Dossier Annuel de Travail (DAT), Workpapers, Circularisations tiers avec double visa (Collaborateur + Associé) & export complet",
      "Attestation officielle ONECCA/OHADA scellée cryptographiquement (SHA-256) & imprimable",
      "Boîte de dépôt Pré-compta OCR 1-clic, Assistant Cut-Off (CCA/PCA/FNP/FAE/Provision) + Extourne N+1, Règles bancaires & Lettrage auto 401/411",
      "Plaquette de gestion annuelle (SIG complets, CAF, FR/BFR/TN, DSO/DPO) & Alerte légale automatique OHADA Art. 664 AUSCGIE",
    ],
    interModuleLinks: ["Comptabilité Entreprise", "Fiscalité (TVA/IS)", "RH & Paie", "Immobilisations", "États Financiers"],
  },
  {
    id: "cab-groupes-consolidation",
    space: "CABINET",
    domain: "Entreprises Liées & Groupes",
    title: "Groupes de Sociétés (Holding / Filiales) & Consolidation Multi-Sociétés",
    route: "/cabinet/suite",
    status: "OPERATIONNEL",
    flowSteps: [
      "Création de groupes de sociétés (Holding & Filiales) avec % de détention et méthode de consolidation",
      "Agrégation automatique des balances validées (Produits, Charges, Résultat, Trésorerie)",
      "Détection automatique des soldes intragroupes (comptes 451 / 181 / 458) à éliminer",
    ],
    interModuleLinks: ["Portefeuille Multi-Dossiers", "Comptabilité Entreprises"],
  },
  {
    id: "cab-permanent-juridique-oecca",
    space: "CABINET",
    domain: "Accessoires Cabinet OHADA",
    title: "Dossier Permanent, Secrétariat Juridique (AGO), Attestations OECCA & Reprise Balance N-1",
    route: "/cabinet/suite",
    status: "OPERATIONNEL",
    flowSteps: [
      "Dossier Permanent structuré (Statuts, RCCM, IFU, Baux, Emprunts, PV AG, Organigramme)",
      "Secrétariat Juridique annuel AGO (+6 mois OHADA), affectation du résultat & PV imprimable",
      "Générateur PDF Lettres de Mission & Attestations OECCA (Présentation SYSCOHADA / Régularité fiscale)",
      "Reprise de dossier en 1 clic : Import Balance CSV N-1 avec création auto des comptes & écriture AN",
    ],
    interModuleLinks: ["Comptabilité Entreprise", "Feuilles Maîtresses", "États Financiers"],
  },
  {
    id: "cab-equipe-kyc",
    space: "CABINET",
    domain: "Gouvernance & Déontologie",
    title: "Collaborateurs, Habilitations par Dossier, Conflits d'Intérêts & KYC / LBC-FT",
    route: "/cabinet/deontologie",
    status: "OPERATIONNEL",
    flowSteps: [
      "Gestion équipe cabinet (Associé, Senior, Junior, Stagiaire) & matrice d'habilitations par dossier",
      "Déclarations de conflits d'intérêts & journal d'accès confidentialité",
      "Registre KYC / LBC-FT OECCA (dirigeant, bénéficiaires effectifs, niveau de risque)",
    ],
    interModuleLinks: ["Mode Tenue Complète", "Audit Déontologique"],
  },

  // ===================== PANEL SUPER ADMIN =====================
  {
    id: "adm-dashboard",
    space: "ADMIN",
    domain: "Pilotage Plateforme",
    title: "Tableau de Bord Control Plane & Santé Globale",
    route: "/platform/dashboard",
    status: "OPERATIONNEL",
    flowSteps: [
      "Suivi global des entreprises, cabinets, utilisateurs actifs et volumes",
      "Alertes incidents critiques et état des services",
    ],
    interModuleLinks: ["Tous les tenants"],
  },
  {
    id: "adm-tenants-users",
    space: "ADMIN",
    domain: "Gestion Multi-Tenants",
    title: "Administration des Tenants (Entreprises / Cabinets), Plans & Utilisateurs",
    route: "/platform/tenants",
    status: "OPERATIONNEL",
    flowSteps: [
      "Création, suspension, réactivation et ajustement des quotas/abonnements",
      "Recherche transversale et gestion des comptes utilisateurs multi-tenants",
    ],
    interModuleLinks: ["Authentification", "Quotas & Facturation SaaS"],
  },
  {
    id: "adm-assistance-jit",
    space: "ADMIN",
    domain: "Support & Sécurité",
    title: "Assistance Just-In-Time (JIT) & Bascule Support Tracée",
    route: "/platform/assistance",
    status: "OPERATIONNEL",
    flowSteps: [
      "Ouverture d'une session d'assistance temporaire justifiée sur un tenant client",
      "Traçabilité complète dans le journal d'audit plateforme",
    ],
    interModuleLinks: ["Espace Entreprise", "Journal d'Audit Plateforme"],
  },
  {
    id: "adm-monitoring-crons",
    space: "ADMIN",
    domain: "Opérations & SRE",
    title: "Monitoring Services & Exécution Automatique des Crons (@Cron)",
    route: "/platform/monitoring",
    status: "OPERATIONNEL",
    flowSteps: [
      "Planification réelle @Cron (quotas, santé, purge sessions/logs, échéances, abonnements)",
      "Historique d'exécution et déclenchement manuel à la demande",
    ],
    interModuleLinks: ["Backend NestJS ScheduleModule"],
  },
  {
    id: "adm-audit-catalogue",
    space: "ADMIN",
    domain: "Conformité & Produit",
    title: "Journal d'Audit Plateforme & Catalogue des Fonctionnalités de Bout en Bout",
    route: "/platform/audit",
    status: "OPERATIONNEL",
    flowSteps: [
      "Traçabilité immuable des actions d'administration et support",
      "Référentiel vivant de couverture bout-en-bout des 3 panels (cet écran) avec export CSV",
    ],
    interModuleLinks: ["Entreprise", "Cabinet", "Super Admin"],
  },
];

const SPACE_LABELS: Record<SpaceKey, string> = {
  ENTREPRISE: "Panel Entreprise",
  CABINET: "Panel Cabinet",
  ADMIN: "Panel Super Admin",
};

export function PlatformFeaturesCatalogView() {
  const [spaceFilter, setSpaceFilter] = useState<"ALL" | SpaceKey>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | FeatureStatus>("ALL");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FEATURES_CATALOG.filter((f) => {
      if (spaceFilter !== "ALL" && f.space !== spaceFilter) return false;
      if (statusFilter !== "ALL" && f.status !== statusFilter) return false;
      if (!q) return true;
      return [
        f.title,
        f.domain,
        f.route,
        ...f.flowSteps,
        ...f.interModuleLinks,
        f.remainingNote || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [spaceFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = FEATURES_CATALOG.length;
    const op = FEATURES_CATALOG.filter((f) => f.status === "OPERATIONNEL").length;
    const partial = total - op;
    const bySpace = (sp: SpaceKey) => FEATURES_CATALOG.filter((f) => f.space === sp).length;
    return {
      total,
      op,
      partial,
      rate: Math.round((op / total) * 100),
      entreprise: bySpace("ENTREPRISE"),
      cabinet: bySpace("CABINET"),
      admin: bySpace("ADMIN"),
    };
  }, []);

  const handleExportCsv = () => {
    const header = [
      "Espace",
      "Domaine",
      "Fonctionnalite",
      "Statut",
      "Route",
      "Parcours Bout-en-Bout",
      "Liaisons Inter-Modulaires",
      "Remarques / Reste",
    ];
    const rows = filtered.map((f) => [
      SPACE_LABELS[f.space],
      f.domain,
      f.title,
      f.status === "OPERATIONNEL" ? "Opérationnel" : "Partiel",
      f.route,
      f.flowSteps.join(" -> "),
      f.interModuleLinks.join(", "),
      f.remainingNote || "",
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    void previewAndDownloadFile(
      "\uFEFF" + csv,
      `nexera-catalogue-fonctionnalites-${new Date().toISOString().slice(0, 10)}.csv`,
      {
        title: "Catalogue des Fonctionnalités NEXERA",
        summary: [{ label: "Fonctionnalités", value: `${filtered.length}` }],
      },
    );
  };

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        pageTitle="Catalogue des Fonctionnalités"
        heading="Listing des Fonctionnalités de Bout en Bout (Entreprise, Cabinet & Admin)"
        description="Cartographie exhaustive et temps réel des parcours métier opérationnels, liaisons inter-modulaires et points d'attention de la plateforme NEXERA."
        guidance="Utilisez les filtres par espace ou statut pour préparer une démonstration client, suivre l'avancement produit ou exporter la matrice complète en CSV."
        icon={<Layers className="w-5 h-5" />}
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={handleExportCsv}
            startIcon={<Download className="w-3.5 h-3.5" />}
          >
            Exporter CSV ({filtered.length})
          </Button>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Parcours Bout-en-Bout</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
          <p className="mt-0.5 text-[11px] text-gray-400">
            {stats.entreprise} Entreprise • {stats.cabinet} Cabinet • {stats.admin} Admin
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Opérationnels (Bout-en-Bout)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.op} ({stats.rate}%)
          </p>
          <p className="mt-0.5 text-[11px] text-gray-400">Backend + DB + UI + Audit vérifiés</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Points d&apos;attention / Partiels</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {stats.partial}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-400">Connecteurs externes / paramétrages prod</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Version Plateforme</p>
          <p className="mt-1 text-2xl font-bold text-brand-600 dark:text-brand-400">V2.3</p>
          <p className="mt-0.5 text-[11px] text-gray-400">SYSCOHADA Révisé • CGI Bénin 2026</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un module, un parcours, une liaison (ex : e-MECeF, FEC, Trésorerie, KYC)..."
            className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-800 focus:border-brand-400 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>
        <div className="w-full md:w-52">
          <Select2 value={spaceFilter} onValueChange={(v) => setSpaceFilter(v as any)}>
            <option value="ALL">Tous les espaces ({stats.total})</option>
            <option value="ENTREPRISE">Panel Entreprise ({stats.entreprise})</option>
            <option value="CABINET">Panel Cabinet ({stats.cabinet})</option>
            <option value="ADMIN">Panel Super Admin ({stats.admin})</option>
          </Select2>
        </div>
        <div className="w-full md:w-48">
          <Select2 value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <option value="ALL">Tous les statuts</option>
            <option value="OPERATIONNEL">Opérationnel ({stats.op})</option>
            <option value="PARTIEL">Partiel / À affiner ({stats.partial})</option>
          </Select2>
        </div>
      </div>

      {/* Listing détaillé */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700">
            Aucune fonctionnalité ne correspond à vos critères de recherche.
          </div>
        ) : (
          filtered.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-3"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        f.space === "ENTREPRISE"
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                          : f.space === "CABINET"
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                            : "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300"
                      }`}
                    >
                      {SPACE_LABELS[f.space]}
                    </span>
                    <span className="text-xs font-medium text-gray-500">{f.domain}</span>
                    {f.status === "OPERATIONNEL" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Opérationnel
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        <Wrench className="h-3 w-3" />
                        Partiel / Connecteur prod
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                    {f.title}
                  </h3>
                </div>

                <Link
                  href={f.route}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <span className="font-mono">{f.route}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Étapes de bout en bout */}
              <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {f.flowSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-gray-50/80 px-3 py-2 text-gray-700 dark:bg-gray-800/40 dark:text-gray-300"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              {/* Liaisons inter-modulaires & remarques */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-xs dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                  <span className="font-medium text-gray-500">Liaisons :</span>
                  {f.interModuleLinks.map((link) => (
                    <span
                      key={link}
                      className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      {link}
                    </span>
                  ))}
                </div>
                {f.remainingNote && (
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    ⚠ {f.remainingNote}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
