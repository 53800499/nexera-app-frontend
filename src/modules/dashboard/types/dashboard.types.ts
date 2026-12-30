export type DashboardPeriod = {
  from: string;
  to: string;
};

export type RevenueKpi = {
  revenueHt: number;
  variationPercent?: number | null;
  previousPeriodRevenueHt: number;
};

export type TopClient = {
  clientId: string;
  clientName: string;
  revenueHt: number;
  invoiceCount: number;
};

export type TopArticle = {
  itemId?: string | null;
  label: string;
  revenueHt: number;
  quantity: number;
};

export type AgedBalanceBucket = {
  label: string;
  amountTtc: number;
  invoiceCount: number;
};

export type UpcomingDueInvoice = {
  id: string;
  number: string;
  clientId: string;
  clientName: string;
  dueDate: string;
  amountDue: number;
  daysUntilDue: number;
};

export type DashboardAccountingSummary = {
  caComptable: number;
  caComptableExercice?: number;
  chargesComptables: number;
  chargesComptablesExercice?: number;
  resultatNetComptable: number;
  resultatNetExercice?: number;
  activeExerciceLabel?: string | null;
  tresorerieComptable: number;
  encaissementsComptables: number;
  decaissementsComptables: number;
  creancesClients411: number;
  dettesFournisseurs401: number;
  ecrituresEnAttenteCount: number;
  ecartCaFactureVsCompta: number;
};

export type DashboardEncaissementsSummary = {
  totalEncaisseCommercial: number;
  totalEncaisseComptable: number;
  nbPaiementsPeriode: number;
};

export type DashboardModulesSummary = {
  achats: {
    suppliersCount: number;
    periodInvoicesCount: number;
    periodTotalTtc: number;
    totalRemainingToPay: number;
  };
  immobilisations: {
    activeAssetsCount: number;
    grossValue: number;
    postedDepreciationTotal: number;
    netBookValue: number;
  };
  stocks: {
    itemsCount: number;
    warehousesCount: number;
    openAlertsCount: number;
    totalStockValue: number;
  };
  comptabilite: {
    activeExerciceLabel: string | null;
    validatedEntriesCount: number;
    pendingEntriesCount: number;
  };
  fiscalite: {
    fecExportsCount: number;
  };
};

export type CommercialDashboard = {
  period: DashboardPeriod;
  revenue: RevenueKpi;
  issuedInvoiceCount: number;
  totalOverdueAmountTtc: number;
  quotationConversionRate: number | null;
  topClients: TopClient[];
  topArticles: TopArticle[];
  agedBalance: AgedBalanceBucket[];
  upcomingDueInvoices: UpcomingDueInvoice[];
  accounting?: DashboardAccountingSummary;
  encaissements?: DashboardEncaissementsSummary;
  modules?: DashboardModulesSummary;
};

export type DashboardQueryParams = {
  from?: string;
  to?: string;
};
