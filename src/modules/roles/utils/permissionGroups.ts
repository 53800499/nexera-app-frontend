import type { Permission, RolePermissionLink } from "../types/role.types";

const GROUP_LABELS_FR: Record<string, string> = {
  achats: "Achats & Fournisseurs",
  immobilisations: "Immobilisations",
  tresorerie: "Trésorerie & Caisses",
  analytique: "Analytique & Budgets",
  compta: "Comptabilité SYSCOHADA",
  fiscalite: "Fiscalité",
  invoices: "Facturation",
  quotations: "Devis",
  orders: "Commandes",
  payments: "Encaissements",
  reminders: "Relances",
  clients: "Clients",
  catalogue: "Catalogue",
  stock: "Stocks",
  rh: "RH & Paie",
  ndf: "Notes de Frais",
  cabinet: "Cabinet Comptable",
  dashboard: "Tableau de bord",
  reports: "Rapports",
  users: "Utilisateurs",
  roles: "Rôles",
  permissions: "Permissions",
  settings: "Paramètres",
  manage: "Gestion complète (manage)",
  autres: "Autres",
};

export function getPermissionGroup(code: string): string {
  if (code.includes(":")) return code.split(":")[0];
  if (code.includes(".")) return code.split(".")[0];
  return "autres";
}

export function getPermissionGroupLabel(group: string): string {
  return GROUP_LABELS_FR[group.toLowerCase()] || group;
}

export function groupPermissions(
  permissions: Permission[],
): Record<string, Permission[]> {
  const groups: Record<string, Permission[]> = {};

  for (const permission of permissions) {
    const group = getPermissionGroup(permission.code);
    if (!groups[group]) groups[group] = [];
    groups[group].push(permission);
  }

  for (const group of Object.keys(groups)) {
    groups[group].sort((a, b) => a.code.localeCompare(b.code));
  }

  return groups;
}

export function getRolePermissionIds(role: {
  permissions: RolePermissionLink[];
}): Set<string> {
  return new Set(role.permissions.map((link) => link.permissionId));
}
