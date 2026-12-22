/**
 * Enrichit automatiquement tous les messages d'erreur du module Comptabilité
 * avec une consigne concrète (« Que faire : ... ») expliquant comment corriger
 * et dépasser le blocage.
 */

interface ErrorGuidanceRule {
  test: RegExp;
  action: string;
}

const COMPTA_ERROR_GUIDANCE_RULES: ErrorGuidanceRule[] = [
  {
    test: /libellé.*obligatoire|champ requis/i,
    action:
      "Renseignez le libellé général de l'écriture (ou sélectionnez un compte sur une ligne pour le pré-remplir automatiquement).",
  },
  {
    test: /sélectionner un compte pour chaque ligne|compte manquant/i,
    action:
      "Choisissez un compte imputable dans la liste déroulante pour chaque ligne comportant un montant Débit ou Crédit.",
  },
  {
    test: /regroupement|non imputable/i,
    action:
      "Sélectionnez un sous-compte imputable (3 chiffres ou plus sans sous-comptes enfants) ou créez-en un dans « Plan SYSCOHADA ».",
  },
  {
    test: /séparation des tâches|ef-028|distinct de son saisisseur/i,
    action:
      "Connectez-vous avec un autre utilisateur disposant du droit de validation (superviseur ou comptable différent du saisisseur) pour valider cette écriture.",
  },
  {
    test: /motif de rejet|ef-029/i,
    action:
      "Renseignez un motif précis dans le champ « Motif de rejet » afin d'indiquer au saisisseur la correction attendue.",
  },
  {
    test: /intangibilit|déjà validée|ne peut plus être modifiée|ne peut pas être supprimée/i,
    action:
      "Utilisez l'action « Contre-passer (Extourne) » pour annuler comptablement cette écriture validée, puis saisissez une nouvelle écriture corrigée.",
  },
  {
    test: /contre-passation|déjà fait l['’]objet|extourne/i,
    action:
      "Vérifiez l'écriture de contre-passation déjà générée dans le journal (filtre statut « Contre-passation / Extourne ») et validez-la si elle est encore en brouillon.",
  },
  {
    test: /déséquilibr|ef-011|ef-018|total débit.*total crédit|écart/i,
    action:
      "Ajustez les montants Débit et Crédit pour que Total Débit = Total Crédit (écart = 0), puis relancez l'enregistrement.",
  },
  {
    test: /au moins 2 lignes|ef-012|lignes incomplètes|lignes requises/i,
    action:
      "Renseignez au moins 2 lignes (chacune avec un compte imputable sélectionné et un montant strictement supérieur à 0, équilibré entre Débit et Crédit).",
  },
  {
    test: /période.*clôtur|ef-033|saisie interdite/i,
    action:
      "Sélectionnez une date dans une période ouverte, ou passez l'exercice en réouverture temporaire depuis « Clôtures & Exercices ».",
  },
  {
    test: /période.*introuvable|aucun exercice|exercice.*introuvable|exercice.*archiv/i,
    action:
      "Ouvrez ou créez un exercice comptable couvrant la date de votre opération dans le menu « Clôtures & Exercices ».",
  },
  {
    test: /ef-001|référentiel syscohada officiel.*modifié/i,
    action:
      "Créez un nouveau sous-compte personnalisé rattaché à cette racine dans « Plan SYSCOHADA » au lieu de renommer le compte officiel.",
  },
  {
    test: /ef-002|classe 4.*lettres|alphanumérique|auxiliaire.*classe 4/i,
    action:
      "Utilisez uniquement des chiffres pour les classes 1 à 3 et 5 à 9. Les lettres et comptes auxiliaires sont réservés aux comptes de tiers (classe 4).",
  },
  {
    test: /ef-004|mouvementé.*désactiv/i,
    action:
      "Conservez ce compte actif ou passez son statut à « ARCHIVE » depuis le formulaire de modification au lieu de le désactiver.",
  },
  {
    test: /trop long|max\.?\s*13|trop court|min\.?\s*2/i,
    action:
      "Vérifiez que le numéro de compte comporte entre 2 et 13 caractères (sans intitulé dans la colonne numéro) et contrôlez les colonnes de votre fichier Excel/CSV.",
  },
  {
    test: /existe déjà|doublon/i,
    action:
      "Recherchez cet élément existant dans la liste pour le modifier/réutiliser, ou choisissez un autre code/numéro unique.",
  },
  {
    test: /lettrage|déjà lettr|lettrées/i,
    action:
      "Sélectionnez uniquement des lignes non lettrées d'un même compte tiers dont la somme des Débits égale exactement la somme des Crédits.",
  },
  {
    test: /rapprochement|relevé bancaire/i,
    action:
      "Vérifiez le fichier de relevé (format CSV/OFX, dates et montants) et pointez les écritures du journal de banque correspondant.",
  },
  {
    test: /journal.*introuvable|aucun journal cible/i,
    action:
      "Sélectionnez un journal cible ou créez le journal manquant via le bouton « Paramétrer Journaux » dans « Saisie d'Écritures ».",
  },
  {
    test: /695|444|compte.*introuvable|compte.*inactif/i,
    action:
      "Activez ou créez les comptes comptables manquants dans « Plan SYSCOHADA » (ou chargez le plan par défaut SYSCOHADA), puis réessayez.",
  },
  {
    test: /clôture|à-nouveaux|brouillon|en attente/i,
    action:
      "Traitez d'abord toutes les écritures en brouillon ou en attente dans « File de Validation » avant de clôturer ou de générer les à-nouveaux.",
  },
  {
    test: /fec|états financiers|aucune écriture validée/i,
    action:
      "Assurez-vous que l'exercice sélectionné comporte des écritures validées dans « File de Validation », puis relancez la génération.",
  },
  {
    test: /migration|job.*appliqu|anomalie/i,
    action:
      "Corrigez les lignes signalées en anomalie dans votre fichier source, lancez une nouvelle simulation puis appliquez le job validé.",
  },
  {
    test: /modèle de saisie|aucun modèle/i,
    action:
      "Créez un modèle avec un nom, un journal cible et au moins 2 lignes imputables équilibrées (ou à montant variable).",
  },
  {
    test: /fichier vide|aucune donnée|format.*excel|csv/i,
    action:
      "Vérifiez que votre fichier (.xlsx, .xls ou .csv) contient des lignes non vides avec les colonnes Numéro et Intitulé, ou téléchargez le modèle type proposé.",
  },
  {
    test: /permission|autorisé|interdit|403|forbidden/i,
    action:
      "Demandez à votre administrateur d'attribuer les droits comptables requis (lecture, saisie ou validation) à votre rôle dans « Rôles ».",
  },
  {
    test: /session|authentif|401|expir/i,
    action:
      "Reconnectez-vous à votre espace puis relancez votre opération.",
  },
  {
    test: /serveur|réseau|indisponible|timeout|fetch/i,
    action:
      "Vérifiez votre connexion réseau et que le serveur API est démarré, puis cliquez sur « Réessayer » ou actualisez la page.",
  },
];

export function formatComptaErrorMessage(
  err: unknown,
  fallback = "Une erreur est survenue lors de l'opération comptable.",
): string {
  const raw =
    typeof err === "string"
      ? err.trim()
      : err instanceof Error
        ? err.message.trim()
        : String((err as any)?.message ?? "").trim();

  const baseMessage = raw || fallback;

  // Ne pas dupliquer si une consigne est déjà présente
  if (/que faire\s*:|action recommandée\s*:|comment corriger\s*:/i.test(baseMessage)) {
    return baseMessage;
  }

  for (const rule of COMPTA_ERROR_GUIDANCE_RULES) {
    if (rule.test.test(baseMessage)) {
      return `${baseMessage}\n\nQue faire : ${rule.action}`;
    }
  }

  return `${baseMessage}\n\nQue faire : Vérifiez les champs saisis, l'état de l'exercice et de votre plan comptable, puis réessayez.`;
}
