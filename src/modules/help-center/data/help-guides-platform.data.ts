import { HelpArticle } from "../types/help-center.types";

export const PLATFORM_HELP_ARTICLES: HelpArticle[] = [
  {
    id: "platform-01-dashboard",
    chapterNumber: "Admin 01",
    title: "Tableau de Bord Control Plane & Indicateurs Globaux",
    category: "platform",
    categoryLabel: "Administration Plateforme",
    route: "/platform/dashboard",
    summary:
      "Superviser en temps réel la croissance des organisations (Entreprises et Cabinets), les comptes utilisateurs actifs/bloqués, les sessions d'assistance JIT ouvertes et les incidents en cours.",
    readTime: "3 min",
    prerequisites: [
      "Disposer d'un compte Super Administrateur authentifié sur /platform/login.",
    ],
    steps: [
      {
        title: "Analyser les KPI globaux (/platform/dashboard)",
        content:
          "Vérifiez en un coup d'œil le nombre total d'organisations actives/suspendues, le nombre d'utilisateurs actifs/bloqués, les sessions d'assistance JIT actives et le compteur d'incidents ouverts.",
      },
      {
        title: "Surveiller les dernières inscriptions et activités critiques",
        content:
          "Consultez la liste des organisations récemment créées et le flux d'audit récent pour détecter immédiatement toute anomalie ou action sensible.",
      },
      {
        title: "Accéder en 1 clic aux écrans d'intervention",
        content:
          "Depuis le menu latéral ou les raccourcis, basculez vers Organisations (Tenants), Utilisateurs Globaux, Assistance JIT ou Santé & Incidents selon le ticket client.",
      },
    ],
    expectedOutcome:
      "Vous disposez d'une vision consolidée de l'état opérationnel de Nexera ERP avant toute intervention support.",
    nextGuideIds: ["platform-02-tenants", "platform-03-users", "platform-04-assistance-jit"],
    tags: ["platform", "super admin", "dashboard", "kpi", "control plane", "supervision"],
  },
  {
    id: "platform-02-tenants",
    chapterNumber: "Admin 02",
    title: "Organisations (Entreprises & Cabinets), Quotas, Modules & Liens Cabinet ↔ Entreprises",
    category: "platform",
    categoryLabel: "Administration Plateforme",
    route: "/platform/tenants",
    summary:
      "Créer une entreprise ou un cabinet, filtrer par type et statut, ajuster les quotas (utilisateurs, stockage, modules Nexera), inspecter les relations Cabinet ↔ Entreprises et suspendre/réactiver une organisation.",
    readTime: "5 min",
    prerequisites: [
      "Rôle Super Administrateur actif.",
    ],
    steps: [
      {
        title: "Filtrer les Entreprises et les Cabinets (/platform/tenants)",
        content:
          "Utilisez le filtre Type (Tous les types, Entreprises, Cabinets), le filtre Statut (Actives, Suspendues) et la recherche par nom ou UUID pour isoler rapidement l'organisation concernée.",
      },
      {
        title: "Créer une nouvelle organisation avec son administrateur initial",
        content:
          "Cliquez sur '+ Créer une entreprise', choisissez la structure (Entreprise Standard ou Cabinet d'expertise), définissez les quotas et les vrais modules Nexera (Facturation, Comptabilité, Fiscalité, RH & Paie, Notes de Frais, Stocks, CRM, Espace Cabinet), puis renseignez le compte administrateur initial.",
      },
      {
        title: "Inspecter les Détails, Quotas & Relations Cabinet ↔ Entreprises",
        content:
          "Cliquez sur « Détails & Quotas » pour consulter les quotas utilisés, modifier les modules activés, voir le Code d'invitation cabinet et inspecter la section « Entreprises Clientes Mandatées » ou « Cabinets Comptables Autorisés » (avec bouton « Voir fiche » pour naviguer d'une fiche à l'autre sans ouvrir d'assistance JIT).",
      },
      {
        title: "Suspendre ou réactiver une organisation en cas d'impayé ou d'abus",
        content:
          "Cliquez sur « Suspendre » avec un motif obligatoire : toutes les sessions actives de cette organisation sont révoquées immédiatement. La réactivation se fait en 1 clic avec confirmation modale et journalisation d'audit.",
      },
    ],
    expectedOutcome:
      "Chaque entreprise et cabinet dispose de ses quotas exacts, de ses modules autorisés et d'un diagnostic clair de ses liaisons Cabinet ↔ Entreprises.",
    troubleshooting: [
      {
        problem: "Un cabinet ne voit pas une entreprise cliente dans son portefeuille",
        solution:
          "Ouvrez « Détails & Quotas » sur la fiche du cabinet ou de l'entreprise et vérifiez la section Relations Cabinet ↔ Entreprises : si aucun lien n'apparaît, l'entreprise n'a pas encore validé le code d'invitation du cabinet dans Paramètres → Cabinet.",
      },
    ],
    nextGuideIds: ["platform-03-users", "platform-04-assistance-jit"],
    tags: ["tenants", "entreprises", "cabinets", "quotas", "modules", "suspension", "liens cabinet", "export csv"],
  },
  {
    id: "platform-03-users",
    chapterNumber: "Admin 03",
    title: "Annuaire Global Utilisateurs, Déblocage, Reset 2FA & Réinitialisation Mot de Passe",
    category: "platform",
    categoryLabel: "Administration Plateforme",
    route: "/platform/users",
    summary:
      "Rechercher un utilisateur dans n'importe quelle entreprise ou cabinet, débloquer un compte, forcer la déconnexion des sessions actives, réinitialiser une 2FA perdue ou réinitialiser un mot de passe.",
    readTime: "4 min",
    prerequisites: [
      "Vérification préalable de l'identité du demandeur (ticket support ou contact officiel de l'organisation).",
    ],
    steps: [
      {
        title: "Retrouver le compte utilisateur (/platform/users)",
        content:
          "Recherchez par nom, prénom, adresse e-mail ou filtrez par statut (Actifs / Bloqués) pour identifier immédiatement le compte et son organisation de rattachement.",
      },
      {
        title: "Réinitialiser le mot de passe (E-mail ou Manuel)",
        content:
          "Cliquez sur l'action de réinitialisation de mot de passe : vous pouvez soit déclencher l'envoi d'un lien sécurisé par e-mail (Brevo), soit définir un mot de passe temporaire manuel en cas d'urgence.",
      },
      {
        title: "Réinitialiser une 2FA perdue ou forcer la déconnexion",
        content:
          "• Si un utilisateur a perdu son téléphone d'authentification, cliquez sur « Reset 2FA » après vérification d'identité.\n• En cas de suspicion de compromission de compte, cliquez sur « Forcer déconnexion » pour révoquer immédiatement tous ses jetons actifs, puis bloquez le compte si nécessaire.",
      },
      {
        title: "Consulter le journal d'activité d'un utilisateur",
        content:
          "Ouvrez la fiche d'activité de l'utilisateur pour vérifier sa dernière date/IP de connexion et ses actions récentes.",
      },
    ],
    expectedOutcome:
      "L'incident d'accès de l'utilisateur (mot de passe oublié, 2FA perdue, compte compromis) est résolu en quelques secondes avec trace d'audit complète.",
    warning: "Ne réinitialisez jamais la 2FA ou le mot de passe d'un dirigeant ou d'un associé cabinet sans confirmation formelle via un canal vérifié.",
    nextGuideIds: ["platform-04-assistance-jit", "platform-06-audit"],
    tags: ["utilisateurs", "mot de passe", "reset 2fa", "déconnexion forcée", "blocage", "support compte"],
  },
  {
    id: "platform-04-assistance-jit",
    chapterNumber: "Admin 04",
    title: "Assistance Contrôlée JIT (Support Direct Entreprises & Cabinets)",
    category: "platform",
    categoryLabel: "Administration Plateforme",
    route: "/platform/assistance",
    summary:
      "Initier une session d'assistance temporaire (Just-In-Time) dans l'espace d'une entreprise OU d'un cabinet avec référence ticket et justification obligatoire, intervenir en direct et révoquer la session dès la résolution.",
    readTime: "4 min",
    prerequisites: [
      "Disposer d'une référence de ticket support (ex. TICKET-2026-042) et d'une autorisation explicite du client.",
    ],
    steps: [
      {
        title: "Initier une session JIT (/platform/assistance)",
        content:
          "Sélectionnez l'organisation cible (Entreprise ou Cabinet), renseignez la référence de ticket, le motif détaillé de l'intervention et la durée souhaitée (15 à 60 minutes max), puis cliquez sur « Initier la session ».",
      },
      {
        title: "Rejoindre l'espace cible en 1 clic",
        content:
          "Cliquez sur « Rejoindre la session » : Nexera détecte automatiquement s'il s'agit d'une Entreprise (bascule vers `/`) ou d'un Cabinet (bascule vers `/cabinet`), sauvegarde votre session Super Admin et affiche un bandeau d'assistance actif.",
      },
      {
        title: "Diagnostiquer le problème et revenir / révoquer la session",
        content:
          "Dès que le diagnostic ou le déblocage est terminé, quittez l'assistance pour revenir sur `/platform/assistance` et cliquez sur « Révoquer » afin de clôturer la session immédiatement sans attendre son expiration automatique.",
      },
    ],
    expectedOutcome:
      "Vous pouvez reproduire et résoudre n'importe quel problème client (Entreprise ou Cabinet) sans jamais demander le mot de passe d'un utilisateur, sous traçabilité intégrale.",
    troubleshooting: [
      {
        problem: "La session JIT a expiré en cours d'intervention",
        solution:
          "Les sessions JIT sont volontairement éphémères (60 min max) par sécurité. Initiez une nouvelle session avec la même référence ticket si l'intervention doit se poursuivre.",
      },
    ],
    nextGuideIds: ["platform-06-audit", "platform-05-monitoring-ops"],
    warning: "Toute ouverture, utilisation et révocation de session JIT est enregistrée de façon inaltérable dans le Journal d'Audit Plateforme.",
    tags: ["assistance", "jit", "support", "impersonation", "ticket", "cabinet", "entreprise"],
  },
  {
    id: "platform-05-monitoring-ops",
    chapterNumber: "Admin 05",
    title: "Santé Système, Crons Exécutables, Sauvegardes, Maintenance & Diffusion Globale",
    category: "platform",
    categoryLabel: "Administration Plateforme",
    route: "/platform/monitoring",
    summary:
      "Surveiller PostgreSQL, Brevo et le runtime NestJS, déclarer et résoudre les incidents, exécuter et auditer les tâches de fond (Crons), déclencher des snapshots DB, activer le mode maintenance et diffuser des annonces globales.",
    readTime: "5 min",
    steps: [
      {
        title: "Onglet 1 — Diagnostic Système, Services Externes & Incidents",
        content:
          "Contrôlez la latence réelle de PostgreSQL, la mémoire RSS, l'uptime NestJS et la disponibilité de Brevo et du stockage. En cas d'anomalie, cliquez sur « Déclarer un Incident » et suivez son statut jusqu'à « Résolu ».",
      },
      {
        title: "Onglet 2 — Tâches de Fond (Crons) & Sauvegardes PostgreSQL",
        content:
          "• Crons : consultez la dernière exécution réelle, la durée en ms et le résumé de chaque tâche (purge sessions JIT expirées, contrôle télémétrie, intégrité audit, échéances fiscales/cabinets, factures échues) et cliquez sur « Exécuter » pour lancer une tâche immédiatement.\n• Sauvegardes : déclenchez un instantané manuel tracé et vérifiez l'historique réel des snapshots.",
      },
      {
        title: "Onglet 3 — Mode Maintenance & Diffusion Globale (Broadcast)",
        content:
          "• Mode Maintenance : bloquez temporairement l'accès standard à l'ERP lors d'une mise à jour critique tout en gardant l'accès Super Admin ouvert.\n• Diffusion Globale : publiez une bannière d'information ou d'alerte (INFO, WARNING, ALERT) visible immédiatement par tous les utilisateurs Entreprises et Cabinets.",
      },
    ],
    expectedOutcome:
      "L'infrastructure est surveillée en temps réel, les opérations de maintenance sont maîtrisées et les utilisateurs sont informés proactivement.",
    warning: "L'activation du Mode Maintenance empêche immédiatement toute connexion des entreprises et cabinets : prévenez toujours vos utilisateurs à l'avance via une Diffusion Globale.",
    nextGuideIds: ["platform-06-audit", "platform-01-dashboard"],
    tags: ["monitoring", "santé", "incidents", "crons", "sauvegardes", "backups", "maintenance", "broadcast", "diffusion"],
  },
  {
    id: "platform-06-audit",
    chapterNumber: "Admin 06",
    title: "Journal d'Audit Plateforme Inaltérable (Append-Only)",
    category: "platform",
    categoryLabel: "Administration Plateforme",
    route: "/platform/audit",
    summary:
      "Consulter et filtrer l'historique inaltérable de toutes les actions Super Admin (créations/suspensions de tenants, modifications de quotas, resets 2FA/mots de passe, sessions JIT, crons, backups et maintenance).",
    readTime: "3 min",
    steps: [
      {
        title: "Filtrer les événements sensibles (/platform/audit)",
        content:
          "Filtrez par type d'action (ex. TENANT_SUSPENDED, ASSISTANCE_INITIATED, CRON_EXECUTED, MAINTENANCE_MODE_ENABLED), par entité cible (Tenant, User, CronJob, Database, Platform) ou par mot-clé.",
      },
      {
        title: "Vérifier l'auteur, l'adresse IP et les détails techniques",
        content:
          "Chaque ligne conserve l'e-mail du Super Admin opérateur, l'horodatage exact, l'adresse IP et le détail structuré de l'opération. Aucune entrée ne peut être modifiée ni supprimée (journal append-only).",
      },
    ],
    expectedOutcome:
      "Vous disposez d'une piste d'audit complète et opposable pour toute revue de sécurité ou demande de conformité.",
    nextGuideIds: ["platform-01-dashboard", "platform-04-assistance-jit"],
    tags: ["audit", "append-only", "traçabilité", "sécurité", "conformité", "logs"],
  },
];
