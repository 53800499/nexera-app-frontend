/**
 * Fabrique centralisée de clés React Query (Étape 3 — Optimisation Frontend).
 *
 * Règle de sécurité multi-tenant :
 * Chaque queryKey inclut obligatoirement le `tenantId` actif (et le `companyTenantId`
 * pour les vues Cabinet) ainsi que l'exercice et les filtres actifs, empêchant tout
 * partage de cache entre utilisateurs, entreprises ou dossiers clients.
 */

export const TENANT_QUERY_KEYS = {
  tresorerieForecast: (tenantId: string) =>
    ["tresorerie", tenantId, "forecast"] as const,
  tresorerieCaisses: (tenantId: string) =>
    ["tresorerie", tenantId, "caisses"] as const,
  tresorerieAll: (tenantId: string) =>
    ["tresorerie", tenantId] as const,

  analytiqueSections: (tenantId: string) =>
    ["analytique", tenantId, "sections"] as const,
  analytiqueBudgets: (tenantId: string, annee: number) =>
    ["analytique", tenantId, "budgets", annee] as const,
  analytiqueAll: (tenantId: string) =>
    ["analytique", tenantId] as const,

  recurringInvoices: (tenantId: string, limit = 50) =>
    ["invoices", tenantId, "recurring", limit] as const,
  recurringInvoicesAll: (tenantId: string) =>
    ["invoices", tenantId, "recurring"] as const,

  cabinetSuiteTab1: (cabinetTenantId: string) =>
    ["cabinet-suite", cabinetTenantId, "tab1"] as const,
  cabinetSuiteGroupes: (cabinetTenantId: string) =>
    ["cabinet-suite", cabinetTenantId, "groupes"] as const,
  cabinetSuiteConsolidation: (cabinetTenantId: string, groupeId: string) =>
    ["cabinet-suite", cabinetTenantId, "consolidation", groupeId] as const,
  cabinetSuitePermanent: (cabinetTenantId: string, companyTenantId: string) =>
    ["cabinet-suite", cabinetTenantId, "permanent", companyTenantId] as const,
  cabinetSuiteJuridique: (cabinetTenantId: string) =>
    ["cabinet-suite", cabinetTenantId, "juridique"] as const,

  cabinetExpertAudit: (cabinetTenantId: string, companyTenantId: string, annee: number) =>
    ["cabinet-expert", cabinetTenantId, companyTenantId, "audit", annee] as const,
  cabinetExpertFiscal: (cabinetTenantId: string, companyTenantId: string, annee: number) =>
    ["cabinet-expert", cabinetTenantId, companyTenantId, "fiscal", annee] as const,
  cabinetExpertWorkpapers: (cabinetTenantId: string, companyTenantId: string, annee: number) =>
    ["cabinet-expert", cabinetTenantId, companyTenantId, "workpapers", annee] as const,
  cabinetExpertAttestations: (cabinetTenantId: string, companyTenantId: string) =>
    ["cabinet-expert", cabinetTenantId, companyTenantId, "attestations"] as const,
  cabinetExpertAutomatisation: (cabinetTenantId: string, companyTenantId: string) =>
    ["cabinet-expert", cabinetTenantId, companyTenantId, "automatisation"] as const,
  cabinetExpertPlaquette: (cabinetTenantId: string, companyTenantId: string, annee: number) =>
    ["cabinet-expert", cabinetTenantId, companyTenantId, "plaquette", annee] as const,
};
