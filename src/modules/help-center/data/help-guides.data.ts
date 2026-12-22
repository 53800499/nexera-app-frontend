import { HelpArticle, ContextualHelpMapping } from "../types/help-center.types";
import { COMPTABILITE_HELP_ARTICLES } from "./help-guides-comptabilite.data";
import { RH_HELP_ARTICLES } from "./help-guides-rh.data";
import { CABINET_HELP_ARTICLES } from "./help-guides-cabinet.data";
import { PLATFORM_HELP_ARTICLES } from "./help-guides-platform.data";

export const HELP_ARTICLES: HelpArticle[] = [
  // =========================================================================
  // 1. PRISE EN MAIN & TABLEAU DE BORD GLOBAL
  // =========================================================================
  {
    id: "guide-demarrage",
    title: "Premiers pas et configuration initiale de l'entreprise",
    category: "demarrage",
    categoryLabel: "Prise en Main",
    route: "/",
    summary: "Configuration initiale du compte société, numéro IFU légal, régime fiscal, sécurité 2FA et prise en main de l'interface.",
    readTime: "3 min",
    tags: ["démarrage", "ifu", "configuration", "raccourcis", "2fa", "sécurité", "connexion"],
    steps: [
      {
        title: "1. Première connexion et mot de passe sécurisé",
        content: "Connectez-vous sur votre espace Nexera avec vos identifiants temporaires. Personnalisez immédiatement votre mot de passe et activez l'authentification à deux facteurs (2FA) dans votre profil.",
      },
      {
        title: "2. Paramétrer l'IFU et les mentions légales",
        content: "Dans Paramètres -> Société, saisissez le numéro IFU légal (13 chiffres), le RCCM, l'adresse du siège, le centre des impôts de rattachement et le régime fiscal d'assujettissement (Réel normal, RSI ou TPS).",
      },
      {
        title: "3. Inviter vos premiers collaborateurs",
        content: "Dans Utilisateurs, invitez vos comptables, commerciaux, gestionnaires RH et magasiniers en leur assignant un rôle strict (RBAC) pour cloisonner les accès.",
      },
      {
        title: "4. Maîtriser les raccourcis de navigation",
        content: "Pressez Ctrl + K (ou Cmd + K) à tout moment pour lancer la recherche universelle, ou cliquez sur l'icône '?' dans l'en-tête pour ouvrir le tiroir d'aide contextuelle de l'écran en cours.",
      },
    ],
    tips: "Le numéro IFU est la clé de voûte de vos déclarations fiscales et de l'édition de vos factures normalisées.",
    prerequisites: [
      "Disposer de vos identifiants de connexion (email + mot de passe).",
      "Avoir sous la main les informations légales de votre société : IFU (13 chiffres), RCCM, adresse, centre des impôts et logo.",
    ],
    expectedOutcome:
      "Votre compte est sécurisé (2FA), votre entreprise est identifiée légalement et vos collaborateurs peuvent commencer à travailler chacun dans son périmètre.",
    troubleshooting: [
      {
        problem: "Un menu n'apparaît pas dans ma barre latérale",
        solution:
          "Votre rôle n'inclut pas cette permission. Demandez à l'administrateur d'ajuster votre rôle dans Rôles (/roles/matricede-permissions).",
      },
      {
        problem: "Ma session se déconnecte après inactivité",
        solution:
          "Les jetons d'accès sont renouvelés automatiquement jusqu'à 7 jours ; reconnectez-vous simplement si votre session a expiré.",
      },
    ],
    nextGuideIds: ["settings-parametres", "compta-01-dashboard-exercices", "crm-clients"],
    warning: "Un compte sans 2FA expose vos données financières en cas de compromission d'adresse e-mail.",
    faq: [
      {
        q: "Où modifier les informations de mon entreprise ?",
        a: "Rendez-vous dans le menu Paramètres (icône engrenage) pour mettre à jour la raison sociale, l'IFU, le logo et les coordonnées bancaires.",
      },
    ],
  },

  // =========================================================================
  // 2. CRM & GESTION CLIENTS
  // =========================================================================
  {
    id: "crm-clients",
    title: "Fiche Client 360°, Conformité IFU & Suivi des En-cours",
    category: "crm",
    categoryLabel: "CRM & Relations Clients",
    route: "/clients",
    legalRef: "CGI Bénin Art. 130-133 (AIB) • AUDCIF Compte 411",
    summary: "Créer et gérer les clients, contrôler la validité de l'IFU, surveiller le plafond d'en-cours de crédit et suivre l'historique commercial complet.",
    readTime: "4 min",
    tags: ["clients", "crm", "ifu", "en-cours", "créances", "compte 411", "tiers"],
    steps: [
      {
        title: "1. Créer une nouvelle fiche client",
        content: "Accédez à Clients (/clients) et cliquez sur '+ Nouveau Client'. Renseignez la raison sociale, l'adresse physique, l'email de facturation et le téléphone WhatsApp professionnel.",
      },
      {
        title: "2. Renseigner l'IFU et le statut fiscal",
        content: "Pour les clients entreprises, saisissez impérativement le numéro IFU à 13 chiffres. Nexera vérifie la cohérence du format. L'IFU permet à votre client de bénéficier du taux d'AIB réduit de 1% au lieu du taux pénalisant de 5%.",
      },
      {
        title: "3. Définir le plafond d'en-cours et les conditions de paiement",
        content: "Fixez la limite maximale de crédit toléré (ex : 5 000 000 FCFA) et le délai de règlement (Comptant, 15 jours, 30 jours fin de mois). En cas de dépassement, le système avertit le commercial lors de l'émission d'un devis.",
      },
      {
        title: "4. Exploiter la vue 360° du client",
        content: "Ouvrez la fiche client pour consulter en un clic l'historique des devis, les commandes en cours, les factures impayées et l'état des encaissements.",
      },
    ],
    tips: "Pensez à rattacher le compte bancaire de virement préféré du client pour fluidifier la réconciliation des encaissements.",
    prerequisites: [
      "Avoir la raison sociale, l'adresse et le numéro IFU (13 chiffres) du client entreprise.",
    ],
    expectedOutcome:
      "La fiche client est active, son taux d'AIB (1%, 3% ou 5%) est correctement déterminé et vous pouvez lui émettre des devis et factures.",
    nextGuideIds: ["invoicing-catalogue", "invoicing-devis", "invoicing-factures"],
    warning: "La facturation d'une société sans mention de son IFU peut faire requalifier la transaction au taux de retenue AIB de 5%.",
    faq: [
      {
        q: "Comment bloquer un client en contentieux d'impayés ?",
        a: "Dans la fiche du client, passez son statut à 'Suspendu' ou mettez son plafond d'en-cours à 0 FCFA pour empêcher la validation de nouvelles commandes.",
      },
    ],
  },

  // =========================================================================
  // 3. CATALOGUE & GRILLES TARIFAIRES
  // =========================================================================
  {
    id: "invoicing-catalogue",
    title: "Catalogue Produits, Prestations de Services & TVA",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/catalogue",
    legalRef: "CGI Bénin Art. 248 (TVA 18% / 0%) • SYSCOHADA Comptes 701/706",
    summary: "Administrer la base des articles et prestations, définir les familles, prix HT/TTC, comptes de produits et taux de TVA applicables.",
    readTime: "3 min",
    tags: ["catalogue", "articles", "services", "prix", "tva 18%", "marge", "sku"],
    steps: [
      {
        title: "1. Créer un article ou un service",
        content: "Dans Catalogue (/catalogue), cliquez sur '+ Nouvel Article'. Indiquez la référence (SKU), la désignation commerciale imprimée sur les factures et la famille de produits.",
      },
      {
        title: "2. Choisir la nature : Produit stocké vs Prestation de service",
        content: "• Marchandise stockable : Active automatiquement la traçabilité dans le module Stock (entrées, sorties, inventaires et CMUP).\n• Prestation intellectuelle : Ne génère aucun mouvement physique d'entrepôt.",
      },
      {
        title: "3. Définir le prix et le régime de TVA",
        content: "Renseignez le prix d'achat HT (pour le suivi de marge) et le prix de vente HT. Choisissez le taux de TVA (18% taux normal, ou 0% exonéré selon l'art. 248 du CGI). Nexera calcule automatiquement le prix TTC.",
      },
      {
        title: "4. Importer le catalogue en masse",
        content: "Utilisez le bouton 'Importer Excel / CSV' pour téléverser votre base de données existante avec les colonnes modèles fournies.",
      },
    ],
    tips: "Renseignez systématiquement le prix d'achat unitaire pour permettre aux rapports de calculer votre marge commerciale brute en temps réel.",
    expectedOutcome:
      "Vos articles et prestations sont disponibles en autocomplétion lors de la création des devis, commandes et factures.",
    nextGuideIds: ["invoicing-devis", "stock-gestion"],
  },

  // =========================================================================
  // 4. DEVIS & PROPOSITIONS COMMERCIALES
  // =========================================================================
  {
    id: "invoicing-devis",
    title: "Création, Envoi et Conversion de Devis Clients",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/devis",
    summary: "Rédiger des devis professionnels aux couleurs de l'entreprise, suivre les statuts de négociation, envoyer par email et convertir en commande en 1-clic.",
    readTime: "3 min",
    tags: ["devis", "propositions", "ventes", "conversion", "chiffrage", "remises"],
    steps: [
      {
        title: "1. Rédiger une proposition commerciale",
        content: "Accédez à Devis (/devis) et cliquez sur '+ Nouveau Devis'. Sélectionnez le client ; ses coordonnées et conditions de règlement se chargent automatiquement.",
      },
      {
        title: "2. Ajouter les lignes et remises",
        content: "Ajoutez les articles du catalogue ou saisissez des prestations libres. Vous pouvez appliquer une remise par ligne ou globale sur le devis.",
      },
      {
        title: "3. Envoyer le devis au client",
        content: "Téléchargez le PDF normalisé avec la mention 'Bon pour accord' ou cliquez sur 'Envoyer par Email' directement depuis Nexera.",
      },
      {
        title: "4. Convertir en bon de commande en 1-clic",
        content: "Dès acceptation du client, cliquez sur 'Convertir en Commande'. Le devis passe au statut GAGNÉ et la commande ferme est générée sans aucune ressaisie.",
      },
    ],
    tips: "Fixez toujours une date limite de validité pour protéger votre entreprise contre les hausses de prix de vos fournisseurs.",
    prerequisites: [
      "Client créé (/clients) et articles ou prestations configurés (/catalogue).",
    ],
    expectedOutcome:
      "Le devis PDF est transmis au client et peut être converti en Commande en 1 clic dès réception de son accord.",
    nextGuideIds: ["invoicing-commandes", "invoicing-factures"],
  },

  // =========================================================================
  // 5. COMMANDES CLIENTS & BONS DE LIVRAISON
  // =========================================================================
  {
    id: "invoicing-commandes",
    title: "Gestion des Commandes, Réservation de Stock & Expédition",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/commandes",
    summary: "Confirmer les commandes clients, réserver les quantités en stock, éditer les bons de livraison et déclencher la facturation.",
    readTime: "4 min",
    tags: ["commandes", "livraison", "bon de livraison", "réservation stock", "expédition"],
    steps: [
      {
        title: "1. Confirmer la commande client",
        content: "Rendez-vous dans Commandes (/commandes). Ouvrez la commande issue du devis ou créée directement. Cliquez sur 'Confirmer la Commande' : le stock physique est réservé.",
      },
      {
        title: "2. Suivre la préparation en entrepôt",
        content: "Le responsable logistique visualise les commandes à préparer et prépare le colisage selon les stocks disponibles par dépôt.",
      },
      {
        title: "3. Générer le Bon de Livraison",
        content: "Cliquez sur 'Créer Bon de Livraison'. Ajustez les quantités si la livraison est partielle. Le bon est imprimé pour signature par le client à la réception.",
      },
      {
        title: "4. Facturer la commande",
        content: "Cliquez sur 'Générer Facture'. La facture définitive est émise en conservant le lien vers la commande pour la piste d'audit.",
      },
    ],
    prerequisites: [
      "Devis accepté ou création directe d'une commande client.",
      "Stock disponible dans l'entrepôt pour les marchandises stockables.",
    ],
    expectedOutcome:
      "Le stock est réservé, le Bon de Livraison est édité et la facture associée peut être générée sans ressaisie.",
    nextGuideIds: ["invoicing-factures", "stock-gestion"],
  },

  // =========================================================================
  // 6. FACTURATION & VENTES NORMALISÉES (e-MECeF)
  // =========================================================================
  {
    id: "invoicing-factures",
    title: "Émission de Factures Normalisées e-MECeF, TVA & Retenues AIB",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/factures",
    legalRef: "CGI Bénin 2026 Art. 130-133, 248 • Réforme e-MECeF / SyGMEF DGI",
    summary: "Créer et certifier les factures avec normalisation e-MECeF DGI (QR Code, NIM, Code MECeF), appliquer la TVA 18% et l'acompte AIB, alimenter la déclaration fiscale et émettre des avoirs certifiés.",
    readTime: "4 min",
    tags: ["factures", "ventes", "e-mecef", "dgi bénin", "qr code", "tva 18%", "aib", "avoir", "normalisée"],
    steps: [
      {
        title: "1. Créer une nouvelle facture",
        content: "Rendez-vous dans Factures (/factures) et cliquez sur '+ Nouvelle Facture'. Sélectionnez le client et vérifiez la conformité de son IFU à 13 chiffres.",
      },
      {
        title: "2. Vérifier les lignes, la TVA et l'AIB",
        content: "Les articles taxables appliquent la TVA à 18%. Si l'opération est soumise à l'Acompte sur Impôt assis sur les Bénéfices (AIB), le montant (1% ou 5%) est calculé et affiché distinctement dans le total Net à payer (TTC + AIB).",
      },
      {
        title: "3. Valider et Émettre définitivement",
        content: "Cliquez sur 'Valider et Émettre'. Cette action fige définitivement la facture avec son numéro chrono officiel, décrémente les stocks, génère l'écriture comptable de vente, alimente la TVA collectée et enregistre automatiquement la retenue AIB (si applicable) dans Fiscalité → AIB.",
      },
      {
        title: "4. Normaliser auprès de la DGI (e-MECeF)",
        content: "Cliquez sur 'Normaliser (e-MECeF)'. Nexera communique avec les serveurs de la DGI (SyGMEF) et intègre le cartouche vert officiel : Numéro d'Identification de la Machine (NIM), compteurs de vente, Code de Sécurité MECeF, horodatage certifié et QR Code scannable de vérification.",
      },
      {
        title: "5. Télécharger et imprimer le PDF certifié",
        content: "Téléchargez le PDF officiel certifié. En cas de facture normalisée, le cartouche vert e-MECeF et le QR Code de conformité DGI sont automatiquement incrustés au bas du document.",
      },
      {
        title: "6. Émettre un Avoir en cas d'annulation ou retour",
        content: "Une facture validée ne peut être supprimée : cliquez sur 'Créer un Avoir'. Vous pouvez émettre un avoir total ou partiel avec normalisation e-MECeF de référence ; Nexera recalcule automatiquement la TVA collectée du mois et génère l'écriture comptable d'avoir.",
      },
    ],
    tips: "Toute facture validée alimente automatiquement le journal des ventes en comptabilité et la déclaration de TVA du mois en cours sans aucune ressaisie.",
    prerequisites: [
      "Client créé avec IFU renseigné (/clients).",
      "Pour la normalisation e-MECeF : configuration NIM et jeton API DGI active dans Paramètres → e-MECeF (/parametres/emecef).",
    ],
    expectedOutcome:
      "La facture dispose de son numéro chrono définitif, du cartouche/QR Code e-MECeF (si normalisée), et alimente automatiquement la Comptabilité et la TVA.",
    troubleshooting: [
      {
        problem: "La normalisation e-MECeF renvoie une erreur de connexion ou de jeton",
        solution:
          "Vérifiez votre NIM, votre clé API SyGMEF et le mode (Test / Production) dans Paramètres → e-MECeF (/parametres/emecef).",
      },
      {
        problem: "Je dois modifier une facture déjà validée",
        solution:
          "Une facture validée ne peut plus être modifiée ni supprimée (règle DGI). Utilisez le bouton 'Créer un Avoir' pour annuler ou corriger le montant.",
      },
    ],
    nextGuideIds: ["invoicing-encaissements", "compta-05-flux-evenements", "fiscalite-03-tva"],
    warning: "La normalisation e-MECeF nécessite que votre NIM et clé d'API DGI soient actifs et rattachés à votre IFU sur le portail SyGMEF.",
  },

  // =========================================================================
  // 7. ENCAISSEMENTS & RÈGLEMENTS CLIENTS
  // =========================================================================
  {
    id: "invoicing-encaissements",
    title: "Enregistrement des Encaissements & Quittances de Paiement",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/encaissements",
    legalRef: "CGI Bénin (Plafond espèces 100 000 FCFA) • SYSCOHADA Journal Banque/Caisse",
    summary: "Consigner les paiements clients (virement, chèque, Mobile Money, espèces), lettrer les factures soldées et émettre les reçus de règlement.",
    readTime: "3 min",
    tags: ["encaissements", "règlements", "paiements", "lettrage", "reçus", "espèces 100k", "momo"],
    steps: [
      {
        title: "1. Enregistrer un règlement",
        content: "Dans Encaissements (/encaissements), cliquez sur '+ Nouvel Encaissement'. Sélectionnez le client et le mode de règlement (Virement bancaire, Chèque, Mobile Money ou Espèces).",
      },
      {
        title: "2. Respecter le plafond légal d'espèces de 100 000 FCFA",
        content: "Conformément au CGI Bénin, tout règlement d'un montant égal ou supérieur à 100 000 FCFA doit impérativement être opéré par voie bancaire ou Mobile Money traçable.",
      },
      {
        title: "3. Lettrer avec les factures en attente",
        content: "Cochez la ou les factures soldées par ce versement. En cas de montant partiel, le solde restant dû est recalculé automatiquement.",
      },
      {
        title: "4. Émettre le reçu d'encaissement (PDF)",
        content: "Générez et transmettez au client sa quittance officielle d'encaissement portant la référence de transaction bancaire.",
      },
    ],
    prerequisites: [
      "Au moins une facture émise et non totalement soldée pour ce client.",
    ],
    expectedOutcome:
      "La facture passe au statut PAYÉE (ou PARTIELLEMENT PAYÉE), le reçu PDF est prêt et l'événement d'encaissement est transmis au moteur comptable.",
    nextGuideIds: ["invoicing-relances", "compta-06-livres-lettrage-rapprochement"],
  },

  // =========================================================================
  // 8. RELANCES CLIENTS & RECOUVREMENT
  // =========================================================================
  {
    id: "invoicing-relances",
    title: "Balance Âgée des Créances & Procédure de Relance d'Impayés",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/relances",
    summary: "Surveiller les créances échues, classifier les retards par tranche d'âge et automatiser les relances amiables et mises en demeure.",
    readTime: "3 min",
    tags: ["relances", "recouvrement", "créances", "impayés", "balance âgée", "mise en demeure"],
    steps: [
      {
        title: "1. Consulter la balance âgée",
        content: "Rendez-vous dans Relances (/relances). Le tableau de bord classe les retards : 1-30 jours, 31-60 jours, plus de 60 jours.",
      },
      {
        title: "2. Déclencher une relance amiable par e-mail ou WhatsApp",
        content: "Sélectionnez les factures échues de niveau 1 et envoyez le modèle de rappel courtois pré-rempli.",
      },
      {
        title: "3. Émettre un courrier officiel de mise en demeure",
        content: "Pour les retards de plus de 60 jours, générez la sommation formelle de payer (PDF) avant transmission au service contentieux ou avocat.",
      },
    ],
    expectedOutcome:
      "Toutes les relances envoyées sont tracées dans Relances → Historique (/relances/historique) pour constituer un dossier probant en cas de contentieux.",
    nextGuideIds: ["invoicing-encaissements", "reports-analyses"],
  },

  // =========================================================================
  // 8B. ACHATS & FOURNISSEURS (PROCURE-TO-PAY)
  // =========================================================================
  {
    id: "achats-fournisseurs",
    title: "Fournisseurs (401), Factures d'Achat, TVA Déductible & AIB Opérée",
    category: "facturation",
    categoryLabel: "Achats & Fournisseurs",
    route: "/achats",
    legalRef: "CGI Bénin Art. 130-133 (AIB 1%/3%/5%) • Plafond espèces 100 000 FCFA • SYSCOHADA 401/60x",
    summary:
      "Gérer vos fiches fournisseurs, enregistrer vos factures d'achat, calculer automatiquement la TVA déductible et la retenue AIB opérée, générer l'écriture au journal ACH et suivre vos règlements.",
    readTime: "4 min",
    prerequisites: [
      "Créer la fiche fournisseur dans Achats → Fournisseurs (/achats/fournisseurs) avec son numéro IFU à 13 chiffres.",
    ],
    steps: [
      {
        title: "1. Créer le fournisseur (/achats/fournisseurs)",
        content:
          "Renseignez la raison sociale, l'IFU (13 chiffres), la catégorie et le délai de règlement. Sans IFU, Nexera applique automatiquement le taux d'AIB légal de 5% (au lieu de 1% marchandises / 3% services).",
      },
      {
        title: "2. Saisir la facture d'achat (/achats)",
        content:
          "Sélectionnez le fournisseur, la référence de sa facture, la nature de l'achat et les lignes HT/TVA. Nexera calcule en direct la TVA déductible, la retenue AIB opérée et le Net à payer au fournisseur.",
      },
      {
        title: "3. Valider pour alimenter Comptabilité & Fiscalité",
        content:
          "Cliquez sur « Valider » : l'écriture équilibrée (60x + 445 / 401 + 447) est envoyée au journal ACH en file de validation, la TVA déductible s'ajoute à la déclaration du mois et la retenue AIB opérée est enregistrée dans Fiscalité → AIB.",
      },
      {
        title: "4. Enregistrer les règlements fournisseurs",
        content:
          "Cliquez sur « Régler » pour consigner un paiement total ou partiel. Tout règlement en espèces ≥ 100 000 FCFA est bloqué conformément au CGI Bénin.",
      },
    ],
    expectedOutcome:
      "Vos dettes fournisseurs (compte 401) sont à jour, votre TVA déductible est récupérée automatiquement et vos retenues AIB opérées sont prêtes avant le 10 du mois.",
    nextGuideIds: ["fiscalite-03-tva", "fiscalite-05-aib", "compta-04-validation"],
    tags: ["achats", "fournisseurs", "401", "factures achat", "tva déductible", "aib opérée", "règlements"],
  },

  // =========================================================================
  // 8C. IMMOBILISATIONS & AMORTISSEMENTS (SYSCOHADA CLASSE 2)
  // =========================================================================
  {
    id: "immobilisations-amortissements",
    title: "Registre des Immobilisations, Amortissements & Dotations OD (681 / 28x)",
    category: "comptabilite",
    categoryLabel: "Immobilisations & Amortissements",
    route: "/immobilisations",
    legalRef: "AUDCIF SYSCOHADA Classe 2 / 28x / 681 • Notes 3A à 3D",
    summary:
      "Tenir le registre des immobilisations corporelles, incorporelles et financières, calculer les tableaux d'amortissement linéaire ou dégressif au prorata temporis et comptabiliser automatiquement les dotations annuelles.",
    readTime: "4 min",
    prerequisites: [
      "Un exercice comptable ouvert pour la génération automatique de l'écriture OD 681/28x.",
    ],
    steps: [
      {
        title: "1. Enregistrer une immobilisation (/immobilisations)",
        content:
          "Cliquez sur '+ Nouvelle Immobilisation', choisissez la catégorie SYSCOHADA (Logiciels, Bâtiments, Matériel informatique, Véhicules…), saisissez la valeur d'acquisition HT, la méthode (Linéaire ou Dégressif) et la durée d'utilité.",
      },
      {
        title: "2. Consulter le tableau d'amortissement",
        content:
          "Cliquez sur « Plan » sur la ligne du bien pour vérifier année par année la VNC début, la dotation calculée au prorata temporis, le cumul et la VNC de fin d'exercice.",
      },
      {
        title: "3. Comptabiliser les dotations annuelles (681 / 28x)",
        content:
          "En fin d'exercice, cliquez sur « Dotations [Année] » : Nexera transmet l'écriture OD équilibrée (Débit 681 / Crédit 28x) dans Comptabilité → File de Validation et met à jour la VNC.",
      },
      {
        title: "4. Gérer une cession ou mise au rebut",
        content:
          "Cliquez sur « Sortir » pour enregistrer la vente ou la mise au rebut d'un bien et calculer automatiquement la plus-value ou moins-value de cession.",
      },
    ],
    expectedOutcome:
      "Votre registre d'immobilisations est conforme SYSCOHADA, vos dotations annuelles sont comptabilisées sans tableur manuel et votre VNC alimente directement le Bilan et les Notes 3A–3D.",
    nextGuideIds: ["compta-04-validation", "compta-07-etats-financiers"],
    tags: ["immobilisations", "amortissements", "classe 2", "681", "28x", "vnc", "cession", "linéaire", "dégressif"],
  },

  // =========================================================================
  // 9. GESTION DES STOCKS & VALORISATION CMUP
  // =========================================================================
  {
    id: "stock-gestion",
    title: "Gestion des Stocks, Mouvements, Inventaires & Valorisation CMUP",
    category: "stock",
    categoryLabel: "Stocks & Approvisionnements",
    route: "/stock/mouvements",
    legalRef: "AUDCIF OHADA Art. 40 (Valorisation CMUP) • Comptes 31/32/37",
    summary: "Suivre les stocks en temps réel par dépôt, enregistrer les entrées/sorties, réaliser les transferts inter-dépôts, mener l'inventaire physique et calculer la valeur au CMUP.",
    readTime: "5 min",
    tags: ["stock", "cmup", "entrepôts", "inventaires", "transferts", "mouvements", "alertes"],
    steps: [
      {
        title: "1. Administrer les entrepôts et dépôts",
        content: "Dans Stocks -> Entrepôts (/stock/entrepots), configurez vos magasins de stockage avec les responsables de site.",
      },
      {
        title: "2. Suivre les mouvements d'entrée et de sortie",
        content: "Chaque réception fournisseur incrémente le stock et recalcule le Coût Moyen Unitaire Pondéré (CMUP). Chaque vente décrémente le stock disponible.",
      },
      {
        title: "3. Transférer des articles entre dépôts",
        content: "Dans Transferts (/stock/transferts), déplacez des marchandises d'un magasin A vers un magasin B avec génération du bon de transfert inter-magasins.",
      },
      {
        title: "4. Réaliser la session d'inventaire physique périodique",
        content: "Dans Inventaires (/stock/inventaires), lancez le comptage physique à l'aveugle, saisissez les quantités constatées et validez les écarts (mali/boni d'inventaire) pour ajuster la comptabilité.",
      },
      {
        title: "5. Obtenir la valorisation pour le Bilan SYSCOHADA",
        content: "Dans Valorisation (/stock/valorisation), consultez la valeur financière totale de vos stocks en FCFA requise pour le poste Stocks de l'actif circulant.",
      },
    ],
    tips: "Le CMUP est recalculé automatiquement à chaque bon d'entrée sans aucune formule manuelle à tenir sur tableur.",
    prerequisites: [
      "Articles stockables créés dans Catalogue (/catalogue).",
      "Au moins un entrepôt configuré dans Stocks → Entrepôts (/stock/entrepots).",
    ],
    expectedOutcome:
      "Vos quantités en stock sont exactes par dépôt, les alertes de rupture (/stock/alertes) sont actives et la valorisation CMUP est prête pour le bilan.",
    troubleshooting: [
      {
        problem: "Un article du catalogue n'apparaît pas dans les mouvements de stock",
        solution:
          "Vérifiez que sa nature dans Catalogue (/catalogue) est bien définie sur 'Produit stockable' et non 'Prestation de service'.",
      },
    ],
    nextGuideIds: ["invoicing-commandes", "compta-07-etats-financiers"],
    warning: "L'inventaire physique annuel est une obligation légale d'ordre public pour la sincérité des comptes de la liasse fiscale.",
  },

  // =========================================================================
  // 10. COMPTABILITÉ SYSCOHADA (8 GUIDES COMPLETS)
  // =========================================================================
  ...COMPTABILITE_HELP_ARTICLES,

  // =========================================================================
  // 11. RH & PAIE (5 GUIDES COMPLETS)
  // =========================================================================
  ...RH_HELP_ARTICLES,

  // =========================================================================
  // 13. NOTES DE FRAIS, DÉPENSES & MISSIONS
  // =========================================================================
  {
    id: "frais-gestion",
    title: "Déclaration des Notes de Frais, Missions, Cartes & Récupération TVA",
    category: "frais",
    categoryLabel: "Notes de Frais",
    route: "/notes-frais",
    legalRef: "CGI Bénin (Plafond espèces 100 000 FCFA & TVA déductible)",
    summary: "Déclarer les dépenses professionnelles avec reçus scannés, gérer les ordres de mission, cartes d'entreprise et avances, appliquer la validation manager, récupérer la TVA et transférer vers la Paie ou la Comptabilité.",
    readTime: "4 min",
    prerequisites: [
      "Disposer du justificatif (reçu/facture) lisible pour chaque dépense.",
      "Politique et catégories de dépenses configurées dans Notes de Frais → Paramètres (/notes-frais/parametres).",
    ],
    tags: ["notes de frais", "dépenses", "justificatifs", "missions", "cartes", "avances", "tva déductible", "remboursements"],
    steps: [
      {
        title: "1. Déclarer une dépense avec justificatif réel",
        content: "Dans Mes Dépenses (/notes-frais/mes-depenses), saisissez la date, le montant, le commerçant, la catégorie (hôtel, transport, repas) et téléversez votre justificatif réel (image JPG/PNG/WebP ou PDF jusqu'à 2 Mo) stocké de façon sécurisée. Pour les déplacements, créez d'abord un Ordre de Mission dans Missions (/notes-frais/missions).",
      },
      {
        title: "2. Contrôle automatique des plafonds & cartes d'entreprise",
        content: "Nexera contrôle que les paiements en espèces ne dépassent pas le plafond légal de 100 000 FCFA, suit les dépenses réglées par cartes société (/notes-frais/cartes) et alerte sur les dépassements de barème.",
      },
      {
        title: "3. Workflow d'approbation managériale",
        content: "Le manager examine les justificatifs dans Validation (/notes-frais/validation) et approuve ou rejette avec motif.",
      },
      {
        title: "4. Remboursement, TVA déductible & liaison Paie/Comptabilité",
        content: "Dès validation, la TVA déductible éligible alimente automatiquement la déclaration de TVA (/fiscalite/tva), les remboursements sont suivis dans Remboursements (/notes-frais/remboursements) et peuvent être importés dans le cycle de paie mensuel (/rh/paie).",
      },
    ],
    expectedOutcome:
      "La dépense est validée, le collaborateur est remboursé (virement ou bulletin de paie), la TVA déductible est récupérée et l'écriture comptable est générée.",
    troubleshooting: [
      {
        problem: "Ma note de frais est bloquée à la soumission",
        solution:
          "Vérifiez qu'un justificatif est bien joint et que les paiements en espèces ne dépassent pas le plafond légal de 100 000 FCFA.",
      },
    ],
    nextGuideIds: ["rh-cycle-paie", "fiscalite-03-tva", "compta-05-flux-evenements"],
  },

  // =========================================================================
  // 14. MODULE FISCALITÉ (10 CHAPITRES SPÉCIALISÉS)
  // =========================================================================
  {
    id: "fiscalite-01-dashboard",
    chapterNumber: "Chapitre 01",
    title: "Tableau de Bord Fiscal & Diagnostic Financier Consolidé",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite",
    legalRef: "CGI Bénin 2026 • SYSCOHADA Révisé",
    summary: "Visualiser la charge fiscale globale, le compte à rebours de l'échéance imminente, le crédit de TVA reportable et l'indicateur d'exposition aux risques de pénalités.",
    readTime: "3 min",
    tags: ["dashboard", "synthèse", "kpi", "crédit tva", "charge fiscale", "alertes"],
    steps: [
      {
        title: "1. Accéder au Tableau de Bord Consolidé",
        content: "Naviguez vers Fiscalité (/fiscalite). Vous visualisez 4 cartes consolidées : Charge Fiscale Annuelle, Prochaine Échéance Légale avec compte à rebours (jours restants), Crédit de TVA Reportable et Statut d'Exposition au Risque.",
      },
      {
        title: "2. Suivre le Compte à Rebours des Échéances",
        content: "La carte centrale affiche l'obligation la plus urgente (TVA, AIB, ITS/VPS/CNSS du 10 du mois, acomptes IS trimestriels, Patente & Liasse du 30 avril). Si l'échéance est imminente, l'indicateur passe en alerte orange ; si elle est dépassée, un badge rouge 'EN RETARD' invite à régulariser.",
      },
      {
        title: "3. Analyser la Répartition de la Charge Fiscale",
        content: "Le graphique illustre le poids comparatif de la TVA décaissée, des acomptes d'IS, de l'AIB opérée et des taxes locales pour ajuster vos prévisions de trésorerie.",
      },
      {
        title: "4. Exploiter les Raccourcis Rapides",
        content: "Utilisez les boutons d'action rapide pour basculer en un clic vers la déclaration de TVA, le calcul de l'IS ou l'export du FEC.",
      },
    ],
    tips: "Le tableau de bord est rafraîchi en temps réel à chaque nouvelle facture validée en Ventes ou note de frais approuvée.",
    prerequisites: [
      "Avoir configuré votre IFU (13 chiffres) et votre régime fiscal dans Paramètres → Entreprise.",
    ],
    expectedOutcome:
      "Vous disposez d'une vision consolidée de vos échéances fiscales à venir, de votre crédit de TVA reportable et de votre charge fiscale annuelle.",
    nextGuideIds: ["fiscalite-02-calendrier", "fiscalite-03-tva", "fiscalite-04-is"],
  },
  {
    id: "fiscalite-02-calendrier",
    chapterNumber: "Chapitre 02",
    title: "Calendrier & Échéancier Fiscal et Social Unifié",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/calendrier",
    legalRef: "CGI Bénin 2026 Art. 10, 50, 130, 259, 487-488 • Code de Sécurité Sociale",
    summary: "Piloter toutes les dates limites fiscales et sociales (TVA au 10, ITS, AIB, VPS, CNSS, acomptes IS, Patente), configurer les rappels, simuler les pénalités de retard et exporter l'échéancier PDF.",
    readTime: "4 min",
    tags: ["calendrier", "échéancier", "dates limites", "tva au 10", "its", "vps", "cnss", "rappels", "pdf"],
    steps: [
      {
        title: "1. Consulter la Vue Calendrier et Liste Consolidée",
        content: "Accédez à Fiscalité -> Calendrier Fiscal (/fiscalite/calendrier). L'interface affiche l'ensemble des obligations consolidées sous forme d'agenda interactif et de liste chronologique.",
      },
      {
        title: "2. Mémoriser les 5 Grands Rendez-vous Fiscaux Béninois (CGI 2026)",
        content: "• Le 10 du mois : Déclaration et télépaiement de la TVA mensuelle (Art. 259).\n• Le 10 du mois : Reversement de l'AIB opérée (Art. 130).\n• Le 10 du mois : Déclaration et reversement ITS, VPS et cotisations CNSS (Paie).\n• Les 10 mars, 10 juin, 10 septembre, 10 décembre : Les 4 acomptes trimestriels de l'IS (Art. 50-51).\n• Le 30 avril : Paiement de la Contribution des Patentes & Dépôt légal de la Liasse Fiscale SYSCOHADA (Art. 50 & 202).",
      },
      {
        title: "3. Calcul Automatique des Pénalités Légales en Cas de Retard",
        content: "En cas d'échéance dépassée, Nexera calcule automatiquement : 10% forfaitaire pour retard de paiement (Art. 487) + 0,25% par mois d'intérêt de retard moratoire (Art. 488).",
      },
      {
        title: "4. Aperçu et Téléchargement de l'Échéancier en PDF",
        content: "Cliquez sur 'Aperçu' pour ouvrir la visionneuse PDF in-app avec impression directe, ou sur 'Échéancier (PDF)' pour exporter le calendrier officiel certifié.",
      },
    ],
    expectedOutcome:
      "Toutes vos échéances mensuelles (TVA, AIB, ITS, VPS, CNSS au 10) et annuelles (IS, Patente, Liasse au 30 avril) sont planifiées et synchronisables par votre cabinet comptable.",
    nextGuideIds: ["fiscalite-03-tva", "fiscalite-05-aib", "fiscalite-06-patente"],
  },
  {
    id: "fiscalite-03-tva",
    chapterNumber: "Chapitre 03",
    title: "Déclarations Périodiques de TVA & Gestion du Crédit Reportable",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/tva",
    legalRef: "CGI Bénin 2026 Art. 241 à 259 • Taux standard 18%",
    summary: "Liquider la TVA mensuelle au plus tard le 10, agréger automatiquement les ventes et les notes de frais, reporter le crédit antérieur, valider, prévisualiser et exporter le formulaire officiel e-TVA.",
    readTime: "5 min",
    tags: ["tva", "tva collectée", "tva déductible", "crédit de tva", "formulaire dgi", "pdf e-tva"],
    steps: [
      {
        title: "1. Sélectionner ou Ouvrir la Période Mensuelle",
        content: "Rendez-vous dans Fiscalité -> Déclarations TVA (/fiscalite/tva). Sélectionnez la période souhaitée (ex: 2026-03) exigible au plus tard le 10 du mois suivant.",
      },
      {
        title: "2. Contrôler l'Agrégation Automatique Continue",
        content: "• TVA Collectée (18%) : Alimentée en continu depuis les factures validées en Gestion Commerciale.\n• TVA Déductible : Collectée depuis les achats fournisseurs et les notes de frais approuvées.",
      },
      {
        title: "3. Vérifier la Liquidation et le Crédit de TVA",
        content: "Nexera applique la formule : TVA Nette Due = TVA Collectée - TVA Déductible - Crédit Antérieur Reporté. Si le solde est négatif, il est automatiquement préservé comme Crédit de TVA reporté sur le mois suivant.",
      },
      {
        title: "4. Aperçu In-App, Déclaration PDF et Paiement",
        content: "Cliquez sur 'Aperçu' pour vérifier la déclaration dans la modale interactive, ou sur 'Déclaration (PDF)' pour télécharger le formulaire officiel e-TVA. Une fois réglée au Trésor, cliquez sur 'Marquer comme payée à la DGI'.",
      },
    ],
    prerequisites: [
      "Factures de ventes et avoirs du mois validés (/factures) et notes de frais éligibles approuvées (/notes-frais/validation).",
    ],
    expectedOutcome:
      "La TVA nette due (ou le crédit reportable) est liquidée avant le 10 du mois, le formulaire PDF e-TVA est téléchargé et l'écriture de liquidation TVA est prête pour la comptabilité.",
    troubleshooting: [
      {
        problem: "Une facture ou un avoir n'apparaît pas dans la TVA collectée du mois",
        solution:
          "Vérifiez que la facture est bien au statut ÉMISE/VALIDÉE (pas en brouillon) et que sa date d'émission appartient à la période sélectionnée.",
      },
    ],
    nextGuideIds: ["fiscalite-05-aib", "compta-04-validation", "fiscalite-02-calendrier"],
  },
  {
    id: "fiscalite-04-is",
    chapterNumber: "Chapitre 04",
    title: "Impôt sur les Sociétés (IS), Retraitements & Acomptes Provisionnels",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/is",
    legalRef: "CGI Bénin 2026 Art. 46 à 52 • Plancher Absolu 250 000 FCFA",
    summary: "Déterminer le résultat fiscal (réintégrations et déductions), calculer l'IS au taux légal (25% ou 30%) avec minimum de perception, planifier les 4 acomptes, prévisualiser le bordereau PDF et générer l'écriture retour 695/444.",
    readTime: "5 min",
    tags: ["is", "impôt sociétés", "minimum perception", "acomptes", "695", "444", "bordereau is"],
    steps: [
      {
        title: "1. Sélectionner l'Exercice Fiscal",
        content: "Accédez à Fiscalité -> Impôt sur les Sociétés (/fiscalite/is). Le Résultat Net Comptable avant impôt est extrait du compte de résultat (exercice clôturé).",
      },
      {
        title: "2. Saisir les Retraitements Fiscaux (Art. 47 CGI)",
        content: "Cliquez sur 'Ajouter un Retraitement' pour renseigner les réintégrations (charges non déductibles, amendes) et déductions (produits exonérés) avec leur base légale.",
      },
      {
        title: "3. Lancer le Calcul Officiel de l'IS",
        content: "Nexera applique la règle d'ordre public : IS Dû = MAX(Résultat Fiscal x Taux 25%/30%, Minimum de Perception assis sur les produits encaissables avec plancher absolu de 250 000 FCFA).",
      },
      {
        title: "4. Suivre les 4 Acomptes Trimestriels",
        content: "Le système planifie les 4 acomptes de 25% dus les 10 mars, 10 juin, 10 septembre et 10 décembre. Consignez chaque paiement directement dans le tableau.",
      },
      {
        title: "5. Aperçu In-App, Bordereau PDF & Transmission Comptable",
        content: "Visualisez le Bordereau d'IS via 'Aperçu', téléchargez le document PDF officiel, puis cliquez sur 'Valider & Transmettre en comptabilité' pour injecter automatiquement l'écriture d'impôt (Débit 695 / Crédit 444).",
      },
    ],
    prerequisites: [
      "Écritures comptables de l'exercice validées afin que le résultat comptable avant impôt soit exact.",
    ],
    expectedOutcome:
      "Le résultat fiscal, l'IS définitif (avec minimum de perception) et les 4 acomptes sont calculés, le bordereau PDF est édité et l'écriture 695/444 est transmise en comptabilité.",
    nextGuideIds: ["fiscalite-07-liasse", "compta-04-validation"],
  },
  {
    id: "fiscalite-05-aib",
    chapterNumber: "Chapitre 05",
    title: "AIB & Retenues à la Source (Taux 1%, 3%, 5%, Attestations & Registre DGI)",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/aib",
    legalRef: "CGI Bénin 2026 Art. 130 à 133 • Grille 1%, 3%, 5%",
    summary: "Gérer l'Acompte sur Impôt assis sur les Bénéfices, distinguer AIB subie (imputable sur IS) et AIB opérée (à reverser), utiliser le simulateur, éditer les attestations individuelles et imprimer le registre récapitulatif officiel A4 paysage.",
    readTime: "4 min",
    tags: ["aib", "retenue à la source", "attestation", "1%", "3%", "5%", "registre dgi", "paysage a4"],
    steps: [
      {
        title: "1. Maîtriser la Grille Légale des Taux (CGI Art. 132)",
        content: "• 1% : Importations, achats commerciaux et fournitures de travaux réalisés par des entreprises immatriculées à l'IFU.\n• 3% : Prestations de services réalisées par des prestataires immatriculées à l'IFU.\n• 5% : Achats, fournitures et prestations réalisés par des personnes physiques ou morales non immatriculées à l'IFU.",
      },
      {
        title: "2. Distinguer le Sens de la Retenue",
        content: "• AIB Subie (Sens Ventes/Clients) : Acompte payé d'avance, déductible et imputable sur votre solde d'IS annuel.\n• AIB Opérée (Sens Achats/Fournisseurs) : Retenue prélevée sur vos prestataires, exigible et à reverser à la DGI au plus tard le 10 du mois suivant.",
      },
      {
        title: "3. Simuler une Retenue Instantanément",
        content: "Utilisez le simulateur interactif pour calculer instantanément la retenue AIB et le net à payer selon la nature de l'opération et le statut IFU du tiers.",
      },
      {
        title: "4. Émettre l'Attestation Individuelle de Retenue (PDF)",
        content: "Sur chaque ligne de retenue opérée, cliquez sur 'Attestation' ou 'Aperçu' pour générer l'attestation normalisée officielle à délivrer obligatoirement au prestataire.",
      },
      {
        title: "5. Imprimer le Registre Récapitulatif Consolidé A4 Paysage DGI",
        content: "Cliquez sur 'Aperçu Récap' ou 'Télécharger PDF' pour générer le registre annuel officiel au format A4 paysage avec total AIB subie, total AIB opérée, cadre de certification comptable et signatures.",
      },
    ],
    expectedOutcome:
      "Les retenues AIB sur vos factures sont enregistrées automatiquement, vos prestataires reçoivent leurs attestations PDF et le registre récapitulatif est prêt avant le 10 du mois.",
    nextGuideIds: ["invoicing-factures", "fiscalite-04-is"],
  },
  {
    id: "fiscalite-06-patente",
    chapterNumber: "Chapitre 06",
    title: "Patente Commerciale (Art. 202), TPS & Déclarations de Taxes Locales",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/autres-taxes",
    legalRef: "CGI Bénin 2026 Art. 178 à 220 • Échéance 30 Avril",
    summary: "Calculer la Contribution des Patentes en Zone 1 ou Zone 2 avec barème progressif par tranche de CA, administrer la Taxe Professionnelle Synthétique (TPS) et piloter le cycle de vie des déclarations génériques.",
    readTime: "4 min",
    tags: ["patente", "autres taxes", "zone 1", "zone 2", "tps", "taxes locales", "déclarations génériques"],
    steps: [
      {
        title: "1. Calculer la Contribution des Patentes (CGI Art. 202)",
        content: "Renseignez votre chiffre d'affaires et la zone géographique :\n• 1ère zone (Cotonou, Porto-Novo, Parakou, etc.) : 70 000 FCFA si CA <= 1 milliard, puis +10 000 FCFA par milliard supplémentaire.\n• 2ème zone (autres communes) : 60 000 FCFA si CA <= 1 milliard, puis +10 000 FCFA par tranche de milliard supplémentaire.",
      },
      {
        title: "2. Gérer le Régime de la TPS (Art. 178)",
        content: "Pour les contribuables sous régime synthétique libératoire, la TPS remplace l'impôt sur les bénéfices, la patente et le versement patronal sur salaires. Nexera désactive automatiquement les déclarations redondantes.",
      },
      {
        title: "3. Piloter le Cycle de Vie & la Comptabilisation Automatique",
        content: "Créez et suivez n'importe quelle taxe locale (Patente, TPS, TFU, taxes sur véhicules, etc.) à travers les 4 statuts réglementaires : BROUILLON -> VALIDÉE -> DÉCLARÉE -> PAYÉE. La validation ou le paiement génère automatiquement l'écriture comptable correspondante dans le module Comptabilité.",
      },
    ],
    expectedOutcome:
      "Votre Patente ou taxe locale est calculée conformément au barème CGI 2026, suivie jusqu'au paiement et comptabilisée sans double saisie.",
    nextGuideIds: ["compta-04-validation", "fiscalite-07-liasse"],
  },
  {
    id: "fiscalite-07-liasse",
    chapterNumber: "Chapitre 07",
    title: "Liasse Fiscale SYSCOHADA, Visa Cabinet & Dépôt Officiel DGI",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/liasse-fiscale",
    legalRef: "SYSCOHADA Révisé • CGI Bénin Art. 50 • Échéance 30 Avril",
    summary: "Compiler automatiquement la liasse financière (Système Normal ou SMT), faire certifier les comptes par le Cabinet d'expertise comptable, prévisualiser dans la visionneuse in-app et exporter le PDF officiel.",
    readTime: "5 min",
    tags: ["liasse fiscale", "syscohada", "bilan", "compte de résultat", "visa cabinet", "cabinet", "pdf liasse"],
    steps: [
      {
        title: "1. Sélectionner le Système Comptable SYSCOHADA",
        content: "Choisissez votre référentiel obligatoire selon votre taille : Système Normal (grandes entreprises et PME) ou Système Minimal de Trésorerie (SMT - TPE).",
      },
      {
        title: "2. Générer / Actualiser la Liasse Fiscale",
        content: "Cliquez sur 'Générer la Liasse'. Nexera compile automatiquement le Bilan Actif/Passif, le Compte de Résultat, le résultat d'exploitation et le résultat comptable avant IS.",
      },
      {
        title: "3. Soumettre au Visa de l'Expert-Comptable",
        content: "Avant tout dépôt officiel, la liasse peut être examinée et visée par votre Cabinet d'expertise comptable partenaire : dès que le cabinet appose son visa APPROUVÉ depuis son espace, le statut de la liasse est automatiquement mis à jour côté entreprise.",
      },
      {
        title: "4. Aperçu In-App et Téléchargement PDF pour Dépôt DGI",
        content: "Cliquez sur 'Aperçu' pour contrôler la liasse dans la visionneuse intégrée, ou sur 'Liasse Fiscale (PDF)' pour exporter le dossier certifié prêt au téléversement sur le portail e-Bilan de la DGI ou au dépôt physique.",
      },
    ],
    prerequisites: [
      "Toutes les écritures de l'exercice validées (/comptabilite/validation) et IS calculé (/fiscalite/is).",
    ],
    expectedOutcome:
      "La liasse fiscale SYSCOHADA est générée, visée par votre cabinet comptable (si mandaté) et exportée en PDF pour le dépôt DGI avant le 30 avril.",
    nextGuideIds: ["fiscalite-08-fec", "cabinet-acces-entreprise"],
  },
  {
    id: "fiscalite-08-fec",
    chapterNumber: "Chapitre 08",
    title: "Export FEC — Fichier des Écritures Comptables (Arrêté 1085-C)",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/fec",
    legalRef: "Arrêté Ministériel n° 1085-C/MEF/CAB/SGM/DGI/DLC/159SGG20 (Bénin)",
    summary: "Générer et auditer le FEC à 18 colonnes normalisées directement à partir de vos écritures comptables validées, vérifier l'équilibre Débit = Crédit et télécharger le fichier homologué DGI.",
    readTime: "4 min",
    prerequisites: [
      "Votre profil contribuable fiscal (IFU à 13 chiffres) est configuré.",
      "Les écritures de l'exercice cible sont validées définitivement dans Comptabilité → File de Validation (/comptabilite/validation).",
    ],
    tags: ["fec", "arrêté 1085-c", "audit", "18 colonnes", "contrôle fiscal", "écritures", "report"],
    steps: [
      {
        title: "1. Vérifier que vos écritures comptables sont validées",
        content: "Le FEC extrait exclusivement les écritures comptables au statut VALIDEE (les brouillons sont exclus conformément à la norme DGI). Passez d'abord par Comptabilité → File de Validation (/comptabilite/validation) si des écritures sont encore en attente.",
      },
      {
        title: "2. Choisir la Date de Clôture, le Séparateur et le Format",
        content: "Dans Export FEC (/fiscalite/fec), renseignez la date de clôture de l'exercice (ex. 2026-12-31) afin que Nexera sélectionne automatiquement l'exercice comptable correspondant, puis choisissez le séparateur (Point-virgule pour Excel ou Tabulation pour la DGI) et l'extension (.CSV ou .TXT).",
      },
      {
        title: "3. Lancer la Génération & l'Audit de Conformité",
        content: "Cliquez sur 'Générer & Auditer le FEC'. Nexera convertit toutes vos écritures validées sur les 18 colonnes officielles (avec libellé 'REPORT' imposé sur les écritures d'A-Nouveaux AN/RAN, comptes auxiliaires, lettrage et dates AAAAMMJJ) et contrôle l'égalité stricte Débit = Crédit.",
      },
      {
        title: "4. Télécharger le Fichier Homologué",
        content: "Dès l'affichage du badge vert 'CONFORME ARRÊTÉ 1085-C' (Écart = 0 FCFA), cliquez sur 'Télécharger le Fichier' pour obtenir le fichier nommé selon le standard légal : FEC_[IFU]_[AAAAMMJJ].csv ou .txt.",
      },
    ],
    expectedOutcome:
      "Un fichier FEC complet, équilibré et certifié conforme aux 18 colonnes de l'Arrêté 1085-C, prêt à être remis à l'Administration fiscale dès le début d'un contrôle.",
    troubleshooting: [
      {
        problem: "Erreur : « Aucune écriture comptable validée trouvée pour l'exercice »",
        solution:
          "Vérifiez la date de clôture choisie et assurez-vous d'avoir validé définitivement vos écritures dans Comptabilité → File de Validation (/comptabilite/validation).",
      },
      {
        problem: "Des anomalies apparaissent dans le rapport d'audit",
        solution:
          "Lisez le numéro de ligne et la nature de l'anomalie affichés dans l'encadré rouge, corrigez le compte ou l'écriture par extourne en comptabilité, puis relancez la génération.",
      },
    ],
    nextGuideIds: ["compta-04-validation", "compta-08-fec-audit", "fiscalite-09-controles"],
  },
  {
    id: "fiscalite-09-controles",
    chapterNumber: "Chapitre 09",
    title: "Gestion des Contrôles Fiscaux, Simulateur de Pénalités & Contentieux",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/controles",
    legalRef: "CGI Bénin 2026 Art. 485, 486, 487, 488 • Délais de réponse légaux",
    summary: "Enregistrer les avis de vérification fiscale, simuler le montant exact des pénalités du CGI 2026, enregistrer les redressements et consigner les recours contentieux.",
    readTime: "5 min",
    tags: ["contrôle fiscal", "pénalités", "redressement", "recours", "contentieux", "art 485", "art 488"],
    steps: [
      {
        title: "1. Simuler les Sanctions et Pénalités selon le CGI 2026",
        content: "Nexera applique la grille exacte des sanctions fiscales béninoises :\n• Défaut de déclaration dans les délais (Art. 485) : 20% des droits (porté à 40% après mise en demeure 30 jours).\n• Insuffisance ou omission (Art. 486) : 20% standard, 40% pour mauvaise foi ou résultat réel, 80% pour manœuvres frauduleuses.\n• Retard de paiement d'impôt ou d'acompte (Art. 487) : 10% forfaitaire.\n• Intérêt moratoire légal (Art. 488) : 0,25% par mois ou fraction de mois de retard.",
      },
      {
        title: "2. Enregistrer un Contrôle Fiscal",
        content: "Dès réception d'un avis de vérification (sur pièces, sur place, ponctuel), enregistrez la procédure avec les dates de début/fin et le service instructeur en charge.",
      },
      {
        title: "3. Consigner les Redressements et Introduire un Recours",
        content: "Enregistrez les chefs de redressement notifiés avec leurs montants de droits et pénalités. Suivez l'introduction des réclamations préalables, recours hiérarchiques ou juridictionnels jusqu'à leur décision finale.",
      },
    ],
  },
  {
    id: "fiscalite-10-veille",
    chapterNumber: "Chapitre 10",
    title: "Veille Juridique, Barèmes Versionnés, Paramètres & Double Validation",
    category: "fiscalite",
    categoryLabel: "Fiscalité & Déclarations",
    route: "/fiscalite/veille",
    legalRef: "CGI Bénin 2026 • Double Validation Obligatoire des Barèmes",
    summary: "Gérer les sources réglementaires (lois de finances, circulaires, arrêtés), versionner les barèmes d'impôt et tranches progressives, administrer les paramètres pays et appliquer la règle de validation croisée à 4 yeux.",
    readTime: "5 min",
    tags: ["veille", "référentiel", "barèmes", "circulaires", "lois", "ef-008", "double validation", "audit"],
    steps: [
      {
        title: "1. Qualifier les Sources Réglementaires",
        content: "Dans 'Veille Réglementaire', enregistrez toute nouvelle circulaire ou loi et pilotez son cycle de vie : A_QUALIFIER -> QUALIFIÉE -> PARAMÉTRAGE_EN_COURS -> APPLIQUÉE.",
      },
      {
        title: "2. Versionner les Barèmes et Tranches d'Imposition",
        content: "Consultez ou dupliquez les grilles de TVA, IS, AIB et Patente en vigueur. Toute modification crée une nouvelle version datée sans écraser l'historique.",
      },
      {
        title: "3. Appliquer la Double Validation (Règle des Quatre Yeux)",
        content: "Un barème créé par un utilisateur reste au statut 'BROUILLON' : le système interdit formellement que le créateur valide son propre barème. Seul un second utilisateur habilité distinct peut valider et activer le barème en production, avec journalisation dans tax_journal_modification_bareme.",
      },
    ],
  },

  // =========================================================================
  // 15. ESPACE CABINET D'EXPERTISE COMPTABLE (GUIDES COMPLETS)
  // =========================================================================
  ...CABINET_HELP_ARTICLES,
  {
    id: "cabinet-acces-entreprise",
    title: "Autoriser un Cabinet Comptable, Tenue Complète & Échanges Sécurisés (Côté Entreprise)",
    category: "cabinet",
    categoryLabel: "Cabinet d'Expertise Comptable",
    route: "/parametres/cabinet",
    legalRef: "Ordre des Experts-Comptables du Bénin (OECCA) • AUDCIF OHADA",
    summary: "Autoriser votre cabinet d'expertise comptable via son code d'invitation, choisir précisément ses permissions (consultation ou tenue complète si vous n'avez pas de comptable interne), échanger des pièces/messages et révoquer l'accès à tout moment.",
    readTime: "4 min",
    prerequisites: [
      "Disposer du rôle Administrateur de l'entreprise.",
      "Disposer du Code d'invitation fourni par votre cabinet d'expertise comptable.",
    ],
    tags: ["cabinet", "expert-comptable", "partage", "code invitation", "permissions", "tenue complète", "demandes de pièces", "messagerie", "mandat"],
    steps: [
      {
        title: "1. Saisir le code d'invitation du Cabinet (/parametres/cabinet)",
        content: "Dans Paramètres → Cabinet (/parametres/cabinet), saisissez le code d'invitation communiqué par votre cabinet. Aucune permission n'est pré-cochée par défaut ; si ce cabinet est déjà autorisé, Nexera reconnaît automatiquement le cabinet et coche uniquement ses permissions déjà actives.",
      },
      {
        title: "2. Choisir les permissions (Consultation ou Tenue complète)",
        content: "• Mission de révision / consultation : cochez uniquement les périmètres utiles (Factures, Clients, Encaissements, Comptabilité, Fiscalité, Paie).\n• Entreprise sans comptable interne (Tenue complète) : accordez les permissions de tenue comptable et fiscale pour permettre au cabinet d'intervenir sur votre dossier en mode délégué sécurisé (chaque action du cabinet reste doublement tracée dans l'audit).",
      },
      {
        title: "3. Répondre aux demandes de pièces & échanger en direct",
        content: "Sous la liste des cabinets autorisés, utilisez le panneau « Échanges avec votre Cabinet » pour consulter et répondre aux demandes de pièces, déposer des justificatifs dans le coffre-fort partagé et discuter directement avec le cabinet via la messagerie intégrée.",
      },
      {
        title: "4. Ajuster les permissions ou révoquer l'accès à tout moment",
        content: "Vous restez propriétaire de vos données : modifiez les droits d'un cabinet ou révoquez immédiatement son accès en un clic depuis la liste des cabinets autorisés.",
      },
    ],
    expectedOutcome:
      "Votre cabinet intervient exactement dans le périmètre autorisé (révision ou tenue complète), vos échanges de pièces et messages sont centralisés, et toutes les actions sont tracées.",
    troubleshooting: [
      {
        problem: "Mon cabinet me dit qu'il ne peut pas voir ma paie ou ma comptabilité",
        solution:
          "Vérifiez dans Paramètres → Cabinet (/parametres/cabinet) que les cases correspondantes (Comptabilité, Fiscalité, Paie) sont bien cochées et enregistrées pour ce cabinet.",
      },
    ],
    nextGuideIds: ["compta-07-etats-financiers", "fiscalite-07-liasse", "cabinet-01-cockpit-dossiers"],
  },

  // =========================================================================
  // 16. RAPPORTS & BUSINESS INTELLIGENCE
  // =========================================================================
  {
    id: "compta-09-analytique-budgets",
    title: "Comptabilité Analytique & Suivi Budgétaire (Prévu vs Réalisé)",
    category: "comptabilite",
    categoryLabel: "Comptabilité SYSCOHADA",
    route: "/comptabilite/analytique",
    legalRef: "SYSCOHADA — Suivi analytique par Projet, Agence, Chantier ou Département",
    summary: "Créer vos sections analytiques, définir vos budgets annuels (Produits & Charges) et piloter les écarts entre budget voté et réalisé comptable en temps réel.",
    readTime: "3 min",
    tags: ["analytique", "budget", "projet", "agence", "chantier", "marge", "écarts"],
    steps: [
      {
        title: "1. Créer vos sections analytiques",
        content: "Cliquez sur « Nouvelle Section » (ex. PRJ-01, AG-COTONOU, CHANT-04) pour structurer vos centres de coût et de profit.",
      },
      {
        title: "2. Définir le budget annuel Produits & Charges",
        content: "Sur chaque section, cliquez sur « Budget », choisissez l'axe (Projet, Agence, Chantier, Département) et saisissez vos prévisions annuelles de Produits (Cl. 7) et Charges (Cl. 6).",
      },
      {
        title: "3. Imputer vos écritures & exporter les écarts",
        content: "Lors de la saisie comptable, affectez une section analytique sur les lignes de charges/produits. Dès validation, le réalisé et le taux de consommation budgétaire se mettent à jour automatiquement, avec export CSV en 1 clic.",
      },
    ],
    expectedOutcome:
      "Vous suivez la rentabilité nette et les dépassements budgétaires par projet, agence ou chantier sans tableur externe.",
    nextGuideIds: ["compta-03-saisie-ecritures", "tresorerie-previsionnel"],
  },
  {
    id: "invoicing-recurrentes-portail",
    title: "Abonnements, Factures Récurrentes & Portail Client Externe",
    category: "facturation",
    categoryLabel: "Facturation & Ventes",
    route: "/factures/recurrentes",
    summary: "Automatiser vos factures périodiques (mensuelles, trimestrielles, annuelles) et partager un lien sécurisé Portail Client pour consulter/imprimer une facture sans compte ERP.",
    readTime: "3 min",
    tags: ["abonnement", "récurrente", "portail client", "lien facture", "automatique"],
    steps: [
      {
        title: "1. Planifier ou déclencher vos factures récurrentes",
        content: "Dans Factures → Abonnements & Récurrentes (/factures/recurrentes), le planificateur génère automatiquement vos brouillons 7 jours avant échéance. Vous pouvez aussi cliquer sur « Générer » ou mettre un abonnement en pause.",
      },
      {
        title: "2. Partager le Portail Client externe",
        content: "Sur n'importe quelle facture (/factures/[id]), cliquez sur « Lien Portail Client » pour copier un lien sécurisé (valide 30 jours) permettant à votre client de consulter sa facture, son code e-MECeF et son solde restant sans créer de compte.",
      },
    ],
    expectedOutcome:
      "Vos contrats récurrents sont facturés sans oubli et vos clients accèdent à leurs factures en un clic.",
    nextGuideIds: ["invoicing-factures", "invoicing-encaissements"],
  },
  {
    id: "tresorerie-previsionnel",
    title: "Trésorerie Classe 5 & Prévisionnel d'Encaissements / Décaissements (30 / 60 / 90 j)",
    category: "rapports",
    categoryLabel: "Rapports & Analyses",
    route: "/tresorerie",
    legalRef: "SYSCOHADA Classe 5 (52x Banques / 57x Caisses) • Pilotage Cash-Flow",
    summary: "Suivre votre solde comptable de trésorerie (Banques & Caisses), mesurer le flux net des 30 derniers jours et anticiper les entrées clients vs sorties fournisseurs à 30, 60 et 90 jours.",
    readTime: "3 min",
    tags: ["trésorerie", "prévisionnel", "cash-flow", "banque", "caisse", "classe 5", "échéances", "90 jours"],
    steps: [
      {
        title: "1. Consulter le solde réel Classe 5 (Banques 52x & Caisses 57x)",
        content: "En haut de l'écran Trésorerie (/tresorerie), vérifiez votre solde comptable validé réparti entre comptes bancaires et caisses, ainsi que le flux net encaissé/décaissé sur les 30 derniers jours.",
      },
      {
        title: "2. Analyser la projection par horizon (Échu, 0-30j, 31-60j, 61-90j)",
        content: "Le tableau prévisionnel croise automatiquement vos factures clients impayées (Entrées attendues) et vos factures fournisseurs 401 à régler (Sorties prévues) pour calculer le solde cumulé projeté à 90 jours.",
      },
      {
        title: "3. Prioriser les relances & exporter le plan de trésorerie",
        content: "Utilisez les listes d'échéances à venir pour relancer les créances en retard (horizon Échu) ou planifier vos règlements fournisseurs, puis exportez le tableau en CSV pour vos réunions financières.",
      },
    ],
    expectedOutcome:
      "Vous disposez d'une vision consolidée et à jour de votre trésorerie réelle et prévisionnelle à 90 jours sans ressaisie manuelle.",
    nextGuideIds: ["invoicing-encaissements", "achats-fournisseurs", "reports-analyses"],
  },
  {
    id: "reports-analyses",
    title: "Tableaux de Bord Financiers, Trésorerie & Analyse des Ventes",
    category: "rapports",
    categoryLabel: "Rapports & Analyses",
    route: "/rapports",
    summary: "Analyser la santé financière de l'entreprise, mesurer l'évolution du Chiffre d'Affaires, surveiller la marge brute et exporter les rapports financiers en Excel/PDF.",
    readTime: "3 min",
    tags: ["rapports", "statistiques", "chiffre d'affaires", "trésorerie", "marge", "export excel", "bi"],
    steps: [
      {
        title: "1. Filtrer par période et segment",
        content: "Dans Rapports (/rapports), sélectionnez la plage temporelle (mois, trimestre, année) et filtrez par famille d'articles ou client.",
      },
      {
        title: "2. Suivre les indicateurs de performance",
        content: "Consultez la progression du CA (N vs N-1), la marge brute commerciale et le classement des 10 premiers clients contributeurs.",
      },
      {
        title: "3. Exporter pour les banques et partenaires",
        content: "Générez la plaquette financière graphique au format PDF ou téléchargez les données brutes sous format tableur Excel.",
      },
    ],
  },

  // =========================================================================
  // 17. PARAMÈTRES, UTILISATEURS & SÉCURITÉ RBAC
  // =========================================================================
  {
    id: "settings-parametres",
    title: "Administration Société, e-MECeF, Modèles Email/PDF, Utilisateurs & Rôles RBAC",
    category: "demarrage",
    categoryLabel: "Paramètres & Sécurité",
    route: "/parametres",
    summary: "Administrer la fiche société, configurer la numérotation, les taxes, e-MECeF, les modèles d'emails et PDF, inviter vos collaborateurs et sécuriser les accès via la matrice RBAC.",
    readTime: "5 min",
    prerequisites: [
      "Disposer du rôle Administrateur de l'espace entreprise.",
    ],
    tags: ["paramètres", "entreprise", "emecef", "numérotation", "modèles email", "pdf", "utilisateurs", "rôles", "rbac", "permissions", "sécurité"],
    steps: [
      {
        title: "1. Configurer la fiche entreprise, les taxes et la numérotation",
        content: "Dans Paramètres (/parametres), renseignez votre IFU, RCCM et logo (/parametres/entreprise), ajustez vos taux de taxes (/parametres/taxes), devises (/parametres/devises), conditions de paiement (/parametres/conditions-paiement) et séquences de numérotation (/parametres/numerotation).",
      },
      {
        title: "2. Paramétrer e-MECeF, les modèles PDF et les emails automatiques",
        content: "Configurez votre clé API et NIM DGI dans Paramètres → e-MECeF (/parametres/emecef), personnalisez vos documents PDF (/parametres/modele-pdf) ainsi que les modèles d'emails de factures/relances (/parametres/modeles-email).",
      },
      {
        title: "3. Inviter vos collaborateurs (/utilisateurs)",
        content: "Dans Utilisateurs (/utilisateurs), cliquez sur '+ Inviter un Utilisateur', saisissez son email et assignez-lui son rôle métier.",
      },
      {
        title: "4. Ajuster les permissions fines (RBAC), la 2FA & le partage Cabinet",
        content: "Dans Rôles (/roles/matricede-permissions), contrôlez précisément qui peut consulter, créer, valider ou supprimer des données dans chaque module. Vos sessions restent actives de façon sécurisée (renouvellement automatique jusqu'à 7 jours avec jetons d'accès de 15 minutes). Pour déléguer tout ou partie de la comptabilité à un expert-comptable, utilisez Paramètres → Cabinet (/parametres/cabinet).",
      },
    ],
    expectedOutcome:
      "L'ensemble de votre environnement (mentions légales, e-MECeF, emails, PDF, droits d'accès et éventuel partage cabinet) est configuré une seule fois pour toute l'équipe.",
    nextGuideIds: ["compta-01-dashboard-exercices", "invoicing-factures", "rh-employes", "cabinet-acces-entreprise"],
  },

  // =========================================================================
  // 18. ADMINISTRATION PLATEFORME (SUPER ADMIN CONTROL PLANE)
  // =========================================================================
  ...PLATFORM_HELP_ARTICLES,
];

