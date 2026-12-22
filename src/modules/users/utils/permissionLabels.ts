const GROUP_LABELS: Record<string, string> = {
  dashboard: "Tableau de bord",
  clients: "Clients",
  catalogue: "Catalogue",
  quotations: "Devis",
  orders: "Commandes",
  invoices: "Facturation",
  payments: "Encaissements",
  reminders: "Relances",
  stock: "Stocks",
  compta: "Comptabilité",
  fiscalite: "Fiscalité",
  rh: "RH & Paie",
  ndf: "Notes de frais",
  reports: "Rapports",
  settings: "Paramètres",
  users: "Utilisateurs",
  roles: "Rôles & Permissions",
  cabinet: "Espace Cabinet",
  manage: "Administration complète",
};

const ACTION_LABELS: Record<string, string> = {
  read: "Consulter",
  write: "Créer / Modifier",
  create: "Créer",
  update: "Modifier",
  delete: "Supprimer",
  manage: "Gérer intégralement",
  validate: "Valider",
  export: "Exporter",
  execute: "Exécuter",
  calculate: "Calculer",
  request: "Demander",
  approve: "Approuver",
  generate: "Générer",
};

export function getPermissionModuleLabel(code: string): string {
  const prefix = code.includes(":")
    ? code.split(":")[0]
    : code.includes(".")
      ? code.split(".")[0]
      : "autres";
  return GROUP_LABELS[prefix] || prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

export function formatPermissionLabel(code: string, description?: string | null): string {
  if (description && description.trim()) {
    return description.trim();
  }
  if (code.startsWith("manage:")) {
    const target = code.slice(7);
    const mod = GROUP_LABELS[target] || target;
    return `Gestion complète — ${mod}`;
  }
  const parts = code.split(".");
  if (parts.length >= 2) {
    const mod = GROUP_LABELS[parts[0]] || parts[0];
    const last = parts[parts.length - 1];
    const action = ACTION_LABELS[last] || last;
    const middle = parts.length > 2 ? ` (${parts.slice(1, -1).join(" ")})` : "";
    return `${action} — ${mod}${middle}`;
  }
  return code;
}

export function groupPermissionEntries(
  items: Array<{ code: string; description?: string | null }>,
): Array<{ groupLabel: string; items: Array<{ code: string; label: string }> }> {
  const map = new Map<string, Array<{ code: string; label: string }>>();
  const seen = new Set<string>();
  for (const item of items) {
    if (!item.code || seen.has(item.code)) continue;
    seen.add(item.code);
    const groupLabel = getPermissionModuleLabel(item.code);
    const list = map.get(groupLabel) || [];
    list.push({
      code: item.code,
      label: formatPermissionLabel(item.code, item.description),
    });
    map.set(groupLabel, list);
  }
  return Array.from(map.entries())
    .map(([groupLabel, list]) => ({
      groupLabel,
      items: list.sort((a, b) => a.label.localeCompare(b.label, "fr")),
    }))
    .sort((a, b) => a.groupLabel.localeCompare(b.groupLabel, "fr"));
}
