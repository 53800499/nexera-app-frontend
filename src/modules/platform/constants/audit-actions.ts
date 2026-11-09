export interface AuditActionDefinition {
  code: string;
  label: string;
  category: 'ORGANISATIONS' | 'UTILISATEURS' | 'ASSISTANCE' | 'SÉCURITÉ' | 'INFRASTRUCTURE' | 'COMMUNICATION';
  description: string;
  badgeColor: 'primary' | 'success' | 'warning' | 'error' | 'light';
}

export const AUDIT_ACTIONS_DICTIONARY: Record<string, AuditActionDefinition> = {
  TENANT_CREATED: {
    code: 'TENANT_CREATED',
    label: 'Création d’organisation',
    category: 'ORGANISATIONS',
    description: 'Enregistrement d’une nouvelle entreprise ou cabinet sur la plateforme',
    badgeColor: 'success',
  },
  TENANT_UPDATED: {
    code: 'TENANT_UPDATED',
    label: 'Mise à jour quotas / modules',
    category: 'ORGANISATIONS',
    description: 'Modification des quotas de stockage, d’utilisateurs ou des modules actifs',
    badgeColor: 'primary',
  },
  TENANT_SUSPENDED: {
    code: 'TENANT_SUSPENDED',
    label: 'Suspension d’organisation',
    category: 'ORGANISATIONS',
    description: 'Blocage conservatoire de l’accès à l’ensemble de l’espace client',
    badgeColor: 'error',
  },
  TENANT_ACTIVATED: {
    code: 'TENANT_ACTIVATED',
    label: 'Réactivation d’organisation',
    category: 'ORGANISATIONS',
    description: 'Rétablissement opérationnel des accès de l’organisation',
    badgeColor: 'success',
  },
  USER_BLOCKED: {
    code: 'USER_BLOCKED',
    label: 'Suspension d’utilisateur',
    category: 'UTILISATEURS',
    description: 'Désactivation forcée du compte utilisateur par un administrateur',
    badgeColor: 'error',
  },
  USER_UNBLOCKED: {
    code: 'USER_UNBLOCKED',
    label: 'Déblocage d’utilisateur',
    category: 'UTILISATEURS',
    description: 'Réactivation et réautorisation de connexion du compte utilisateur',
    badgeColor: 'success',
  },
  USER_SUPERADMIN_PROMOTED: {
    code: 'USER_SUPERADMIN_PROMOTED',
    label: 'Élévation Super Administrateur',
    category: 'SÉCURITÉ',
    description: 'Attribution des privilèges absolus de Super Administrateur plateforme',
    badgeColor: 'warning',
  },
  USER_SUPERADMIN_REVOKED: {
    code: 'USER_SUPERADMIN_REVOKED',
    label: 'Rétrogradation Super Administrateur',
    category: 'SÉCURITÉ',
    description: 'Retrait des privilèges Super Administrateur de la plateforme',
    badgeColor: 'error',
  },
  USER_SESSIONS_REVOKED: {
    code: 'USER_SESSIONS_REVOKED',
    label: 'Révocation des sessions',
    category: 'SÉCURITÉ',
    description: 'Déconnexion forcée et invalidation immédiate de tous les jetons actifs',
    badgeColor: 'warning',
  },
  USER_PASSWORD_RESET: {
    code: 'USER_PASSWORD_RESET',
    label: 'Réinitialisation mot de passe',
    category: 'UTILISATEURS',
    description: 'Émission d’un mot de passe temporaire ou lien sécurisé de renouvellement',
    badgeColor: 'primary',
  },
  USER_2FA_RESET: {
    code: 'USER_2FA_RESET',
    label: 'Réinitialisation 2FA',
    category: 'SÉCURITÉ',
    description: 'Désactivation du second facteur d’authentification pour assistance technique',
    badgeColor: 'warning',
  },
  ASSISTANCE_SESSION_INITIATED: {
    code: 'ASSISTANCE_SESSION_INITIATED',
    label: 'Assistance JIT initiée',
    category: 'ASSISTANCE',
    description: 'Ouverture d’une session d’assistance contrôlée éphémère (Just-In-Time)',
    badgeColor: 'warning',
  },
  ASSISTANCE_SESSION_REVOKED: {
    code: 'ASSISTANCE_SESSION_REVOKED',
    label: 'Assistance JIT révoquée',
    category: 'ASSISTANCE',
    description: 'Clôture anticipée d’une session d’assistance client par l’administrateur',
    badgeColor: 'light',
  },
  ASSISTANCE_SESSION_EXPIRED: {
    code: 'ASSISTANCE_SESSION_EXPIRED',
    label: 'Assistance JIT expirée',
    category: 'ASSISTANCE',
    description: 'Fin automatique de la fenêtre d’accès temporaire au compte client',
    badgeColor: 'light',
  },
  DATABASE_BACKUP_TRIGGERED: {
    code: 'DATABASE_BACKUP_TRIGGERED',
    label: 'Snapshot manuel BDD',
    category: 'INFRASTRUCTURE',
    description: 'Déclenchement immédiat d’une sauvegarde cohérente PostgreSQL Neon',
    badgeColor: 'primary',
  },
  MAINTENANCE_MODE_TOGGLED: {
    code: 'MAINTENANCE_MODE_TOGGLED',
    label: 'Mode maintenance modifié',
    category: 'INFRASTRUCTURE',
    description: 'Activation ou désactivation du mode maintenance générale de la plateforme',
    badgeColor: 'warning',
  },
  MAINTENANCE_TOGGLED: {
    code: 'MAINTENANCE_TOGGLED',
    label: 'Mode maintenance modifié',
    category: 'INFRASTRUCTURE',
    description: 'Activation ou désactivation du mode maintenance générale de la plateforme',
    badgeColor: 'warning',
  },
  BROADCAST_CREATED: {
    code: 'BROADCAST_CREATED',
    label: 'Annonce globale diffusée',
    category: 'COMMUNICATION',
    description: 'Publication d’un message d’information prioritaire à tous les utilisateurs',
    badgeColor: 'primary',
  },
  BROADCAST_TOGGLED: {
    code: 'BROADCAST_TOGGLED',
    label: 'Statut annonce modifié',
    category: 'COMMUNICATION',
    description: 'Activation ou mise en pause d’un bandeau de diffusion global',
    badgeColor: 'light',
  },
  BROADCAST_DELETED: {
    code: 'BROADCAST_DELETED',
    label: 'Annonce supprimée',
    category: 'COMMUNICATION',
    description: 'Suppression définitive d’une annonce globale du système',
    badgeColor: 'error',
  },
  INCIDENT_DECLARED: {
    code: 'INCIDENT_DECLARED',
    label: 'Incident déclaré',
    category: 'INFRASTRUCTURE',
    description: 'Signalement d’une perturbation ou dégradation de service sur la plateforme',
    badgeColor: 'error',
  },
  INCIDENT_STATUS_UPDATED: {
    code: 'INCIDENT_STATUS_UPDATED',
    label: 'Statut incident mis à jour',
    category: 'INFRASTRUCTURE',
    description: 'Transition de cycle de vie d’un incident technique (Résolu, Monitoring...)',
    badgeColor: 'primary',
  },
};

export function getActionDefinition(actionCode?: string): AuditActionDefinition {
  if (!actionCode) {
    return {
      code: 'UNKNOWN',
      label: 'Action inconnue',
      category: 'SÉCURITÉ',
      description: 'Action non répertoriée dans le journal d’audit',
      badgeColor: 'light',
    };
  }

  if (AUDIT_ACTIONS_DICTIONARY[actionCode]) {
    return AUDIT_ACTIONS_DICTIONARY[actionCode];
  }

  const readable = actionCode
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return {
    code: actionCode,
    label: readable,
    category: 'SÉCURITÉ',
    description: `Action enregistrée : ${actionCode}`,
    badgeColor: 'light',
  };
}

