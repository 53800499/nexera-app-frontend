import { HelpArticle } from "../types/help-center.types";

export const COMPTABILITE_HELP_ARTICLES: HelpArticle[] = [
  {
    id: "compta-01-dashboard-exercices",
    chapterNumber: "Compta 01",
    title: "Tableau de Bord Comptable, Exercices & Reprise de Balance",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/exercices",
    legalRef: "AUDCIF OHADA • SYSCOHADA Révisé",
    summary:
      "Ouvrir un exercice comptable, initialiser le plan comptable de l'entreprise, reprendre une balance d'ouverture (migration) et piloter la clôture annuelle.",
    readTime: "4 min",
    prerequisites: [
      "Avoir configuré la fiche société (IFU, devise XOF) dans Paramètres → Entreprise.",
      "Disposer d'un rôle Comptable ou Administrateur.",
    ],
    steps: [
      {
        title: "Ouvrir le premier exercice comptable",
        content:
          "Rendez-vous dans Comptabilité → Exercices (/comptabilite/exercices) et cliquez sur '+ Nouvel Exercice'. Saisissez le code (ex. EX2026), les dates de début et de fin (ex. 01/01/2026 au 31/12/2026) puis validez.",
      },
      {
        title: "Initialiser le Plan Comptable SYSCOHADA",
        content:
          "Si votre entreprise démarre sur Nexera, un bandeau vous propose soit de charger le plan comptable SYSCOHADA officiel par défaut (443 comptes), soit d'importer votre propre fichier Excel dans Plan Comptable (/comptabilite/plan-comptable).",
      },
      {
        title: "Reprendre une comptabilité existante (Migration)",
        content:
          "Dans Comptabilité → Migration (/comptabilite/migration), importez votre balance de clôture N-1 afin de générer automatiquement les écritures d'A-Nouveaux (journal AN) équilibrées.",
      },
      {
        title: "Clôturer un exercice en fin d'année",
        content:
          "Une fois toutes les écritures validées et les états financiers contrôlés, revenez sur Exercices (/comptabilite/exercices) pour lancer la clôture définitive et le report à nouveau vers N+1.",
      },
    ],
    expectedOutcome:
      "Votre exercice est au statut OUVERT, votre plan comptable SYSCOHADA est prêt et vous pouvez saisir ou recevoir les écritures automatiques des autres modules.",
    troubleshooting: [
      {
        problem: "Impossible de saisir une écriture : « Aucun exercice ouvert »",
        solution:
          "Ouvrez Comptabilité → Exercices (/comptabilite/exercices) et créez ou rouvrez l'exercice couvrant la date de votre pièce.",
      },
      {
        problem: "Mon plan comptable est vide lors de la première connexion",
        solution:
          "Allez sur Comptabilité → Plan Comptable (/comptabilite/plan-comptable) et cliquez sur 'Charger le plan SYSCOHADA par défaut' ou 'Importer Excel'.",
      },
    ],
    nextGuideIds: ["compta-02-plan-comptable", "compta-03-saisie-ecritures"],
    tips: "Utilisez le Tableau de Bord Comptable (/comptabilite) pour vérifier en un coup d'œil le nombre d'écritures en attente de validation et l'avancement des travaux de révision.",
    tags: ["comptabilité", "exercice", "ouverture", "clôture", "migration", "reprise", "a-nouveaux", "syscohada"],
  },
  {
    id: "compta-02-plan-comptable",
    chapterNumber: "Compta 02",
    title: "Plan Comptable SYSCOHADA : Modèle Officiel, Import Excel & Comptes Imputables",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/plan-comptable",
    legalRef: "AUDCIF OHADA (Classes 1 à 8) • Règle EF-002",
    summary:
      "Charger le plan SYSCOHADA par défaut, importer un plan comptable personnalisé depuis Excel/CSV et distinguer les comptes de regroupement des comptes imputables.",
    readTime: "4 min",
    prerequisites: [
      "Si vous importez un fichier Excel/CSV personnalisé : prévoyez au minimum une colonne Numéro de compte et une colonne Libellé.",
    ],
    steps: [
      {
        title: "Option A — Charger le plan SYSCOHADA officiel en 1 clic",
        content:
          "Sur Plan Comptable (/comptabilite/plan-comptable), cliquez sur 'Utiliser le plan par défaut' pour installer immédiatement le référentiel SYSCOHADA complet (443 comptes classés et prêts à l'emploi).",
      },
      {
        title: "Option B — Importer votre propre plan comptable Excel/CSV",
        content:
          "Cliquez sur 'Importer un Plan Comptable', sélectionnez votre fichier (.xlsx, .xls ou .csv). Nexera détecte automatiquement la ligne d'en-tête et normalise les numéros de comptes. Après import, les consignes de format se replient automatiquement pour afficher directement vos comptes importés.",
      },
      {
        title: "Comprendre la règle des comptes de regroupement vs imputables",
        content:
          "Les comptes racines/regroupements (ex. 41, 411, 52) servent à structurer les états financiers et ne peuvent pas recevoir d'écritures directes. Seuls les comptes de détail (imputables, ex. 411100, 521100) sont utilisables en saisie.",
      },
      {
        title: "Créer ou ajuster un compte manuellement",
        content:
          "Cliquez sur '+ Nouveau Compte' pour ajouter un sous-compte analytique ou auxiliaire en respectant la classe SYSCOHADA (classes 1 à 8).",
      },
    ],
    expectedOutcome:
      "Votre plan comptable est chargé, hiérarchisé par classes et tous vos comptes de détail sont disponibles dans la saisie d'écritures.",
    troubleshooting: [
      {
        problem: "Erreur à l'import : « Seuls les comptes de classe 4 peuvent comporter des lettres »",
        solution:
          "Vérifiez que votre fichier Excel ne contient pas de lignes de titre ou de texte dans la colonne Numéro de compte. Seuls les comptes tiers (classe 4, ex. 411CLI01) acceptent des caractères alphanumériques.",
      },
      {
        problem: "Je ne peux pas sélectionner un compte lors d'une saisie d'écriture",
        solution:
          "Ce compte est probablement un compte de regroupement (non imputable). Sélectionnez ou créez un sous-compte de détail rattaché (ex. 521100 au lieu de 52).",
      },
    ],
    nextGuideIds: ["compta-03-saisie-ecritures", "compta-05-flux-evenements"],
    tips: "Conservez les numéros de comptes SYSCOHADA standard sur les 4 premiers chiffres afin que le mapping automatique des États Financiers (Bilan, Compte de Résultat, Notes Annexes) reste 100% exact.",
    tags: ["plan comptable", "syscohada", "import excel", "regroupement", "imputable", "ef-002", "comptes"],
  },
  {
    id: "compta-03-saisie-ecritures",
    chapterNumber: "Compta 03",
    title: "Saisie d'Écritures, Modèles Récurrents & Contre-passation (Extourne)",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/ecritures",
    legalRef: "AUDCIF Art. 17 à 20 • Principe de la Partie Double",
    summary:
      "Saisir des écritures comptables équilibrées, créer et réutiliser des modèles de saisie récurrents (loyer, électricité, paie) et corriger une écriture validée par extourne.",
    readTime: "5 min",
    prerequisites: [
      "Un exercice comptable ouvert (/comptabilite/exercices).",
      "Un plan comptable contenant des comptes imputables (/comptabilite/plan-comptable).",
    ],
    steps: [
      {
        title: "Créer une nouvelle écriture comptable",
        content:
          "Dans Comptabilité → Saisie d'Écritures (/comptabilite/ecritures), sélectionnez le Journal (ACH, VTE, BQ, CA, OD), la Date, le Libellé et la Référence de pièce justificative.",
      },
      {
        title: "Renseigner au moins 2 lignes équilibrées",
        content:
          "Choisissez uniquement des comptes imputables (les comptes de regroupement sont bloqués automatiquement), puis saisissez les montants Débit et Crédit jusqu'à obtenir un Écart = 0 FCFA.",
      },
      {
        title: "Créer ou appliquer un Modèle de Saisie récurrent",
        content:
          "• Depuis une saisie en cours : remplissez au moins 2 lignes équilibrées puis cliquez sur 'Enregistrer comme modèle'.\n• De façon autonome : ouvrez l'onglet Modèles et cliquez sur '+ Nouveau Modèle' pour préparer vos écritures récurrentes (loyer, internet, abonnements) à l'avance.",
      },
      {
        title: "Corriger une écriture déjà validée par Extourne",
        content:
          "Une écriture validée est inaltérable (règle légale OHADA). Pour la corriger, cliquez sur 'Contre-passer (Extourne)' : Nexera génère automatiquement l'écriture inverse avec un statut et un libellé clair, puis vous pouvez passer l'écriture corrigée.",
      },
    ],
    expectedOutcome:
      "L'écriture est enregistrée au statut BROUILLON (modifiable) ou soumise en File de Validation pour passer au statut définitif VALIDEE.",
    troubleshooting: [
      {
        problem: "Message : « Renseignez au moins 2 lignes équilibrées pour créer un modèle »",
        solution:
          "Ajoutez au moins une ligne au Débit et une ligne au Crédit avec un total identique (Écart = 0 FCFA) avant d'enregistrer la saisie actuelle en modèle, ou utilisez le bouton '+ Nouveau Modèle' autonome.",
      },
      {
        problem: "Le bouton Enregistrer est désactivé ou signale un déséquilibre",
        solution:
          "Vérifiez que Total Débit = Total Crédit, que chaque ligne porte un compte imputable et que la date appartient bien à l'exercice sélectionné.",
      },
    ],
    nextGuideIds: ["compta-04-validation", "compta-06-livres-lettrage-rapprochement"],
    warning: "Les écritures en BROUILLON n'apparaissent ni dans le FEC officiel ni dans les États Financiers définitifs tant qu'elles ne sont pas validées.",
    tags: ["saisie", "écritures", "modèles", "extourne", "contre-passation", "partie double", "journal"],
  },
  {
    id: "compta-04-validation",
    chapterNumber: "Compta 04",
    title: "File de Validation & Verrouillage Définitif des Écritures",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/validation",
    legalRef: "AUDCIF Art. 20 (Intangibilité des écritures validées)",
    summary:
      "Contrôler les écritures en brouillon ou issues des flux automatiques, valider définitivement pour alimenter la Balance, les États Financiers et le FEC, ou rejeter avec motif.",
    readTime: "3 min",
    prerequisites: [
      "Disposer d'écritures en brouillon ou en attente issues de la saisie manuelle ou du moteur de flux amont.",
      "Détenir la permission de validation comptable.",
    ],
    steps: [
      {
        title: "Ouvrir la File de Validation",
        content:
          "Accédez à Comptabilité → Validation (/comptabilite/validation). La liste affiche toutes les écritures en attente avec leur journal, date, libellé et équilibre Débit/Crédit.",
      },
      {
        title: "Inspecter le détail avant approbation",
        content:
          "Cliquez sur une écriture pour vérifier les comptes imputés, les montants et la référence de pièce justificative.",
      },
      {
        title: "Valider définitivement ou Rejeter",
        content:
          "• Cliquez sur 'Valider définitivement' : l'écriture change immédiatement d'état et passe au statut VALIDEE (numéro chrono définitif attribué).\n• En cas d'erreur, cliquez sur 'Rejeter' en saisissant un motif clair afin que le préparateur corrige le brouillon.",
      },
    ],
    expectedOutcome:
      "Les écritures validées sont définitivement scellées et immédiatement incluses dans le Grand Livre, la Balance, les États Financiers SYSCOHADA et le FEC.",
    troubleshooting: [
      {
        problem: "Mon FEC ou ma Balance est vide alors que j'ai saisi des écritures",
        solution:
          "Vos écritures sont encore en BROUILLON. Ouvrez Comptabilité → Validation (/comptabilite/validation) et validez-les définitivement.",
      },
    ],
    nextGuideIds: ["compta-06-livres-lettrage-rapprochement", "compta-07-etats-financiers", "fiscalite-08-fec"],
    tips: "Prenez l'habitude de vider votre File de Validation chaque fin de semaine afin de garder vos états financiers et votre TVA toujours à jour.",
    tags: ["validation", "file de validation", "validee", "verrouillage", "brouillon", "approbation"],
  },
  {
    id: "compta-05-flux-evenements",
    chapterNumber: "Compta 05",
    title: "Moteur de Comptabilisation & Flux Amont (Ventes, Encaissements, Paie, Frais)",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/evenements",
    legalRef: "Piste d'Audit Fiable (PAF) • Intégration Inter-Modulaire Nexera",
    summary:
      "Superviser les événements métiers envoyés automatiquement par la Facturation, les Encaissements, les Notes de Frais et la Paie, et relancer les écritures en erreur.",
    readTime: "4 min",
    prerequisites: [
      "Un exercice ouvert et un plan comptable SYSCOHADA initialisé.",
    ],
    steps: [
      {
        title: "Consulter le flux des Événements Sources",
        content:
          "Dans Comptabilité → Flux Amont (/comptabilite/evenements), visualisez chaque opération métier (ex. Facture émise, Encaissement reçu, Paie validée, Note de frais approuvée) en libellé clair compréhensible par tous.",
      },
      {
        title: "Vérifier le statut de comptabilisation",
        content:
          "Chaque événement indique s'il a été comptabilisé avec succès (lien direct vers l'écriture générée) ou s'il est en attente/erreur.",
      },
      {
        title: "Retraiter un événement en erreur",
        content:
          "Si un événement a échoué (ex. compte comptable manquant ou exercice fermé), corrigez la cause indiquée dans le détail puis cliquez sur 'Relancer la comptabilisation' sans aucune double saisie.",
      },
    ],
    expectedOutcome:
      "100% des opérations commerciales, sociales et de trésorerie sont traduites automatiquement en écritures comptables traçables jusqu'à la pièce d'origine.",
    troubleshooting: [
      {
        problem: "Un événement reste en statut « Erreur »",
        solution:
          "Ouvrez le détail de l'événement pour lire la cause exacte (généralement un compte manquant dans le plan comptable ou un exercice non ouvert à la date de la pièce), corrigez-la puis cliquez sur 'Relancer'.",
      },
    ],
    nextGuideIds: ["compta-04-validation", "compta-06-livres-lettrage-rapprochement"],
    tags: ["moteur", "flux amont", "événements", "automatisation", "inter-modulaire", "piste d'audit"],
  },
  {
    id: "compta-06-livres-lettrage-rapprochement",
    chapterNumber: "Compta 06",
    title: "Grand Livre, Balance Générale, Lettrage Tiers & Rapprochement Bancaire",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/grand-livre",
    legalRef: "AUDCIF Art. 19 • Révision Comptable Périodique",
    summary:
      "Consulter le Grand Livre et la Balance générale, lettrer les factures avec leurs règlements (comptes 401/411) et rapprocher vos relevés bancaires (compte 521).",
    readTime: "5 min",
    prerequisites: [
      "Des écritures comptables validées sur l'exercice en cours.",
    ],
    steps: [
      {
        title: "Analyser le Grand Livre (/comptabilite/grand-livre)",
        content:
          "Filtrez par compte, période ou tiers pour inspecter chronologiquement chaque mouvement Débit/Crédit et son solde progressif.",
      },
      {
        title: "Contrôler la Balance Générale (/comptabilite/balances)",
        content:
          "Vérifiez l'équilibre global (Total Débit = Total Crédit) ainsi que les soldes de clôture par classe SYSCOHADA (1 à 8). Exportez la balance en Excel/PDF si nécessaire.",
      },
      {
        title: "Lettrer les comptes clients et fournisseurs (/comptabilite/lettrage)",
        content:
          "Sélectionnez un compte de tiers (411 Clients ou 401 Fournisseurs), cochez les factures et les règlements correspondants (solde = 0) puis cliquez sur 'Lettrer'. Le code de lettrage est automatiquement repris dans le FEC.",
      },
      {
        title: "Effectuer le Rapprochement Bancaire (/comptabilite/rapprochement)",
        content:
          "Sélectionnez votre compte bancaire (521), pointez les lignes présentes sur votre relevé bancaire mensuel et contrôlez que l'écart de rapprochement est ramené à 0 FCFA.",
      },
    ],
    expectedOutcome:
      "Vos comptes de tiers sont apurés (lettrés), votre trésorerie concorde avec la banque et votre balance est prête pour l'édition des États Financiers.",
    troubleshooting: [
      {
        problem: "Le bouton « Lettrer » refuse la sélection",
        solution:
          "Pour un lettrage total, la somme des débits cochés doit être strictement égale à la somme des crédits cochés (écart = 0 FCFA).",
      },
    ],
    nextGuideIds: ["compta-07-etats-financiers", "compta-08-fec-audit"],
    tips: "Un lettrage régulier des comptes 411 et 401 rend vos Notes Annexes (créances et dettes) et votre FEC immédiatement exploitables en cas de contrôle.",
    tags: ["grand livre", "balance", "lettrage", "rapprochement bancaire", "révision", "411", "401", "521"],
  },
  {
    id: "compta-07-etats-financiers",
    chapterNumber: "Compta 07",
    title: "États Financiers SYSCOHADA (Bilan, Résultat, TFT & Notes 1 à 35)",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/etats-financiers",
    legalRef: "SYSCOHADA Révisé — Système Normal (Bilan, CR, TFT & Notes Annexes)",
    summary:
      "Générer automatiquement le Bilan, le Compte de Résultat, le Tableau des Flux de Trésorerie (TFT) et les Notes Annexes 1 à 35, puis exporter le classeur Excel complet prêt pour révision.",
    readTime: "5 min",
    prerequisites: [
      "Avoir validé toutes les écritures comptables de l'exercice dans Comptabilité → Validation.",
      "Avoir complété les écritures d'inventaire (amortissements, stocks, provisions) avant l'édition finale.",
    ],
    steps: [
      {
        title: "Sélectionner l'exercice et lancer le calcul",
        content:
          "Ouvrez Comptabilité → États Financiers (/comptabilite/etats-financiers), choisissez l'exercice cible et vérifiez les onglets Bilan Actif/Passif, Compte de Résultat, TFT et Notes Annexes.",
      },
      {
        title: "Vérifier l'alimentation inter-modulaire automatique",
        content:
          "Nexera alimente automatiquement les postes à partir de votre balance SYSCOHADA et des données réelles des autres modules (Effectifs/Masse salariale depuis RH, Stocks depuis Stock, Créances/Dettes depuis Ventes/Achats).",
      },
      {
        title: "Contrôler les équilibres clés",
        content:
          "Vérifiez que Total Actif = Total Passif, que le Résultat Net du Bilan est identique au Résultat Net du Compte de Résultat, et que la Trésorerie Nette du TFT concorde avec le Bilan.",
      },
      {
        title: "Exporter le classeur Excel SYSCOHADA complet",
        content:
          "Cliquez sur 'Exporter Excel' pour télécharger le classeur multi-feuilles pré-rempli. Il ne vous reste qu'à compléter dans Excel les commentaires littéraires qualitatifs si nécessaire.",
      },
    ],
    expectedOutcome:
      "Vous disposez d'une liasse complète SYSCOHADA (Bilan, Compte de Résultat, TFT et Notes) prête pour révision par l'Expert-Comptable et dépôt DGI.",
    troubleshooting: [
      {
        problem: "Un poste du Bilan ou d'une Note affiche 0 FCFA",
        solution:
          "Vérifiez que les écritures correspondantes sont bien au statut VALIDEE et imputées sur des comptes SYSCOHADA conformes (classes 1 à 8).",
      },
    ],
    nextGuideIds: ["fiscalite-07-liasse", "fiscalite-04-is", "compta-08-fec-audit"],
    tags: ["états financiers", "bilan", "compte de résultat", "tft", "notes annexes", "excel", "syscohada"],
  },
  {
    id: "compta-08-fec-audit",
    chapterNumber: "Compta 08",
    title: "Export FEC Comptable (SHA-256) & Journal d'Audit Lisible",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/fec",
    legalRef: "Arrêté 1085-C Bénin • Empreinte SHA-256 & Piste d'Audit",
    summary:
      "Générer et archiver le Fichier des Écritures Comptables (FEC) par exercice avec empreinte d'intégrité SHA-256 et consulter le journal d'audit en langage clair.",
    readTime: "3 min",
    prerequisites: [
      "Au moins une écriture validée sur l'exercice sélectionné.",
    ],
    steps: [
      {
        title: "Générer un FEC depuis la Comptabilité (/comptabilite/fec)",
        content:
          "Sélectionnez l'exercice, le format (CSV, TXT Tabulation ou Pipe) et le motif (À la demande, Archivage, Contrôle fiscal), puis cliquez sur 'Générer le FEC'.",
      },
      {
        title: "Conserver l'empreinte SHA-256 et l'historique",
        content:
          "Chaque génération est horodatée et scellée avec une empreinte SHA-256 consultable dans l'historique des exports pour prouver l'intégrité du fichier.",
      },
      {
        title: "Consulter le Journal d'Audit (/comptabilite/audit)",
        content:
          "Suivez toutes les actions comptables (créations, validations définitives, extournes, exports) présentées en français clair avec auteur, date et détail lisible.",
      },
    ],
    expectedOutcome:
      "Votre FEC est archivé avec sa preuve d'intégrité cryptographique et l'ensemble des actions comptables est auditable.",
    nextGuideIds: ["fiscalite-08-fec"],
    tags: ["fec", "sha-256", "audit", "journal d'audit", "archivage", "intégrité"],
  },
];
