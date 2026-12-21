import { HelpArticle } from "../types/help-center.types";

export const CABINET_HELP_ARTICLES: HelpArticle[] = [
  {
    id: "cabinet-01-cockpit-dossiers",
    chapterNumber: "Cabinet 01",
    title: "Cockpit Cabinet, Portefeuille Clients & Mandats d'Expertise",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet",
    legalRef: "Ordre des Experts-Comptables du Bénin (OECCA) • Lettres de Mission",
    summary:
      "Piloter l'ensemble du portefeuille clients depuis le Cockpit, partager le code d'invitation cabinet, gérer les mandats actifs et consulter chaque dossier entreprise.",
    readTime: "4 min",
    prerequisites: [
      "Disposer d'un compte espace Cabinet d'expertise comptable actif.",
      "Transmettre le Code d'invitation cabinet (visible dans Profil Cabinet) à l'entreprise cliente.",
    ],
    steps: [
      {
        title: "Partager le Code d'invitation avec une entreprise cliente",
        content:
          "Dans Profil Cabinet (/cabinet/profile), copiez le code d'invitation cabinet et transmettez-le au dirigeant de l'entreprise. Il le saisit dans Paramètres → Cabinet comptable pour vous accorder les droits de consultation/révision.",
      },
      {
        title: "Piloter les indicateurs depuis le Cockpit (/cabinet)",
        content:
          "Consultez en temps réel le nombre de mandats actifs, les missions en retard, les points de revue bloquants, les pièces en attente et les honoraires à encaisser.",
      },
      {
        title: "Ouvrir et réviser un dossier client (/cabinet/dossiers)",
        content:
          "Cliquez sur un dossier entreprise pour consulter ses clients, factures, encaissements, mandats et état d'avancement comptable.",
      },
    ],
    expectedOutcome:
      "Chaque entreprise cliente est rattachée de manière sécurisée et son dossier est accessible sans échange de fichiers manuels.",
    nextGuideIds: ["cabinet-02-missions-calendrier", "cabinet-03-supervision-validations"],
    tags: ["cabinet", "cockpit", "dossiers", "mandats", "code invitation", "portefeuille"],
  },
  {
    id: "cabinet-02-missions-calendrier",
    chapterNumber: "Cabinet 02",
    title: "Missions, Lettres de Mission & Calendrier Fiscal Consolidé Cabinet",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/missions",
    legalRef: "Normes OECCA • CGI Bénin 2026",
    summary:
      "Planifier les missions par dossier (tenue, révision, commissariat, fiscalité), assigner les collaborateurs responsables et suivre toutes les échéances fiscales multi-clients.",
    readTime: "4 min",
    prerequisites: [
      "Au moins un mandat client actif dans Dossiers (/cabinet/dossiers).",
    ],
    steps: [
      {
        title: "Créer et assigner une mission (/cabinet/missions)",
        content:
          "Sélectionnez le dossier client, le type de mission, la date d'échéance et le collaborateur responsable. Suivez son avancement jusqu'à la clôture.",
      },
      {
        title: "Piloter l'échéancier multi-dossiers (/cabinet/calendrier)",
        content:
          "Visualisez l'ensemble des échéances fiscales et sociales (TVA au 10, ITS/VPS/CNSS au 10, acomptes IS, Patente et Liasse au 30 avril) regroupées par client pour éviter tout retard.",
      },
    ],
    expectedOutcome:
      "Chaque collaborateur connaît ses priorités et aucune échéance client n'est manquée.",
    nextGuideIds: ["cabinet-03-supervision-validations", "cabinet-04-communication-honoraires"],
    tags: ["missions", "calendrier", "échéances", "multi-clients", "planification"],
  },
  {
    id: "cabinet-03-supervision-validations",
    chapterNumber: "Cabinet 03",
    title: "Supervision, Points de Revue, Visas & Signatures Électroniques",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/supervision",
    legalRef: "Normes de Révision OHADA • Signature Électronique SHA-256",
    summary:
      "Ouvrir et résoudre les points de revue par module (Comptabilité, Fiscalité, RH & Paie, Notes de Frais), apposer le visa légal sur les liasses fiscales et sceller les livrables par empreinte SHA-256.",
    readTime: "5 min",
    prerequisites: [
      "Un dossier client en cours de révision et au moins un collaborateur configuré dans Collaborateurs (/cabinet/collaborateurs).",
    ],
    steps: [
      {
        title: "Enregistrer et lever les Points de Revue (/cabinet/supervision)",
        content:
          "Filtrez par module source (Comptabilité Générale, Fiscalité & Déclarations, RH & Paie, etc.) et sévérité (Bloquant, Majeur, Mineur). Chaque point bloquant empêche la validation finale tant qu'il n'est pas levé.",
      },
      {
        title: "Apposer un Visa hiérarchique (/cabinet/validations)",
        content:
          "Cliquez sur '+ Apposer un Visa', choisissez le circuit, le type d'objet (ex. Liasse Fiscale, Cycle de Paie, Rapport de Frais) et votre décision. Un visa APPROUVÉ sur une Liasse Fiscale met automatiquement à jour le statut validé côté Fiscalité.",
      },
      {
        title: "Signer électroniquement un livrable (SHA-256)",
        content:
          "Cliquez sur 'Signature Probante', sélectionnez le fichier livrable (PDF/FEC/Liasse) pour calculer automatiquement son empreinte cryptographique SHA-256, puis scellez la signature.",
      },
    ],
    expectedOutcome:
      "Tous les points bloquants sont tracés et levés, la liasse fiscale porte le visa du cabinet et chaque livrable remis aux tiers dispose d'une empreinte SHA-256 probante.",
    nextGuideIds: ["cabinet-04-communication-honoraires", "cabinet-05-equipe-deontologie"],
    tags: ["supervision", "points de revue", "visa", "signature électronique", "sha-256", "liasse fiscale"],
  },
  {
    id: "cabinet-04-communication-honoraires",
    chapterNumber: "Cabinet 04",
    title: "Demandes de Pièces, Coffre-Fort Partagé & Facturation des Honoraires",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/communication",
    summary:
      "Collecter les pièces justificatives auprès des clients, déposer des documents dans le coffre-fort partagé et émettre/suivre les notes d'honoraires du cabinet.",
    readTime: "4 min",
    prerequisites: [
      "Un mandat client actif.",
    ],
    steps: [
      {
        title: "Demander et relancer des pièces clients (/cabinet/communication)",
        content:
          "Créez une demande de pièce avec date limite (ex. relevés bancaires du mois) et déclenchez une relance en 1 clic si la pièce reste en attente.",
      },
      {
        title: "Déposer un document dans le coffre-fort partagé",
        content:
          "Cliquez sur '+ Déposer un Document', choisissez le dossier client, sélectionnez directement le fichier (PDF, Excel, Word, Image — max. 2 Mo) et publiez-le.",
      },
      {
        title: "Gérer les Notes d'Honoraires (/cabinet/honoraires)",
        content:
          "Émettez vos notes d'honoraires par mandat, suivez les règlements encaissés et les impayés directement depuis le tableau de bord Honoraires.",
      },
    ],
    expectedOutcome:
      "Les échanges documentaires sont centralisés par dossier et la facturation des honoraires du cabinet est suivie de bout en bout.",
    nextGuideIds: ["cabinet-05-equipe-deontologie"],
    tags: ["communication", "demandes de pièces", "documents", "coffre-fort", "honoraires", "facturation cabinet"],
  },
  {
    id: "cabinet-05-equipe-deontologie",
    chapterNumber: "Cabinet 05",
    title: "Collaborateurs du Cabinet, Déontologie & Sécurité d'Accès",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/collaborateurs",
    legalRef: "Code de Déontologie OECCA • Secret Professionnel & Indépendance",
    summary:
      "Administrer l'équipe du cabinet (Associés, Seniors, Juniors), répartir les dossiers et tracer les contrôles déontologiques (indépendance, conflits d'intérêts, piste d'audit).",
    readTime: "3 min",
    steps: [
      {
        title: "Gérer les Collaborateurs et rôles (/cabinet/collaborateurs)",
        content:
          "Créez les fiches collaborateurs (Associé, Collaborateur Senior, Collaborateur Junior) et rattachez-les à leur compte utilisateur Nexera pour sécuriser les circuits de visa.",
      },
      {
        title: "Assurer la conformité déontologique (/cabinet/deontologie)",
        content:
          "Consignez les vérifications d'indépendance, l'absence de conflit d'intérêts et les audits de conformité interne exigés par l'Ordre des Experts-Comptables.",
      },
    ],
    expectedOutcome:
      "L'équipe du cabinet travaille avec des rôles clairement séparés et une piste d'audit conforme aux exigences déontologiques.",
    nextGuideIds: ["cabinet-01-cockpit-dossiers"],
    tags: ["collaborateurs", "équipe", "déontologie", "indépendance", "oecca", "profil cabinet"],
  },
];
