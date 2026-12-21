export const CABINET_SCOPE_PERMISSIONS = {
  INVOICES_READ: "cabinet.scope.invoices.read",
  PAYMENTS_READ: "cabinet.scope.payments.read",
  CLIENTS_READ: "cabinet.scope.clients.read",
  ACCOUNTING_READ: "cabinet.scope.accounting.read",
  TAX_READ: "cabinet.scope.tax.read",
  PAYROLL_READ: "cabinet.scope.payroll.read",
  FULL_MANAGEMENT: "cabinet.scope.full_management",
} as const;

export type CabinetScopePermissionCode =
  (typeof CABINET_SCOPE_PERMISSIONS)[keyof typeof CABINET_SCOPE_PERMISSIONS];

export const CABINET_SCOPE_PERMISSION_OPTIONS: {
  code: CabinetScopePermissionCode;
  label: string;
  description: string;
  available: boolean;
}[] = [
  {
    code: CABINET_SCOPE_PERMISSIONS.INVOICES_READ,
    label: "Consulter les factures",
    description: "Lecture des factures émises par l'entreprise.",
    available: true,
  },
  {
    code: CABINET_SCOPE_PERMISSIONS.PAYMENTS_READ,
    label: "Consulter les encaissements",
    description: "Suivi des paiements et encaissements reçus par l'entreprise.",
    available: true,
  },
  {
    code: CABINET_SCOPE_PERMISSIONS.CLIENTS_READ,
    label: "Consulter les clients",
    description: "Référentiel et fiches clients de l'entreprise.",
    available: true,
  },
  {
    code: CABINET_SCOPE_PERMISSIONS.ACCOUNTING_READ,
    label: "Réviser la comptabilité",
    description: "Accès à la balance, aux écritures et à la validation comptable du dossier.",
    available: true,
  },
  {
    code: CABINET_SCOPE_PERMISSIONS.TAX_READ,
    label: "Contrôler la fiscalité & viser la liasse",
    description: "Accès aux déclarations TVA, calcul d'IS et visa de la liasse fiscale.",
    available: true,
  },
  {
    code: CABINET_SCOPE_PERMISSIONS.PAYROLL_READ,
    label: "Contrôler la paie & charges sociales",
    description: "Consultation des cycles de paie, ITS, VPS et cotisations CNSS.",
    available: true,
  },
  {
    code: CABINET_SCOPE_PERMISSIONS.FULL_MANAGEMENT,
    label: "Tenue complète (Comptabilité, Fiscalité & Paie en écriture)",
    description:
      "Recommandé si vous n'avez pas de comptable interne : autorise le cabinet à saisir les écritures, gérer le plan comptable, établir TVA/IS/Liasse/FEC et piloter la paie sur votre dossier (sans accès à vos utilisateurs ni paramètres de sécurité).",
    available: true,
  },
];

export const DEFAULT_CABINET_SCOPE_PERMISSIONS: CabinetScopePermissionCode[] = [
  CABINET_SCOPE_PERMISSIONS.INVOICES_READ,
  CABINET_SCOPE_PERMISSIONS.ACCOUNTING_READ,
  CABINET_SCOPE_PERMISSIONS.TAX_READ,
];

export function cabinetScopePermissionLabel(code: string): string {
  const option = CABINET_SCOPE_PERMISSION_OPTIONS.find((item) => item.code === code);
  return option?.label ?? code;
}

export function hasCabinetScopePermission(
  permissions: string[] | undefined,
  code: CabinetScopePermissionCode,
): boolean {
  return permissions?.includes(code) ?? false;
}
