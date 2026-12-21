import { HelpArticle } from "../types/help-center.types";

export const RH_HELP_ARTICLES: HelpArticle[] = [
  {
    id: "rh-employes",
    chapterNumber: "RH 01",
    title: "Salariés, Contrats & Import Excel en Masse (Simulation + Mapping)",
    category: "paie",
    categoryLabel: "RH & Paie",
    route: "/rh/employes",
    legalRef: "Code du Travail béninois • Immatriculation CNSS obligatoire",
    summary:
      "Tenir le registre du personnel, gérer les contrats CDI/CDD/Stage, et importer des salariés en masse depuis Excel avec pré-validation (simulation), mapping de colonnes réutilisable et suivi des jobs.",
    readTime: "5 min",
    prerequisites: [
      "Avoir configuré les paramètres de base dans RH → Paramètres (/rh/parametres) si vous utilisez des établissements ou grilles spécifiques.",
    ],
    steps: [
      {
        title: "Créer une fiche salarié manuellement",
        content:
          "Dans RH & Paie → Salariés (/rh/employes), cliquez sur '+ Nouveau Salarié'. Saisissez l'état civil, le numéro CNSS, l'IFU individuel, la situation matrimoniale et le nombre d'enfants à charge (utilisés pour les abattements ITS).",
      },
      {
        title: "Importer des salariés en masse avec Simulation préalable",
        content:
          "Cliquez sur 'Importer Excel / CSV', sélectionnez ou enregistrez un modèle de mapping de colonnes, puis lancez d'abord le mode 'Simulation / Pré-validation' pour détecter toute ligne en erreur avant l'écriture réelle en base.",
      },
      {
        title: "Suivre l'historique des jobs d'import/export",
        content:
          "Consultez le panneau 'Historique des imports/exports' sur la page Salariés pour vérifier le nombre de lignes importées, les erreurs détaillées ligne par ligne et les exports effectués.",
      },
      {
        title: "Établir le contrat de travail (/rh/contrats)",
        content:
          "Dans Contrats (/rh/contrats), rattachez au salarié son contrat (CDI, CDD, Stage) avec la date d'embauche, le salaire de base contractuel et les primes permanentes.",
      },
    ],
    expectedOutcome:
      "Chaque salarié dispose d'un dossier complet et d'un contrat actif, prêt à être inclus automatiquement dans le prochain cycle de paie.",
    troubleshooting: [
      {
        problem: "Un salarié n'apparaît pas dans le cycle de paie du mois",
        solution:
          "Vérifiez que le salarié est au statut ACTIF et qu'il possède un contrat actif couvrant la période dans RH → Contrats (/rh/contrats).",
      },
      {
        problem: "Des lignes sont rejetées lors de l'import Excel",
        solution:
          "Lancez la simulation d'import pour afficher le détail exact des colonnes invalides (ex. date mal formatée ou matricule en doublon), corrigez le fichier puis relancez l'import.",
      },
    ],
    nextGuideIds: ["rh-temps-absences", "rh-cycle-paie"],
    tips: "Enregistrez votre mapping de colonnes une seule fois : vous pourrez le réutiliser instantanément pour tous vos prochains imports.",
    tags: ["salariés", "rh", "contrats", "cnss", "import excel", "simulation", "mapping", "jobs", "embauche"],
  },
  {
    id: "rh-temps-absences",
    chapterNumber: "RH 02",
    title: "Temps de Travail, Plannings Horaires, Relevés d'Heures & Absences",
    category: "paie",
    categoryLabel: "RH & Paie",
    route: "/rh/temps-absences",
    legalRef: "Code du Travail béninois (Durée légale 40h/semaine & Congés payés)",
    summary:
      "Créer, modifier, activer/désactiver et affecter des plannings horaires, valider les relevés d'heures travaillées et approuver les demandes de congés et absences.",
    readTime: "4 min",
    prerequisites: [
      "Avoir créé vos salariés dans RH → Salariés (/rh/employes).",
    ],
    steps: [
      {
        title: "Gérer et affecter les Plannings Horaires",
        content:
          "Dans RH → Temps & Absences (/rh/temps-absences), onglet 'Plannings', créez vos horaires types (ex. 40h/semaine), modifiez-les ou activez/désactivez-les, puis affectez un planning à un salarié ou à un établissement.",
      },
      {
        title: "Contrôler et valider les Relevés d'Heures",
        content:
          "Dans l'onglet 'Relevés d'heures', vérifiez les heures normales et heures supplémentaires déclarées par les collaborateurs puis validez-les pour qu'elles soient reprises en paie.",
      },
      {
        title: "Approuver les Demandes d'Absences & Congés",
        content:
          "Dans l'onglet 'Absences & Congés', approuvez ou refusez (avec motif) les demandes de congés payés, permissions ou arrêts maladie. Les soldes de congés sont mis à jour automatiquement.",
      },
    ],
    expectedOutcome:
      "Les plannings, heures supplémentaires validées et absences sont consolidés et prêts à alimenter le cycle de paie mensuel.",
    troubleshooting: [
      {
        problem: "Les heures supplémentaires n'apparaissent pas sur le bulletin",
        solution:
          "Assurez-vous que le relevé d'heures a bien été validé dans Temps & Absences avant de lancer le calcul du cycle de paie.",
      },
    ],
    nextGuideIds: ["rh-cycle-paie", "rh-self-service-audit"],
    tags: ["temps", "absences", "congés", "plannings", "horaires", "relevés d'heures", "heures supplémentaires"],
  },
  {
    id: "rh-cycle-paie",
    chapterNumber: "RH 03",
    title: "Cycles de Paie 1-Clic, Saisie en Lot, Art. 126 CGI & Notes de Frais → Paie",
    category: "paie",
    categoryLabel: "RH & Paie",
    route: "/rh/paie",
    legalRef: "CGI Bénin Art. 125 (Barème ITS) & Art. 126 (Quotient) • CNSS & VPS 4%",
    summary:
      "Ouvrir un cycle mensuel, saisir les variables en lot, importer les remboursements Notes de Frais, appliquer le quotient Art. 126 sur les primes exceptionnelles, calculer la paie en 1-clic et éditer les bulletins PDF.",
    readTime: "5 min",
    prerequisites: [
      "Salariés actifs avec contrat valide (/rh/contrats).",
      "Relevés d'heures et absences du mois validés (/rh/temps-absences).",
      "Barèmes CNSS/ITS vérifiés dans RH → Paramètres (/rh/parametres).",
    ],
    steps: [
      {
        title: "Ouvrir le cycle de paie du mois",
        content:
          "Dans RH & Paie → Cycles de Paie (/rh/paie), cliquez sur 'Ouvrir un Cycle', choisissez le mois et l'année puis ouvrez le détail du cycle.",
      },
      {
        title: "Saisir les variables en lot & importer les Notes de Frais",
        content:
          "• Utilisez 'Saisie en lot des variables' pour renseigner rapidement primes, avances et retenues de plusieurs salariés en une seule opération.\n• Utilisez le connecteur 'Importer Notes de Frais approuvées' pour intégrer automatiquement les remboursements de frais validés sur la période.",
      },
      {
        title: "Traiter les rémunérations exceptionnelles (Quotient Art. 126 CGI)",
        content:
          "Pour les primes annuelles, rappels ou gratifications exceptionnelles, déclarez-les dans la section dédiée afin que Nexera applique automatiquement le système du quotient Art. 126 CGI (évitant une sur-imposition ITS).",
      },
      {
        title: "Lancer le calcul 1-Clic, valider et distribuer les bulletins",
        content:
          "Cliquez sur 'Calculer la Paie (1-Clic)' pour calculer ITS, CNSS salariale/patronale et VPS. Contrôlez les montants, validez définitivement le cycle puis téléchargez ou envoyez les bulletins PDF depuis Bulletins (/rh/bulletins).",
      },
    ],
    expectedOutcome:
      "Le cycle est validé, les bulletins PDF officiels sont disponibles dans l'Espace Collaborateur et les échéances ITS/VPS/CNSS sont prêtes à être déclarées.",
    troubleshooting: [
      {
        problem: "Un montant CNSS ou ITS semble incohérent",
        solution:
          "Vérifiez le salaire de base sur le contrat, le nombre d'enfants à charge sur la fiche salarié, et les taux/plafonds légaux dans RH → Paramètres (/rh/parametres).",
      },
      {
        problem: "Je dois corriger une erreur après validation du cycle",
        solution:
          "Un cycle validé est verrouillé par sécurité. Utilisez la procédure de réouverture motivée (si autorisée) ou passez un rappel sur le cycle du mois suivant.",
      },
    ],
    nextGuideIds: ["rh-declarations", "compta-04-validation"],
    tips: "Vérifiez toujours un ou deux bulletins témoins avant de cliquer sur 'Valider le cycle'.",
    warning: "Un cycle validé fige définitivement les bulletins et déclenche les obligations déclaratives mensuelles.",
    tags: ["paie", "salaires", "its", "art 126", "quotient", "vps", "cnss", "bulletins", "saisie en lot", "notes de frais"],
  },
  {
    id: "rh-declarations",
    chapterNumber: "RH 04",
    title: "Déclarations Sociales (CNSS/ITS/VPS), OD de Paie & Solde de Tout Compte",
    category: "paie",
    categoryLabel: "RH & Paie",
    route: "/rh/declarations",
    legalRef: "CNSS Bénin • CGI Bénin Art. 128 (Échéance 10 du mois) • SYSCOHADA Comptes 66/42/43/44",
    summary:
      "Générer les bordereaux CNSS, consolider l'ITS et le VPS avant le 10 du mois, transmettre l'écriture OD de paie en comptabilité et calculer le Solde de Tout Compte (STC) lors d'un départ.",
    readTime: "4 min",
    prerequisites: [
      "Le cycle de paie du mois doit être calculé et validé (/rh/paie).",
    ],
    steps: [
      {
        title: "Générer le bordereau nominatif CNSS (/rh/declarations)",
        content:
          "Dans Déclarations (/rh/declarations), sélectionnez la période et exportez le bordereau mensuel CNSS avec les salaires soumis, plafonds et cotisations parts ouvrière et patronale.",
      },
      {
        title: "Consolider l'ITS et le VPS avant le 10 du mois",
        content:
          "Relevez les totaux ITS et VPS à télédéclarer sur le portail DGI au plus tard le 10 du mois suivant.",
      },
      {
        title: "Transmettre l'écriture OD en Comptabilité (/rh/comptabilite)",
        content:
          "Dans Écritures OD (/rh/comptabilite), vérifiez la ventilation SYSCOHADA (Débit 66/64, Crédit 42/43/44) puis cliquez sur 'Transmettre au Journal OD'. Validez ensuite l'écriture dans Comptabilité → Validation.",
      },
      {
        title: "Établir un Solde de Tout Compte (/rh/solde-tout-compte)",
        content:
          "En cas de départ d'un salarié (démission, fin de CDD, licenciement, retraite), ouvrez Solde de Tout Compte (/rh/solde-tout-compte) pour calculer le prorata de salaire, l'indemnité compensatrice de congés payés et les indemnités de rupture.",
      },
    ],
    expectedOutcome:
      "Vos déclarations CNSS/ITS/VPS sont prêtes avant l'échéance du 10, vos écritures de paie sont comptabilisées et tout départ salarié est soldé proprement.",
    troubleshooting: [
      {
        problem: "La transmission OD de paie est refusée par la comptabilité",
        solution:
          "Vérifiez qu'un exercice comptable est ouvert pour la date du cycle de paie et que les comptes de paie (66, 42, 43, 44) existent dans le plan comptable.",
      },
    ],
    nextGuideIds: ["compta-04-validation", "fiscalite-02-calendrier"],
    tags: ["cnss", "its", "vps", "od de paie", "comptabilité", "10 du mois", "solde de tout compte", "stc", "départ"],
  },
  {
    id: "rh-self-service-audit",
    chapterNumber: "RH 05",
    title: "Espace Collaborateur (Self-Service), Paramètres RH & Journal d'Audit",
    category: "paie",
    categoryLabel: "RH & Paie",
    route: "/rh/espace-collaborateur",
    legalRef: "Traçabilité RH & Protection des données personnelles",
    summary:
      "Permettre aux collaborateurs de consulter leurs bulletins, demander des congés et déclarer leurs heures en autonomie, tout en pilotant les barèmes légaux et l'audit RH.",
    readTime: "3 min",
    prerequisites: [
      "Le compte utilisateur du salarié doit être relié à sa fiche salarié.",
    ],
    steps: [
      {
        title: "Utiliser l'Espace Collaborateur (/rh/espace-collaborateur)",
        content:
          "Chaque salarié accède à son espace personnel pour télécharger ses bulletins de paie PDF, consulter son solde de congés, poser une demande d'absence ou soumettre son relevé d'heures.",
      },
      {
        title: "Configurer les Barèmes & Paramètres RH (/rh/parametres)",
        content:
          "Les responsables RH ajustent les taux et plafonds légaux CNSS, les paramètres ITS/VPS, les rubriques de paie et les règles d'établissement avant mise en production.",
      },
      {
        title: "Consulter le Journal d'Audit RH (/rh/audit)",
        content:
          "Inspectez l'historique complet des opérations sensibles (modifications de contrats, validations de cycles, exports, ajustements de barèmes) avec utilisateur et horodatage.",
      },
    ],
    expectedOutcome:
      "Les collaborateurs gagnent en autonomie sur leurs démarches quotidiennes et l'équipe RH conserve une traçabilité complète de toutes les opérations.",
    nextGuideIds: ["rh-employes", "rh-cycle-paie"],
    tags: ["espace collaborateur", "self-service", "audit rh", "paramètres rh", "barèmes cnss", "congés"],
  },
];
