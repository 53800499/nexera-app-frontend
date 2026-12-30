"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  Landmark,
  Layers,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";

interface DocSection {
  id: string;
  badge: string;
  title: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
  steps: Array<{ title: string; detail: string }>;
  tip: string;
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: "demarrage",
    badge: "01 - PRISE EN MAIN",
    title: "Démarrage, Paramètres Entreprise & Devise FCFA",
    summary:
      "Configurez votre espace en moins de 2 minutes : informations légales (IFU, RCCM, adresse), devise par défaut (FCFA / XOF) et exercice comptable actif.",
    icon: Layers,
    steps: [
      {
        title: "Création de l'espace Entreprise ou Cabinet",
        detail:
          "Choisissez votre profil lors de l'inscription (/signup?type=company ou cabinet). Votre espace est isolé (multi-tenant) et immédiatement prêt.",
      },
      {
        title: "Paramètres généraux & Devise",
        detail:
          "Dans Paramètres -> Entreprise, modifiez à tout moment votre raison sociale, IFU et coordonnées. La devise par défaut est XOF (FCFA) sur tout le système.",
      },
      {
        title: "Plan comptable SYSCOHADA",
        detail:
          "Initialisez le plan comptable SYSCOHADA révisé en 1 clic ou importez votre propre plan au format CSV/Excel.",
      },
    ],
    tip: "L'exercice ouvert le plus récent est automatiquement sélectionné par défaut sur l'ensemble des vues comptables.",
  },
  {
    id: "ecritures",
    badge: "02 - COMPTABILITÉ COURANTE",
    title: "Journaux, Saisie d'Écritures & File de Validation",
    summary:
      "Saisissez vos pièces dans les journaux auxiliaires (AC, VE, BQ, CA, OD), créez un tiers 411/401 à la volée et suivez le statut de chaque écriture.",
    icon: BookOpen,
    steps: [
      {
        title: "Saisie multi-lignes avec contrôle d'équilibre",
        detail:
          "Saisissez vos montants au Débit et au Crédit (y compris des valeurs négatives pour les avoirs ou régularisations). L'équilibre Débit = Crédit est vérifié en direct.",
      },
      {
        title: "Création rapide Client (411) / Fournisseur (401)",
        detail:
          "Si vous imputéz un compte 411 ou 401 inexistant, créez la fiche tiers directement dans le formulaire de saisie sans quitter l'écran.",
      },
      {
        title: "Soumission & File de validation",
        detail:
          "Toutes vos écritures (Brouillons, En attente, Validées, Rejetées) restent visibles dans Journaux & Saisie d'Écritures via les filtres de statut. La modification de la date met automatiquement à jour la période et l'exercice.",
      },
    ],
    tip: "Les colonnes Débit et Crédit du journal affichent des montants numériques purs pour une lecture comptable plus rapide.",
  },
  {
    id: "cloture",
    badge: "03 - CLÔTURE & EXERCICES",
    title: "Clôture d'Exercice & Reprise des À-Nouveaux (121 / 129)",
    summary:
      "Clôturez un exercice en respectant l'intangibilité OHADA et transférez automatiquement les soldes de bilan ainsi que le résultat net vers le nouvel exercice.",
    icon: RefreshCw,
    steps: [
      {
        title: "Clôture de l'exercice N",
        detail:
          "Depuis Clôtures & Exercices, lancez la clôture annuelle. Les écritures de l'exercice N sont scellées.",
      },
      {
        title: "Génération automatique des À-Nouveaux (Journal AN)",
        detail:
          "Ouvrez l'exercice N+1 puis cliquez sur « Reprendre les À-Nouveaux ». Les soldes des classes 1 à 5 sont repris automatiquement.",
      },
      {
        title: "Affectation automatique du Résultat Net en Report à Nouveau",
        detail:
          "Le résultat net de l'exercice précédent (soldes 13x et classes 6/7/8) est automatiquement reclassé en compte 121 (Report à nouveau créditeur) ou 129 (Report à nouveau débiteur).",
      },
    ],
    tip: "Vous pouvez relancer la reprise des à-nouveaux sur un même exercice si une écriture de régularisation a été passée avant clôture définitive : NEXERA met à jour l'écriture AN sans doublon.",
  },
  {
    id: "immobilisations",
    badge: "04 - ACTIFS & AMORTISSEMENTS",
    title: "Immobilisations, Acquisitions & Dotations OD (681 / 28x)",
    summary:
      "Enregistrez vos immobilisations avec leurs comptes SYSCOHADA et générez automatiquement les écritures d'acquisition et de dotations aux amortissements.",
    icon: Landmark,
    steps: [
      {
        title: "Création de l'immobilisation",
        detail:
          "Sélectionnez le compte d'actif (2x), le compte d'amortissement (28x/29x), le compte de dotation (681x) et la contrepartie (404/521/571). Une écriture OD d'acquisition (ACQ-IMM-*) est générée automatiquement.",
      },
      {
        title: "Calcul & Comptabilisation des Dotations",
        detail:
          "Cliquez sur « Générer les dotations » pour l'exercice souhaité : NEXERA crée et valide automatiquement l'écriture OD 681x / 28x.",
      },
      {
        title: "Répercussion immédiate dans les États Financiers",
        detail:
          "La colonne Amort/Prov du Bilan Actif, les charges de dotations du Compte de Résultat et les Notes 3C/3D sont immédiatement alimentés.",
      },
    ],
    tip: "Pensez à générer les dotations de l'exercice N avant de lancer la reprise des à-nouveaux vers N+1.",
  },
  {
    id: "etats-dgi",
    badge: "05 - LIASSE FISCALE DGI",
    title: "États Financiers Officiels DGI (67 Feuilles Excel & PDF)",
    summary:
      "Générez le classeur officiel DGI Système Normal (67 feuilles) ou SMT (9 feuilles) avec préservation intégrale des formules Excel natives.",
    icon: FileSpreadsheet,
    steps: [
      {
        title: "Vérification de l'équilibre en direct",
        detail:
          "Ouvrez Comptabilité -> États Financiers. Vérifiez les indicateurs Total Actif, Total Passif, Résultat Net et l'équilibre Actif = Passif.",
      },
      {
        title: "Aperçu obligatoire avant export",
        detail:
          "Avant tout téléchargement PDF ou Excel, NEXERA affiche un aperçu structuré pour contrôler vos données et éviter toute erreur d'envoi.",
      },
      {
        title: "Export Excel DGI 67 feuilles",
        detail:
          "Le fichier généré remplit dynamiquement GARDE, FICHE R1 à R4, BILAN, RESULTAT, TFT et NOTE 1 à 35 tout en gardant toutes les formules natives actives.",
      },
    ],
    tip: "Tous les nombres exportés en PDF utilisent un formatage compatible sans caractères parasites.",
  },
  {
    id: "fec",
    badge: "06 - CONTRÔLE FISCAL",
    title: "Export FEC Conforme Arrêté N°1085 (CSV, TXT Tabulé, TXT Pipe)",
    summary:
      "Produisez votre Fichier des Écritures Comptables aux 18 champs réglementaires avec prévisualisation et empreinte SHA-256.",
    icon: ShieldCheck,
    steps: [
      {
        title: "Choix de l'exercice et du format de délimitation",
        detail:
          "Sélectionnez votre exercice puis choisissez CSV (;), TXT tabulé (Tab) ou TXT pipe (|).",
      },
      {
        title: "Aperçu des 25 premières lignes",
        detail:
          "Contrôlez les 18 colonnes réglementaires (JournalCode, EcritureNum, CompteNum, Debit, Credit, etc.) directement dans la fenêtre d'aperçu.",
      },
      {
        title: "Téléchargement & Scellement SHA-256",
        detail:
          "Téléchargez le fichier conforme nommé automatiquement avec votre IFU et la date de clôture.",
      },
    ],
    tip: "Chaque génération FEC est archivée dans l'historique avec son empreinte SHA-256 pour preuve d'intégrité.",
  },
  {
    id: "facturation",
    badge: "07 - FLUX COMMERCIAUX & CASH",
    title: "Facturation e-MECeF, Encaissements & Trésorerie Classe 5",
    summary:
      "Une chaîne 100% connectée : chaque facture et chaque encaissement met à jour automatiquement votre comptabilité et votre tableau de bord.",
    icon: Receipt,
    steps: [
      {
        title: "Devis -> Commande -> Facture e-MECeF",
        detail:
          "Créez un devis, convertissez-le en facture normalisée e-MECeF et envoyez le lien du portail client.",
      },
      {
        title: "Encaissement & Liaison inverse",
        detail:
          "L'enregistrement d'un règlement lettre le compte client 411 et crédite la trésorerie Classe 5. Inversement, une écriture comptable sur 411/521/571 se synchronise avec les modules Encaissements, Factures et Dashboard.",
      },
    ],
    tip: "Le prévisionnel de trésorerie 30 / 60 / 90 jours combine vos soldes Classe 5 réels et vos factures à échéance.",
  },
  {
    id: "cabinet-securite",
    badge: "08 - CABINET & SÉCURITÉ",
    title: "Liaison Entreprise - Cabinet Expert-Comptable & Sécurité IP",
    summary:
      "Collaborez sans échange de fichiers avec votre expert-comptable tout en garantissant une traçabilité bancaire sur chaque session.",
    icon: Lock,
    steps: [
      {
        title: "Invitation & Mandat Cabinet",
        detail:
          "Le cabinet invite l'entreprise depuis son Espace Cabinet. Si l'entreprise possède déjà un compte NEXERA, elle accepte simplement le mandat dans Paramètres -> Mon Cabinet.",
      },
      {
        title: "Session active unique",
        detail:
          "Pour prévenir le partage de compte, une seule session active est autorisée par utilisateur à la fois.",
      },
      {
        title: "Journal d'Audit avec IP & Description",
        detail:
          "Chaque action sensible enregistre l'utilisateur, la date, la description métier et l'adresse IP réelle dans les détails d'audit.",
      },
    ],
    tip: "Les rôles et permissions (RBAC) couvrent l'ensemble des modules, y compris Achats, Immobilisations, Trésorerie et Analytique.",
  },
];

