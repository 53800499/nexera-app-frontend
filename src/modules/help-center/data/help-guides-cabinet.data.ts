import { HelpArticle } from "../types/help-center.types";

export const CABINET_HELP_ARTICLES: HelpArticle[] = [
  {
    id: "cabinet-01-cockpit-dossiers",
    chapterNumber: "Cabinet 01",
    title: "Cockpit Cabinet, Code d'Invitation & Profil du Cabinet",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet",
    legalRef: "Ordre des Experts-Comptables du Bénin (OECCA) • Lettres de Mission",
    summary:
      "Piloter l'ensemble du portefeuille clients depuis le Cockpit, communiquer votre code d'invitation cabinet aux entreprises clientes et configurer la fiche officielle du cabinet.",
    readTime: "4 min",
    prerequisites: [
      "Disposer d'un compte actif dans l'espace Cabinet d'expertise comptable.",
      "Avoir complété la raison sociale et le numéro d'inscription à l'Ordre dans Profil Cabinet (/cabinet/profile).",
    ],
    steps: [
      {
        title: "Partager le Code d'invitation avec une entreprise cliente",
        content:
          "Dans Profil Cabinet (/cabinet/profile), copiez le Code d'invitation unique de votre cabinet et transmettez-le au dirigeant de l'entreprise. Il le saisit dans Paramètres → Cabinet (/parametres/cabinet) et coche les permissions souhaitées (consultation ou tenue complète).",
      },
      {
        title: "Piloter les alertes et KPI depuis le Cockpit (/cabinet)",
        content:
          "Le Cockpit consolide en temps réel le nombre de mandats actifs, les missions en retard, les points de revue bloquants, les pièces en attente de réception et les honoraires restant à encaisser.",
      },
      {
        title: "Filtrer et accéder aux dossiers clients (/cabinet/dossiers)",
        content:
          "Depuis le Cockpit ou Portefeuille & Mandats (/cabinet/dossiers), ouvrez directement n'importe quel dossier client autorisé pour démarrer vos travaux.",
      },
    ],
    expectedOutcome:
      "Vos entreprises clientes sont reliées de manière sécurisée, votre portefeuille est centralisé et chaque alerte critique remonte immédiatement sur le Cockpit.",
    troubleshooting: [
      {
        problem: "Une entreprise cliente n'apparaît pas dans mon portefeuille",
        solution:
          "Vérifiez que le dirigeant de l'entreprise a bien saisi votre Code d'invitation dans Paramètres → Cabinet (/parametres/cabinet) et validé au moins une permission. Pour un stagiaire/junior, vérifiez aussi qu'une habilitation lui a été attribuée sur ce dossier.",
      },
    ],
    nextGuideIds: ["cabinet-02-tenue-complete-dossier", "cabinet-03-missions-calendrier"],
    tips: "Dès qu'une entreprise saisit votre code d'invitation alors que votre cabinet est déjà autorisé, Nexera pré-coche automatiquement vos permissions déjà actives pour éviter tout retrait accidentel.",
    tags: ["cabinet", "cockpit", "profil cabinet", "code invitation", "mandats", "portefeuille"],
  },
  {
    id: "cabinet-02-tenue-complete-dossier",
    chapterNumber: "Cabinet 02",
    title: "Révision 360° d'un Dossier Client & Mode Tenue Complète (Délégation)",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/dossiers",
    legalRef: "Normes OECCA • Double Traçabilité d'Audit",
    summary:
      "Consulter en temps réel la comptabilité, la fiscalité et la paie d'un client, ou basculer en Mode Tenue Complète (session déléguée sécurisée de 2h) pour tenir la comptabilité d'une entreprise sans comptable interne.",
    readTime: "5 min",
    prerequisites: [
      "Mandat actif et permissions accordées par l'entreprise cliente (ex. Comptabilité, Fiscalité, Paie, ou Tenue complète).",
      "Pour les stagiaires, juniors et assistants : habilitation explicite sur ce dossier dans Équipe & Habilitations (/cabinet/collaborateurs).",
    ],
    steps: [
      {
        title: "Explorer les onglets temps réel du dossier (/cabinet/dossiers)",
        content:
          "Ouvrez un dossier client pour consulter sans quitter l'espace Cabinet : Clients, Factures, Encaissements, Comptabilité (exercices, balance, écritures en attente), Fiscalité (déclarations TVA, liasse fiscale, échéances) et RH & Paie (cycles, masse salariale et charges sociales).",
      },
      {
        title: "Activer le Mode Tenue Complète (« Travailler sur ce dossier »)",
        content:
          "Si l'entreprise n'a pas de comptable interne et vous a accordé les droits de tenue, cliquez sur « Travailler sur ce dossier (Tenue complète) ». Nexera ouvre une session déléguée sécurisée de 2 heures dans l'espace de l'entreprise.",
      },
      {
        title: "Travailler sous bandeau de contrôle & double traçabilité",
        content:
          "Un bandeau orange permanent en haut de l'écran vous rappelle le nom du client sur lequel vous intervenez et votre niveau d'habilitation (ex. ANNOTATION ou VALIDATION). Chaque écriture, validation ou déclaration est doublement journalisée (votre identité cabinet + le dossier client).",
      },
      {
        title: "Revenir à l'espace Cabinet en 1 clic",
        content:
          "Cliquez sur « Revenir à l'espace Cabinet » dans le bandeau orange dès que vos travaux sur ce dossier sont terminés : votre session cabinet est restaurée instantanément.",
      },
    ],
    expectedOutcome:
      "Vous révisez ou tenez intégralement la comptabilité et la fiscalité de vos clients depuis un seul compte cabinet, sans jamais partager de mot de passe client.",
    troubleshooting: [
      {
        problem: "Le bouton « Travailler sur ce dossier » est absent ou désactivé",
        solution:
          "Demandez à l'entreprise d'activer les permissions de tenue comptable/fiscale dans Paramètres → Cabinet (/parametres/cabinet), et vérifiez que votre collaborateur dispose au minimum du niveau ANNOTATION sur ce dossier.",
      },
      {
        problem: "L'onglet Comptabilité, Fiscalité ou Paie indique un accès non autorisé",
        solution:
          "L'entreprise n'a pas encore coché la permission correspondante pour votre cabinet. Invitez le dirigeant à ajuster vos droits dans Paramètres → Cabinet.",
      },
    ],
    nextGuideIds: ["cabinet-03-missions-calendrier", "cabinet-04-supervision-revue", "compta-03-saisie-ecritures"],
    warning: "Ne partagez jamais les identifiants directs d'un client : utilisez systématiquement le Mode Tenue Complète pour garantir la conformité OECCA et la piste d'audit.",
    tags: ["dossier", "tenue complète", "délégation", "travailler sur ce dossier", "comptabilité client", "fiscalité client", "paie client"],
  },
  {
    id: "cabinet-03-missions-calendrier",
    chapterNumber: "Cabinet 03",
    title: "Missions, Lettres de Mission & Calendrier Fiscal Consolidé",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/missions",
    legalRef: "Normes OECCA • CGI Bénin 2026 (Échéances du 10 et du 30 Avril)",
    summary:
      "Planifier les missions par client (tenue, révision, fiscalité, commissariat), assigner les collaborateurs et synchroniser automatiquement toutes les échéances fiscales multi-dossiers.",
    readTime: "4 min",
    prerequisites: [
      "Au moins un mandat client actif dans Portefeuille & Mandats (/cabinet/dossiers).",
    ],
    steps: [
      {
        title: "Créer une mission & éditer la Lettre de Mission OECCA PDF (/cabinet/missions)",
        content:
          "Cliquez sur '+ Nouvelle Mission', sélectionnez le dossier client, le type de mission, la date limite et le collaborateur responsable. Sur chaque mission, cliquez sur « Lettre de Mission PDF » pour générer la lettre de mission officielle OECCA avec en-tête du cabinet et double cadre de signature.",
      },
      {
        title: "Synchroniser automatiquement les échéances clients (/cabinet/calendrier)",
        content:
          "Dans Calendrier Consolidé (/cabinet/calendrier), cliquez sur « ↻ Synchroniser échéances clients ». Nexera importe automatiquement et sans doublon toutes les obligations fiscales (TVA au 10, ITS/VPS/CNSS au 10, acomptes IS, Patente et Liasse au 30 avril) de vos clients mandatés.",
      },
      {
        title: "Filtrer les priorités et éviter tout retard",
        content:
          "Filtrez par statut (En retard, À venir, Déclarée) ou par dossier client pour concentrer votre équipe sur les échéances critiques avant les dates légales.",
      },
    ],
    expectedOutcome:
      "Toutes les missions sont réparties clairement et aucune échéance fiscale ou sociale d'un client n'est oubliée.",
    troubleshooting: [
      {
        problem: "La synchronisation calendrier renvoie 0 nouvelle échéance",
        solution:
          "Soit toutes les échéances clients sont déjà synchronisées, soit les entreprises clientes n'ont pas encore généré leur calendrier fiscal dans Fiscalité → Calendrier.",
      },
    ],
    nextGuideIds: ["cabinet-04-supervision-revue", "cabinet-05-validations-signatures"],
    tags: ["missions", "calendrier", "synchroniser échéances", "échéances fiscales", "multi-clients", "planification"],
  },
  {
    id: "cabinet-04-supervision-revue",
    chapterNumber: "Cabinet 04",
    title: "Supervision, Points de Revue Bloquants & Contrôle Qualité",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/supervision",
    legalRef: "Normes de Révision OHADA • Contrôle Qualité OECCA",
    summary:
      "Ouvrir, qualifier et lever les points de revue par module (Comptabilité, Fiscalité, RH & Paie, Notes de Frais) et documenter les diligences de contrôle avant visa.",
    readTime: "4 min",
    prerequisites: [
      "Un dossier client en cours de révision et des collaborateurs configurés dans Équipe & Habilitations.",
    ],
    steps: [
      {
        title: "Créer un Point de Revue qualifié (/cabinet/supervision)",
        content:
          "Sélectionnez le dossier client, le module concerné (Comptabilité Générale, Fiscalité & Déclarations, RH & Paie, Facturation, Notes de Frais) et la sévérité (Bloquant, Majeur, Mineur).",
      },
      {
        title: "Suivre et lever les points bloquants",
        content:
          "Un point de sévérité « Bloquant » matérialise une anomalie empêchant la validation finale du dossier (ex. compte d'attente 471 non soldé, rapprochement bancaire incomplet). Une fois corrigé, consignez la résolution et passez le point au statut LEVÉ.",
      },
      {
        title: "Préparer le passage en circuit de Visa",
        content:
          "Lorsque tous les points bloquants d'un dossier sont levés, le dossier est prêt pour le visa hiérarchique de l'Associé ou du Chef de Mission dans Validations & Visas (/cabinet/validations).",
      },
    ],
    expectedOutcome:
      "Chaque anomalie détectée pendant la révision est tracée, assignée et résolue avant toute certification.",
    nextGuideIds: ["cabinet-05-validations-signatures", "cabinet-06-communication-coffrefort"],
    tags: ["supervision", "points de revue", "bloquant", "révision", "contrôle qualité", "checklist"],
  },
  {
    id: "cabinet-05-validations-signatures",
    chapterNumber: "Cabinet 05",
    title: "Circuits de Visa, Propagation Liasse Fiscale & Signatures SHA-256",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/validations",
    legalRef: "Normes OECCA • Signature Électronique Probante SHA-256",
    summary:
      "Apposer un visa hiérarchique sur un livrable réel (Liasse Fiscale, Cycle de Paie, Rapport de Frais), propager automatiquement le visa sur la liasse client et sceller les PDF/FEC par empreinte SHA-256.",
    readTime: "4 min",
    prerequisites: [
      "Points de revue bloquants levés dans Supervision (/cabinet/supervision).",
      "Habilitation VALIDATION ou SIGNATURE pour le collaborateur signataire.",
    ],
    steps: [
      {
        title: "Apposer un Visa sur un livrable réel (/cabinet/validations)",
        content:
          "Cliquez sur '+ Apposer un Visa', choisissez le dossier client, le type de livrable (Liasse Fiscale, Cycle de Paie ou Rapport de Frais) puis sélectionnez directement le livrable dans la liste des objets réels du client.",
      },
      {
        title: "Propagation automatique du Visa vers la Liasse Fiscale client",
        content:
          "Lorsqu'un visa APPROUVÉ est apposé sur une Liasse Fiscale, Nexera met automatiquement à jour le statut certifié de cette liasse dans l'espace Fiscalité de l'entreprise cliente.",
      },
      {
        title: "Sceller un livrable par Signature Électronique (SHA-256)",
        content:
          "Cliquez sur « Signature Probante », sélectionnez le fichier livrable (PDF de Liasse, FEC, rapport d'audit) : son empreinte cryptographique SHA-256 est calculée automatiquement dans votre navigateur et enregistrée avec horodatage.",
      },
    ],
    expectedOutcome:
      "Les livrables remis aux clients et à la DGI sont officiellement visés et protégés contre toute altération par une empreinte SHA-256 vérifiable.",
    troubleshooting: [
      {
        problem: "Aucun livrable n'apparaît dans la liste déroulante lors du visa",
        solution:
          "Vérifiez que l'entreprise cliente a bien généré sa liasse fiscale (ou son cycle de paie) sur l'exercice en cours.",
      },
    ],
    nextGuideIds: ["cabinet-06-communication-coffrefort", "cabinet-07-temps-honoraires"],
    tags: ["validations", "visas", "liasse fiscale", "signature électronique", "sha-256", "certification"],
  },
  {
    id: "cabinet-06-communication-coffrefort",
    chapterNumber: "Cabinet 06",
    title: "Demandes de Pièces, Coffre-Fort Partagé & Messagerie Client",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/communication",
    summary:
      "Solliciter et relancer les pièces justificatives auprès des clients, déposer des documents sécurisés dans le coffre-fort partagé et dialoguer en direct avec chaque entreprise.",
    readTime: "4 min",
    prerequisites: [
      "Un mandat client actif dans Portefeuille & Mandats.",
    ],
    steps: [
      {
        title: "Créer et relancer une demande de pièce (/cabinet/communication)",
        content:
          "Créez une demande de pièce en précisant le dossier, l'intitulé (ex. Relevés bancaires Mars 2026) et la date limite. L'entreprise la voit instantanément dans Paramètres → Cabinet → Échanges et peut y répondre.",
      },
      {
        title: "Déposer un document dans le coffre-fort partagé",
        content:
          "Cliquez sur '+ Déposer un Document', sélectionnez le dossier client et importez directement votre fichier réel (PDF, Excel, Word, Image — max. 2 Mo). Le client peut le télécharger immédiatement.",
      },
      {
        title: "Utiliser la messagerie directe par dossier",
        content:
          "Échangez des précisions comptables ou fiscales directement sur le fil de discussion du dossier pour garder une trace centralisée au lieu de disperser les échanges par e-mail ou WhatsApp.",
      },
    ],
    expectedOutcome:
      "Toutes les pièces justificatives, livrables et discussions clients sont archivés par dossier et synchronisés en temps réel entre le cabinet et l'entreprise.",
    nextGuideIds: ["cabinet-07-temps-honoraires", "cabinet-08-equipe-habilitations-deontologie"],
    tags: ["communication", "demandes de pièces", "documents", "coffre-fort", "messagerie", "échanges"],
  },
  {
    id: "cabinet-07-temps-honoraires",
    chapterNumber: "Cabinet 07",
    title: "Suivi des Temps Passés & Facturation des Honoraires Cabinet",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/honoraires",
    summary:
      "Saisir les temps passés par collaborateur et par mission, émettre les notes d'honoraires par mandat client et suivre les encaissements et impayés du cabinet.",
    readTime: "3 min",
    prerequisites: [
      "Au moins un mandat client actif et une mission en cours.",
    ],
    steps: [
      {
        title: "Consigner les temps passés par dossier (/cabinet/honoraires)",
        content:
          "Saisissez les heures effectuées par collaborateur sur chaque mission afin d'analyser le temps réellement consommé par rapport au forfait convenu dans la lettre de mission.",
      },
      {
        title: "Émettre et suivre les Notes d'Honoraires",
        content:
          "Créez vos notes d'honoraires (forfait mensuel, révision annuelle, mission exceptionnelle), suivez leur statut (Émise, Payée, En retard) et enregistrez les règlements encaissés.",
      },
    ],
    expectedOutcome:
      "La rentabilité de chaque dossier est mesurée et la trésorerie d'honoraires du cabinet est suivie en temps réel.",
    nextGuideIds: ["cabinet-08-equipe-habilitations-deontologie"],
    tags: ["honoraires", "temps passés", "facturation cabinet", "rentabilité", "mandats", "impayés"],
  },
  {
    id: "cabinet-08-equipe-habilitations-deontologie",
    chapterNumber: "Cabinet 08",
    title: "Équipe, Rôle Stagiaire, Habilitations par Dossier & Déontologie OECCA",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/collaborateurs",
    legalRef: "Code de Déontologie OECCA • Secret Professionnel & Indépendance",
    summary:
      "Gérer les collaborateurs (Associés, Seniors, Juniors, Stagiaires, Assistants), cloisonner finement les droits par dossier (4 niveaux) et tracer les contrôles déontologiques.",
    readTime: "5 min",
    prerequisites: [
      "Rôle Administrateur ou Associé du cabinet.",
    ],
    steps: [
      {
        title: "Créer les profils Collaborateurs & Stagiaires (/cabinet/collaborateurs)",
        content:
          "Ajoutez chaque membre de l'équipe avec son rôle exact : ASSOCIÉ, COLLABORATEUR_SENIOR, COLLABORATEUR_JUNIOR, STAGIAIRE ou ASSISTANT, et rattachez-le à son compte utilisateur Nexera.",
      },
      {
        title: "Attribuer les 4 niveaux d'habilitation par dossier client",
        content:
          "Pour chaque dossier, choisissez le niveau d'accès du collaborateur :\n• CONSULTATION : lecture seule du dossier.\n• ANNOTATION : saisie de brouillons comptables et ouverture de points de revue (sans validation définitive).\n• VALIDATION : validation d'écritures et préparation des déclarations.\n• SIGNATURE : apposition de visas et signatures électroniques SHA-256.",
      },
      {
        title: "Comprendre le verrouillage strict des Stagiaires / Juniors / Assistants",
        content:
          "Par sécurité, les comptes STAGIAIRE, COLLABORATEUR_JUNIOR et ASSISTANT ne voient et ne peuvent ouvrir QUE les dossiers sur lesquels une habilitation explicite leur a été attribuée.",
      },
      {
        title: "Consigner les contrôles déontologiques & Dossier KYC / LBC-FT (/cabinet/deontologie)",
        content:
          "Enregistrez les vérifications d'indépendance, l'absence de conflit d'intérêts et tenez à jour l'onglet « Dossier KYC / LBC-FT (OECCA) » pour chaque client : identité du dirigeant, pièce d'identité, bénéficiaires effectifs, IFU/RCCM, niveau de risque anti-blanchiment et export CSV du registre.",
      },
    ],
    expectedOutcome:
      "Votre équipe travaille en toute sécurité avec une séparation stricte des pouvoirs par dossier, un encadrement maîtrisé des stagiaires et une conformité déontologique complète.",
    troubleshooting: [
      {
        problem: "Un stagiaire obtient un message d'accès refusé sur un dossier client",
        solution:
          "Ouvrez Équipe & Habilitations (/cabinet/collaborateurs), sélectionnez le stagiaire et ajoutez une habilitation explicite (ex. CONSULTATION ou ANNOTATION) sur le mandat client concerné.",
      },
    ],
    nextGuideIds: ["cabinet-09-suite-cabinet", "cabinet-10-moteur-expert-v24"],
    warning: "Ne confiez jamais un niveau VALIDATION ou SIGNATURE à un stagiaire sans supervision préalable d'un Chef de Mission ou Associé.",
    tags: ["collaborateurs", "stagiaire", "habilitations", "permissions", "consultation", "annotation", "validation", "signature", "déontologie", "oecca"],
  },
  {
    id: "cabinet-09-suite-cabinet",
    chapterNumber: "Cabinet 09",
    title: "Suite Cabinet : Gestion Interne, Rentabilité, Groupes, Dossier Permanent & AGO",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/suite",
    legalRef: "AUSCGIE OHADA • OECCA • e-MECeF DGI",
    summary:
      "Piloter la comptabilité/paie interne du cabinet (« Mon Cabinet »), suivre la rentabilité et la balance âgée des honoraires, consolider les groupes de sociétés, tenir le dossier permanent et préparer les AGO annuelles.",
    readTime: "6 min",
    prerequisites: [
      "Accès Administrateur ou Associé du cabinet (/cabinet/suite).",
    ],
    steps: [
      {
        title: "Basculer sur « Mon Cabinet » (Compta / Paie interne du cabinet)",
        content:
          "Cliquez sur « Mon Cabinet (Compta / Paie interne) » en haut à droite de /cabinet/suite pour tenir directement la comptabilité, la paie et la fiscalité propres au cabinet, sans créer de compte séparé.",
      },
      {
        title: "Rentabilité par dossier, Balance âgée & e-MECeF Cabinet",
        content:
          "Suivez le recouvrement des notes d'honoraires (0–30j, 31–60j, +60j), relancez en 1 clic les notes échues (> 30j), mesurez la marge horaire par dossier et configurez vos identifiants e-MECeF DGI.",
      },
      {
        title: "Groupes de Sociétés & Consolidation Multi-Sociétés",
        content:
          "Regroupez vos holdings et filiales (avec taux de détention et méthode d'intégration) pour obtenir la synthèse consolidée des produits, charges, résultats, trésorerie et la détection automatique des soldes intragroupes (451/181/458) à éliminer.",
      },
      {
        title: "Dossier Permanent, Secrétariat Juridique (AGO) & Reprise Balance N-1",
        content:
          "Archivez les documents permanents (Statuts, RCCM, IFU, baux, emprunts), préparez et imprimez les procès-verbaux d'AGO d'approbation des comptes, et importez une balance N-1 en CSV/Excel pour reprendre un nouveau dossier client en quelques minutes.",
      },
    ],
    expectedOutcome:
      "Votre cabinet dispose d'un poste de pilotage interne complet couvrant la rentabilité, les groupes, le juridique annuel et la reprise de dossiers.",
    nextGuideIds: ["cabinet-10-moteur-expert-v24"],
    tags: ["suite cabinet", "mon cabinet", "rentabilité", "consolidation", "groupe", "holding", "dossier permanent", "ago", "juridique", "reprise balance"],
  },
  {
    id: "cabinet-10-moteur-expert-v24",
    chapterNumber: "Cabinet 10",
    title: "Moteur Expert-Comptable V2.4 : Audit OHADA, Passage Fiscal IS, DAT, SHA-256, OCR, Cut-Off & Plaquette SIG",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/cabinet/suite",
    legalRef: "SYSCOHADA Révisé • CGI Bénin • Art. 664 AUSCGIE OHADA • ONECCA",
    summary:
      "Exécuter les 8 contrôles d'audit avant clôture, calculer le résultat fiscal (IS/IMF), constituer le Dossier Annuel de Travail (DAT) avec double visa, émettre des attestations scellées SHA-256, pré-comptabiliser par OCR, générer les écritures de cut-off + extourne N+1 et éditer la Plaquette de gestion SIG.",
    readTime: "7 min",
    prerequisites: [
      "Au moins un dossier client rattaché activement au cabinet avec un exercice comptable ouvert.",
    ],
    steps: [
      {
        title: "1. Scanner Audit OHADA avant clôture (8 contrôles automatiques)",
        content:
          "Sélectionnez le dossier client et l'exercice dans l'onglet « Moteur Expert V2.4 » (/cabinet/suite). Le scanner vérifie automatiquement : caisses créditrices (57), comptes d'attente non soldés (471/472/58), comptes tiers inversés (401/411), non-lettrés > 90j, brouillons en attente, cadrage TVA (cl. 70 vs déclarations), cadrage Paie (66 vs bulletins RH) et immobilisations sans dotation, avec un score d'audit sur 100.",
      },
      {
        title: "2. Tableau de Passage Résultat Comptable → Résultat Fiscal (IS)",
        content:
          "Vérifiez le résultat comptable importé en direct, complétez les réintégrations fiscales (ex. amendes 647 pré-détectées), déductions et déficits antérieurs (N-1 à N-3), puis vérifiez le calcul automatique de l'IS, de l'IMF et du solde IS avant de viser.",
      },
      {
        title: "3. DAT, Workpapers, Circularisations & Attestations SHA-256",
        content:
          "Créez vos feuilles de travail et circularisations tiers par cycle OHADA, apposez le double visa (Collaborateur puis Associé), exportez le Dossier Annuel de Travail (DAT) complet, puis émettez l'attestation officielle ONECCA scellée par empreinte cryptographique SHA-256.",
      },
      {
        title: "4. Pré-compta OCR 1-clic, Cut-Off (+ Extourne N+1), Règles Bancaires & Lettrage Auto",
        content:
          "• Pré-compta OCR : collez/déposez une facture fournisseur pour extraire IFU, n° facture, HT/TVA/TTC et générer l'écriture d'achat en 1 clic.\n• Cut-Off : générez en 1 clic vos écritures CCA (476), PCA (477), FNP (4081), FAE (4181) ou Provision client (491) avec extourne automatique au 01/01/N+1.\n• Règles bancaires & Lettrage : définissez des règles par mot-clé et lancez le lettrage automatique de masse sur les comptes 401/411.",
      },
      {
        title: "5. Plaquette de Gestion SIG & Alerte Légale OHADA (Art. 664 AUSCGIE)",
        content:
          "Consultez et imprimez la plaquette annuelle complète (Marge, VA, EBE, Résultat d'exploitation, CAF, FR, BFR, Trésorerie Nette, DSO/DPO). Si les capitaux propres tombent sous la moitié du capital social, une alerte légale Art. 664 AUSCGIE s'affiche automatiquement.",
      },
    ],
    expectedOutcome:
      "Votre dossier de clôture est audité, fiscalement cadré, documenté (DAT), scellé (SHA-256) et accompagné d'une plaquette de conseil prête à présenter au dirigeant.",
    nextGuideIds: ["cabinet-05-validations-signatures", "compta-07-etats-financiers"],
    tags: ["expert-comptable", "audit", "contrôles", "passage fiscal", "is", "dat", "workpapers", "circularisation", "sha-256", "attestation", "ocr", "cut-off", "cca", "fnp", "extourne", "lettrage", "plaquette", "sig", "art 664", "ohada"],
  },
];