// =========================================================================
// MAPPING CONTEXTUEL EXHAUSTIF DES ROUTES ERP VERS LES GUIDES DÉDIÉS
// =========================================================================
export const CONTEXTUAL_ROUTE_MAP: ContextualHelpMapping[] = [
  // --- Comptabilité SYSCOHADA (14 routes) ---
  { routePrefix: "/comptabilite/plan-comptable", articleId: "compta-02-plan-comptable" },
  { routePrefix: "/comptabilite/ecritures", articleId: "compta-03-saisie-ecritures" },
  { routePrefix: "/comptabilite/validation", articleId: "compta-04-validation" },
  { routePrefix: "/comptabilite/evenements", articleId: "compta-05-flux-evenements" },
  { routePrefix: "/comptabilite/grand-livre", articleId: "compta-06-livres-lettrage-rapprochement" },
  { routePrefix: "/comptabilite/balances", articleId: "compta-06-livres-lettrage-rapprochement" },
  { routePrefix: "/comptabilite/lettrage", articleId: "compta-06-livres-lettrage-rapprochement" },
  { routePrefix: "/comptabilite/rapprochement", articleId: "compta-06-livres-lettrage-rapprochement" },
  { routePrefix: "/comptabilite/etats-financiers", articleId: "compta-07-etats-financiers" },
  { routePrefix: "/comptabilite/analytique", articleId: "compta-09-analytique-budgets" },
  { routePrefix: "/comptabilite/fec", articleId: "compta-08-fec-audit" },
  { routePrefix: "/comptabilite/audit", articleId: "compta-08-fec-audit" },
  { routePrefix: "/comptabilite/exercices", articleId: "compta-01-dashboard-exercices" },
  { routePrefix: "/comptabilite/migration", articleId: "compta-01-dashboard-exercices" },
  { routePrefix: "/comptabilite", articleId: "compta-01-dashboard-exercices" },

  // --- Fiscalité (10 sous-menus) ---
  { routePrefix: "/fiscalite/calendrier", articleId: "fiscalite-02-calendrier" },
  { routePrefix: "/fiscalite/tva", articleId: "fiscalite-03-tva" },
  { routePrefix: "/fiscalite/is", articleId: "fiscalite-04-is" },
  { routePrefix: "/fiscalite/aib", articleId: "fiscalite-05-aib" },
  { routePrefix: "/fiscalite/autres-taxes", articleId: "fiscalite-06-patente" },
  { routePrefix: "/fiscalite/liasse-fiscale", articleId: "fiscalite-07-liasse" },
  { routePrefix: "/fiscalite/fec", articleId: "fiscalite-08-fec" },
  { routePrefix: "/fiscalite/controles", articleId: "fiscalite-09-controles" },
  { routePrefix: "/fiscalite/veille", articleId: "fiscalite-10-veille" },
  { routePrefix: "/fiscalite", articleId: "fiscalite-01-dashboard" },

  // --- CRM & Ventes & Facturation ---
  { routePrefix: "/clients", articleId: "crm-clients" },
  { routePrefix: "/crm", articleId: "crm-clients" },
  { routePrefix: "/catalogue", articleId: "invoicing-catalogue" },
  { routePrefix: "/devis", articleId: "invoicing-devis" },
  { routePrefix: "/commandes", articleId: "invoicing-commandes" },
  { routePrefix: "/factures/recurrentes", articleId: "invoicing-recurrentes-portail" },
  { routePrefix: "/factures", articleId: "invoicing-factures" },
  { routePrefix: "/encaissements/balance-agee", articleId: "invoicing-relances" },
  { routePrefix: "/encaissements", articleId: "invoicing-encaissements" },
  { routePrefix: "/relances", articleId: "invoicing-relances" },
  { routePrefix: "/achats", articleId: "achats-fournisseurs" },
  { routePrefix: "/immobilisations", articleId: "immobilisations-amortissements" },

  // --- Stocks (tous sous-menus) ---
  { routePrefix: "/stock/articles", articleId: "stock-gestion" },
  { routePrefix: "/stock/entrepots", articleId: "stock-gestion" },
  { routePrefix: "/stock/mouvements", articleId: "stock-gestion" },
  { routePrefix: "/stock/transferts", articleId: "stock-gestion" },
  { routePrefix: "/stock/inventaires", articleId: "stock-gestion" },
  { routePrefix: "/stock/alertes", articleId: "stock-gestion" },
  { routePrefix: "/stock/valorisation", articleId: "stock-gestion" },
  { routePrefix: "/stock", articleId: "stock-gestion" },

  // --- RH & Paie (12 routes) ---
  { routePrefix: "/rh/employes", articleId: "rh-employes" },
  { routePrefix: "/rh/contrats", articleId: "rh-employes" },
  { routePrefix: "/rh/temps-absences", articleId: "rh-temps-absences" },
  { routePrefix: "/rh/paie", articleId: "rh-cycle-paie" },
  { routePrefix: "/rh/bulletins", articleId: "rh-cycle-paie" },
  { routePrefix: "/rh/declarations", articleId: "rh-declarations" },
  { routePrefix: "/rh/comptabilite", articleId: "rh-declarations" },
  { routePrefix: "/rh/solde-tout-compte", articleId: "rh-declarations" },
  { routePrefix: "/rh/espace-collaborateur", articleId: "rh-self-service-audit" },
  { routePrefix: "/rh/audit", articleId: "rh-self-service-audit" },
  { routePrefix: "/rh/parametres", articleId: "rh-self-service-audit" },
  { routePrefix: "/rh", articleId: "rh-cycle-paie" },
  { routePrefix: "/paie", articleId: "rh-cycle-paie" },

  // --- Notes de frais (tous sous-menus) ---
  { routePrefix: "/notes-frais/mes-depenses", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais/cartes", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais/rapports", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais/missions", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais/validation", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais/remboursements", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais/parametres", articleId: "frais-gestion" },
  { routePrefix: "/notes-frais", articleId: "frais-gestion" },
  { routePrefix: "/notes-de-frais", articleId: "frais-gestion" },

  // --- Cabinet d'expertise (toutes les routes) ---
  { routePrefix: "/parametres/cabinet", articleId: "cabinet-acces-entreprise" },
  { routePrefix: "/cabinet/suite", articleId: "cabinet-10-moteur-expert-v24" },
  { routePrefix: "/cabinet/dossiers", articleId: "cabinet-02-tenue-complete-dossier" },
  { routePrefix: "/cabinet/missions", articleId: "cabinet-03-missions-calendrier" },
  { routePrefix: "/cabinet/calendrier", articleId: "cabinet-03-missions-calendrier" },
  { routePrefix: "/cabinet/supervision", articleId: "cabinet-04-supervision-revue" },
  { routePrefix: "/cabinet/validations", articleId: "cabinet-05-validations-signatures" },
  { routePrefix: "/cabinet/communication", articleId: "cabinet-06-communication-coffrefort" },
  { routePrefix: "/cabinet/honoraires", articleId: "cabinet-07-temps-honoraires" },
  { routePrefix: "/cabinet/collaborateurs", articleId: "cabinet-08-equipe-habilitations-deontologie" },
  { routePrefix: "/cabinet/deontologie", articleId: "cabinet-08-equipe-habilitations-deontologie" },
  { routePrefix: "/cabinet/profile", articleId: "cabinet-01-cockpit-dossiers" },
  { routePrefix: "/cabinet/aide", articleId: "cabinet-01-cockpit-dossiers" },
  { routePrefix: "/cabinet", articleId: "cabinet-01-cockpit-dossiers" },

  // --- Rapports & BI ---
  { routePrefix: "/tresorerie", articleId: "tresorerie-previsionnel" },
  { routePrefix: "/rapports", articleId: "reports-analyses" },

  // --- Administration Plateforme (Super Admin) ---
  { routePrefix: "/platform/fonctionnalites", articleId: "platform-01-dashboard" },
  { routePrefix: "/platform/tenants", articleId: "platform-02-tenants" },
  { routePrefix: "/platform/users", articleId: "platform-03-users" },
  { routePrefix: "/platform/assistance", articleId: "platform-04-assistance-jit" },
  { routePrefix: "/platform/monitoring", articleId: "platform-05-monitoring-ops" },
  { routePrefix: "/platform/audit", articleId: "platform-06-audit" },
  { routePrefix: "/platform/aide", articleId: "platform-01-dashboard" },
  { routePrefix: "/platform/dashboard", articleId: "platform-01-dashboard" },
  { routePrefix: "/platform", articleId: "platform-01-dashboard" },

  // --- Paramètres, Utilisateurs, Rôles ---
  { routePrefix: "/parametres", articleId: "settings-parametres" },
  { routePrefix: "/utilisateurs", articleId: "settings-parametres" },
  { routePrefix: "/roles", articleId: "settings-parametres" },
  { routePrefix: "/", articleId: "guide-demarrage" },
];

/**
 * Retrouve l'article contextuel le plus pertinent pour une route donnée.
 */
export function findContextualArticle(pathname: string): HelpArticle | undefined {
  if (!pathname) return HELP_ARTICLES[0];

  // Chercher la correspondance la plus spécifique d'abord (la plus longue)
  const sortedMappings = [...CONTEXTUAL_ROUTE_MAP].sort(
    (a, b) => b.routePrefix.length - a.routePrefix.length
  );

  const matched = sortedMappings.find((m) => {
    if (m.routePrefix === "/") {
      return pathname === "/" || pathname === "";
    }
    return pathname.startsWith(m.routePrefix);
  });

  if (matched) {
    return HELP_ARTICLES.find((a) => a.id === matched.articleId);
  }

  // Par défaut, retourner le guide de démarrage
  return HELP_ARTICLES[0];
}