export function NexeraDocumentationView() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = Boolean(user);
  const workspaceHref =
    user?.isSuperAdmin && (!user?.tenantId || user.tenantId === "platform")
      ? "/platform/dashboard"
      : user?.workspace === "cabinet" || user?.tenantType === "cabinet"
        ? "/cabinet"
        : "/";

  const [query, setQuery] = useState("");
  const [activeDocId, setActiveDocId] = useState<string>(DOC_SECTIONS[0].id);

  useEffect(() => {
    const onScroll = () => {
      for (const sec of [...DOC_SECTIONS].reverse()) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= 160) {
          setActiveDocId(sec.id);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_SECTIONS;
    return DOC_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.tip.toLowerCase().includes(q) ||
        s.steps.some(
          (st) => st.title.toLowerCase().includes(q) || st.detail.toLowerCase().includes(q),
        ),
    );
  }, [query]);

  return (
    <div className="min-h-screen bg-slate-50 text-[#0A2540] antialiased scroll-smooth">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link href="/accueil" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF] to-[#4338CA] text-white font-black text-lg shadow-sm">
              N
            </span>
            <div>
              <span className="block text-lg font-extrabold leading-none tracking-tight text-[#0A2540]">
                NEXERA
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-slate-500">
                DOCUMENTATION FONCTIONNELLE
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold">
            <Link
              href="/accueil"
              className="rounded-full px-3.5 py-2 text-[#425466] hover:bg-slate-100 hover:text-[#0A2540] transition"
            >
              Vitrine
            </Link>
            <Link
              href="/fonctionnalites"
              className="rounded-full px-3.5 py-2 text-[#425466] hover:bg-slate-100 hover:text-[#0A2540] transition"
            >
              Fonctionnalités
            </Link>
            <Link
              href="/documentation"
              aria-current="page"
              className="rounded-full bg-[#635BFF]/10 px-3.5 py-2 text-[#635BFF]"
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
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5248FF] transition"
              >
                Démarrer
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* En-tête Documentation */}
      <section className="relative overflow-hidden bg-[#0A2540] text-white py-12 lg:py-16">
        <div
          aria-hidden="true"
          className="vitrine-aurora-reverse pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-[#00D4FF]/30 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <Link
            href="/accueil"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à la vitrine NEXERA
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Documentation fonctionnelle NEXERA
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
            Procédures pas-à-pas, règles comptables SYSCOHADA, génération de la liasse DGI 67
            feuilles, export FEC Arrêté N°1085 et collaboration Entreprise-Cabinet.
          </p>

          <div className="mt-6 relative max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans la documentation (ex. 121/129, 681, FEC, e-MECeF...)"
              className="w-full rounded-full border border-white/20 bg-white/10 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-300 backdrop-blur-md focus:border-[#00D4FF] focus:outline-none focus:ring-2 focus:ring-[#00D4FF]/30"
            />
          </div>
        </div>
      </section>

      {/* Corps Documentation avec sommaire latéral fixe jusqu'à la fin de la colonne droite */}
      <div className="mx-auto max-w-6xl px-6 py-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Sommaire sticky */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <div className="max-h-[calc(100vh-7.5rem)] overflow-y-auto custom-scrollbar rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-2 pb-2">
              Sommaire fonctionnel
            </div>
            <nav aria-label="Sommaire documentation" className="space-y-1">
              {DOC_SECTIONS.map((sec) => {
                const isActive = activeDocId === sec.id;
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    aria-current={isActive ? "location" : undefined}
                    className={`block rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                      isActive
                        ? "bg-[#635BFF]/10 text-[#635BFF] border-l-2 border-[#635BFF]"
                        : "text-[#425466] hover:bg-slate-100 hover:text-[#0A2540]"
                    }`}
                  >
                    {sec.badge} · {sec.title.split(",")[0]}
                  </a>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-slate-100 pt-4 px-2">
              <Link
                href="/fonctionnalites"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#635BFF] hover:underline"
              >
                Parcourir toutes les fonctionnalités
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Contenu des guides */}
        <main className="lg:col-span-8 xl:col-span-9 space-y-6">
          {filteredSections.map((sec) => {
            const Icon = sec.icon;
            return (
              <section
                key={sec.id}
                id={sec.id}
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#635BFF]/10 text-[#635BFF]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#635BFF]">
                      {sec.badge}
                    </span>
                    <h2 className="mt-0.5 text-xl font-extrabold text-[#0A2540]">
                      {sec.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#425466] leading-relaxed">
                      {sec.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {sec.steps.map((st, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center gap-2 text-sm font-bold text-[#0A2540]">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#635BFF] text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        {st.title}
                      </div>
                      <p className="mt-1.5 pl-7 text-xs leading-relaxed text-[#425466]">
                        {st.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <div>
                    <strong className="font-bold">Bonne pratique :</strong> {sec.tip}
                  </div>
                </div>
              </section>
            );
          })}
        </main>
      </div>
    </div>
  );
}
