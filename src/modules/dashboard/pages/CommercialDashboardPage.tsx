"use client";

import { AlertTriangle, BarChart3, BookOpen, CalendarDays, CheckCircle2, CircleDollarSign, ClipboardList, FileText, Landmark, Package, ReceiptText, Scale, ShoppingBag, ShoppingCart, Users } from "lucide-react";
import React, { useState } from "react";
import Link from "next/link";
import { ErrorState, LoadingBlock } from "@/shared/components/feedback";
import { useCommercialDashboard } from "../hooks/useDashboard";
import { useExecutiveAuxiliaryMetrics } from "../hooks/useExecutiveAuxiliaryMetrics";
import { RequireDashboardAccess } from "../components/RequireDashboardAccess";
import { ExecutiveCockpitBanner } from "../components/ExecutiveCockpitBanner";
import { DashboardPeriodPresets, type PeriodRange } from "../components/DashboardPeriodPresets";
import { CockpitTabs, type CockpitTabKey } from "../components/CockpitTabs";
import { ExecutiveKpiCard } from "../components/ExecutiveKpiCard";
import { ExecutiveChartsSection } from "../components/ExecutiveChartsSection";
import { OperationalActionRadar } from "../components/OperationalActionRadar";
import { TopPerformersPanel } from "../components/TopPerformersPanel";
import { ModuleEcosystemGrid } from "../components/ModuleEcosystemGrid";
import {
  formatDashboardMoney,
  formatDashboardMoneyPrecise,
  formatDashboardPercent,
  getDefaultDashboardPeriod,
} from "../utils/dashboardFormatters";

export default function CommercialDashboardPage() {
  const defaults = getDefaultDashboardPeriod();
  const [period, setPeriod] = useState<PeriodRange>(defaults);
  const [activeTab, setActiveTab] = useState<CockpitTabKey>("overview");

  // Primary commercial dashboard query (UC-08)
  const dashboardQuery = useCommercialDashboard(period);
  const dashboard = dashboardQuery.data;

  // Supplementary cross-module executive metrics
  const { metrics, isLoading: isAuxLoading, refetchAll: refetchAux } =
    useExecutiveAuxiliaryMetrics();

  const handleRefreshAll = () => {
    dashboardQuery.refetch();
    refetchAux();
  };

  const isRefreshing = dashboardQuery.isFetching || isAuxLoading;

  const variation = dashboard?.revenue.variationPercent ?? null;
  const isVariationPositive = variation == null ? null : variation >= 0;

  return (
    <RequireDashboardAccess>
      <div className="space-y-6">
        {/* 1. Master Executive Cockpit Banner */}
        <ExecutiveCockpitBanner
          onRefresh={handleRefreshAll}
          isRefreshing={isRefreshing}
        />

        {/* 2. Intelligent Period Filter Toolbar */}
        <DashboardPeriodPresets
          currentFrom={period.from}
          currentTo={period.to}
          onApply={setPeriod}
        />

        {/* 3. Cockpit Perspective Switcher Tabs */}
        <CockpitTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          badgeCounts={{
            overdueInvoices:
              dashboard?.totalOverdueAmountTtc && dashboard.totalOverdueAmountTtc > 0
                ? 1
                : 0,
            pendingEcritures:
              dashboard?.accounting?.ecrituresEnAttenteCount ??
              metrics.comptabilite.ecrituresEnAttenteCount,
            stockAlerts: metrics.stock.openAlertsCount,
          }}
        />

        {/* Loading & Error States */}
        {dashboardQuery.isPending && !dashboardQuery.data && (
          <div className="py-12">
            <LoadingBlock label="Chargement en cours" />
          </div>
        )}

        {dashboardQuery.isError && (
          <ErrorState
            title="Échec de synchronisation du tableau de bord"
            message="Impossible de charger les indicateurs commerciaux et financiers. Veuillez vérifier votre connexion ou vos droits d'accès."
            onRetry={() => handleRefreshAll()}
          />
        )}

        {dashboard ? (
          <>
            {/* 4. Adaptive Executive KPI Grid */}
            {(activeTab === "overview" || activeTab === "commercial") && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* KPI 1 : Chiffre d'Affaires HT */}
                <ExecutiveKpiCard
                  label="Chiffre d'Affaires HT"
                  value={formatDashboardMoney(dashboard.revenue.revenueHt)}
                  subtitle={`N-1 : ${formatDashboardMoney(dashboard.revenue.previousPeriodRevenueHt)}`}
                  theme="primary"
                  href="/factures"
                  trend={{
                    value: formatDashboardPercent(variation),
                    isPositive: isVariationPositive,
                    comparisonText: "vs N-1",
                  }}
                  icon={
                    <CircleDollarSign className="h-6 w-6" aria-hidden="true" />
                  }
                />

                {/* KPI 2 : Impayés Clients en Retard */}
                <ExecutiveKpiCard
                  label="Créances & Impayés en Retard"
                  value={formatDashboardMoneyPrecise(dashboard.totalOverdueAmountTtc)}
                  subtitle="Factures échues non recouvrées"
                  theme={dashboard.totalOverdueAmountTtc > 0 ? "rose" : "emerald"}
                  href="/encaissements/balance-agee"
                  badge={
                    dashboard.totalOverdueAmountTtc > 0
                      ? { text: "Action Recommandée", variant: "danger" }
                      : { text: "Aucun Retard", variant: "success" }
                  }
                  icon={
                    <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  }
                />

                {/* KPI 3 : Factures Émises & e-MECeF */}
                <ExecutiveKpiCard
                  label="Factures Émises"
                  value={String(dashboard.issuedInvoiceCount)}
                  subtitle="Sur la période sélectionnée"
                  theme="indigo"
                  href="/factures"
                  badge={{ text: "Conforme e-MECeF", variant: "info" }}
                  icon={
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  }
                />

                {/* KPI 4 : Taux de Conversion Devis */}
                <ExecutiveKpiCard
                  label="Transformation Commerciale"
                  value={
                    dashboard.quotationConversionRate != null
                      ? `${(dashboard.quotationConversionRate * 100).toFixed(1)} %`
                      : "-"
                  }
                  subtitle="Taux de conversion devis → factures"
                  theme="cyan"
                  href="/devis"
                  progress={
                    dashboard.quotationConversionRate != null
                      ? {
                          percent: dashboard.quotationConversionRate * 100,
                          label: "Efficacité Ventes",
                        }
                      : undefined
                  }
                  icon={
                    <BarChart3 className="h-6 w-6" aria-hidden="true" />
                  }
                />
              </div>
            )}

            {/* Synchronisation Inverse : Comptabilité & Encaissements -> Dashboard */}
            {(activeTab === "overview" || activeTab === "finance") && dashboard.accounting && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ExecutiveKpiCard
                  label="Trésorerie Comptable (Cl. 5)"
                  value={formatDashboardMoney(dashboard.accounting.tresorerieComptable)}
                  subtitle={`Entrées Cl. 5 : ${formatDashboardMoney(dashboard.accounting.encaissementsComptables)} · Sorties : ${formatDashboardMoney(dashboard.accounting.decaissementsComptables)}`}
                  theme={dashboard.accounting.tresorerieComptable >= 0 ? "emerald" : "rose"}
                  href="/tresorerie"
                  badge={{ text: "Temps Réel Compta", variant: "success" }}
                  icon={<CircleDollarSign className="h-6 w-6" aria-hidden="true" />}
                />

                <ExecutiveKpiCard
                  label="Encaissements Période"
                  value={formatDashboardMoney(
                    dashboard.encaissements?.totalEncaisseCommercial ??
                      dashboard.accounting.encaissementsComptables,
                  )}
                  subtitle={`${dashboard.encaissements?.nbPaiementsPeriode ?? 0} règlement(s) · Cl. 5 Débit : ${formatDashboardMoney(dashboard.accounting.encaissementsComptables)}`}
                  theme="cyan"
                  href="/encaissements"
                  badge={{ text: "Sync Compta ↔ Règlements", variant: "info" }}
                  icon={<CheckCircle2 className="h-6 w-6" aria-hidden="true" />}
                />

                <ExecutiveKpiCard
                  label="CA Comptable (Classe 7)"
                  value={formatDashboardMoney(
                    dashboard.accounting.caComptable !== 0
                      ? dashboard.accounting.caComptable
                      : (dashboard.accounting.caComptableExercice ?? 0),
                  )}
                  subtitle={
                    dashboard.accounting.caComptable !== 0
                      ? Math.abs(dashboard.accounting.ecartCaFactureVsCompta) <= 1
                        ? `Aligné avec le CA facturé HT · Cumul ex. : ${formatDashboardMoney(dashboard.accounting.caComptableExercice ?? dashboard.accounting.caComptable)}`
                        : `Écart Facturation vs Compta : ${formatDashboardMoney(dashboard.accounting.ecartCaFactureVsCompta)}`
                      : (dashboard.accounting.caComptableExercice ?? 0) !== 0
                        ? `Cumul ${dashboard.accounting.activeExerciceLabel || "exercice actif"} (0 sur la période sélectionnée)`
                        : "Aucune écriture validée en Classe 7"
                  }
                  theme="indigo"
                  href="/comptabilite/balances"
                  badge={
                    dashboard.accounting.caComptable === 0 && (dashboard.accounting.caComptableExercice ?? 0) !== 0
                      ? { text: dashboard.accounting.activeExerciceLabel || "Exercice actif", variant: "info" }
                      : Math.abs(dashboard.accounting.ecartCaFactureVsCompta) <= 1
                        ? { text: "Rapproché", variant: "success" }
                        : { text: "Écart à vérifier", variant: "warning" }
                  }
                  icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
                />

                <ExecutiveKpiCard
                  label="Résultat Net Comptable"
                  value={formatDashboardMoney(
                    dashboard.accounting.resultatNetComptable !== 0 || dashboard.accounting.caComptable !== 0 || dashboard.accounting.chargesComptables !== 0
                      ? dashboard.accounting.resultatNetComptable
                      : (dashboard.accounting.resultatNetExercice ?? 0),
                  )}
                  subtitle={
                    dashboard.accounting.resultatNetComptable !== 0 || dashboard.accounting.caComptable !== 0 || dashboard.accounting.chargesComptables !== 0
                      ? `Charges Cl. 6 : ${formatDashboardMoney(dashboard.accounting.chargesComptables)} · 411 : ${formatDashboardMoney(dashboard.accounting.creancesClients411)}`
                      : `Cumul ${dashboard.accounting.activeExerciceLabel || "exercice actif"} · Charges : ${formatDashboardMoney(dashboard.accounting.chargesComptablesExercice ?? 0)}`
                  }
                  theme={
                    (dashboard.accounting.resultatNetComptable !== 0
                      ? dashboard.accounting.resultatNetComptable
                      : (dashboard.accounting.resultatNetExercice ?? 0)) >= 0
                      ? "emerald"
                      : "rose"
                  }
                  href="/comptabilite/etats-financiers"
                  badge={{ text: "Cl. 7 − Cl. 6", variant: "neutral" }}
                  icon={<Scale className="h-6 w-6" aria-hidden="true" />}
                />
              </div>
            )}

            {/* Supplementary Cross-Module KPI Grid for Overview & Finance & Operations */}
            {activeTab === "overview" && isAuxLoading && <LoadingBlock label="Chargement en cours" minHeight="min-h-[140px]" />}
            {activeTab === "overview" && !isAuxLoading && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* KPI 5 : Gestion des Stocks & Valorisation réelle */}
                <ExecutiveKpiCard
                  label="Stocks & Valorisation"
                  value={formatDashboardMoney(dashboard.modules?.stocks.totalStockValue ?? 0)}
                  subtitle={`${dashboard.modules?.stocks.itemsCount ?? 0} article(s) · ${dashboard.modules?.stocks.warehousesCount ?? 0} entrepôt(s) · ${metrics.stock.openAlertsCount} alerte(s)`}
                  theme={metrics.stock.openAlertsCount > 0 ? "amber" : "emerald"}
                  href="/stock/articles"
                  badge={
                    metrics.stock.openAlertsCount > 0
                      ? { text: `${metrics.stock.openAlertsCount} Alerte(s)`, variant: "warning" }
                      : { text: "Stock Optimal", variant: "success" }
                  }
                  icon={
                    <Package className="h-6 w-6" aria-hidden="true" />
                  }
                />

                {/* KPI 6 : Fiscalité & TVA du Mois */}
                <ExecutiveKpiCard
                  label="Conformité Fiscale (TVA)"
                  value={
                    metrics.fiscalite.tvaNetteMois > 0
                      ? formatDashboardMoney(metrics.fiscalite.tvaNetteMois)
                      : metrics.fiscalite.creditTvaReporte > 0
                      ? `Crédit ${formatDashboardMoney(metrics.fiscalite.creditTvaReporte)}`
                      : "À déclarer"
                  }
                  subtitle={
                    metrics.fiscalite.prochainesEcheancesCount > 0
                      ? `${metrics.fiscalite.prochainesEcheancesCount} déclaration(s) ce mois`
                      : "Échéances DGI sous contrôle"
                  }
                  theme="purple"
                  href="/fiscalite/tva"
                  badge={{ text: "DGI Bénin", variant: "neutral" }}
                  icon={
                    <Scale className="h-6 w-6" aria-hidden="true" />
                  }
                />

                {/* KPI 7 : Contrôle Interne SYSCOHADA (Double Visa) */}
                <ExecutiveKpiCard
                  label="Comptabilité SYSCOHADA"
                  value={
                    metrics.comptabilite.ecrituresEnAttenteCount > 0
                      ? `${metrics.comptabilite.ecrituresEnAttenteCount} en attente`
                      : "Journal Validé"
                  }
                  subtitle={
                    metrics.comptabilite.totalDebitEnAttente > 0
                      ? `Volume : ${formatDashboardMoney(metrics.comptabilite.totalDebitEnAttente)}`
                      : "Conforme AUDCIF 2017"
                  }
                  theme={metrics.comptabilite.ecrituresEnAttenteCount > 0 ? "indigo" : "emerald"}
                  href="/comptabilite/validation"
                  badge={
                    metrics.comptabilite.ecrituresEnAttenteCount > 0
                      ? { text: "Visa Requis", variant: "info" }
                      : { text: "Équilibré", variant: "success" }
                  }
                  icon={
                    <BookOpen className="h-6 w-6" aria-hidden="true" />
                  }
                />

                {/* KPI 8 : RH, Paie & Notes de Frais */}
                <ExecutiveKpiCard
                  label="Capital Humain & Dépenses"
                  value={
                    metrics.rh.totalActifs > 0
                      ? `${metrics.rh.totalActifs} collaborateurs`
                      : "Équipe active"
                  }
                  subtitle={
                    metrics.notesFrais.rapportsEnAttenteCount > 0
                      ? `${metrics.notesFrais.rapportsEnAttenteCount} note(s) de frais à valider`
                      : metrics.rh.masseSalarialeBrute > 0
                      ? `Masse salariale : ${formatDashboardMoney(metrics.rh.masseSalarialeBrute)}`
                      : "Paie et absences à jour"
                  }
                  theme="emerald"
                  href="/rh"
                  badge={{ text: "Paie & Frais", variant: "neutral" }}
                  icon={
                    <Users className="h-6 w-6" aria-hidden="true" />
                  }
                />
              </div>
            )}

            {/* Finance Tab Specific KPIs */}
            {activeTab === "finance" && isAuxLoading && <LoadingBlock label="Chargement en cours" minHeight="min-h-[140px]" />}
            {activeTab === "finance" && !isAuxLoading && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ExecutiveKpiCard
                  label="TVA Nette du Mois"
                  value={formatDashboardMoney(metrics.fiscalite.tvaNetteMois)}
                  subtitle="TVA collectée déduction faite de la déductible"
                  theme="purple"
                  href="/fiscalite/tva"
                  badge={{ text: "e-MECeF DGI", variant: "info" }}
                  icon={
                    <CircleDollarSign className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Crédit TVA Reporté"
                  value={formatDashboardMoney(metrics.fiscalite.creditTvaReporte)}
                  subtitle="Report sur prochaines déclarations"
                  theme="emerald"
                  href="/fiscalite/tva"
                  icon={
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Écritures en Attente de Visa"
                  value={`${metrics.comptabilite.ecrituresEnAttenteCount} écriture(s)`}
                  subtitle="Ségrégation des tâches et double validation"
                  theme="indigo"
                  href="/comptabilite/validation"
                  badge={metrics.comptabilite.ecrituresEnAttenteCount > 0 ? { text: "Action", variant: "warning" } : undefined}
                  icon={
                    <ClipboardList className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Échéancier Fiscal"
                  value={`${metrics.fiscalite.prochainesEcheancesCount} date(s) limite(s)`}
                  subtitle="Déclarations TVA, AIB, IS"
                  theme="amber"
                  href="/fiscalite/calendrier"
                  icon={
                    <CalendarDays className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Achats Fournisseurs (Période)"
                  value={formatDashboardMoney(dashboard.modules?.achats.periodTotalTtc ?? 0)}
                  subtitle={`${dashboard.modules?.achats.periodInvoicesCount ?? 0} facture(s) · Reste à payer : ${formatDashboardMoney(dashboard.modules?.achats.totalRemainingToPay ?? 0)}`}
                  theme="amber"
                  href="/achats"
                  badge={{ text: `${dashboard.modules?.achats.suppliersCount ?? 0} fournisseurs`, variant: "neutral" }}
                  icon={
                    <ShoppingCart className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Immobilisations (VNC)"
                  value={formatDashboardMoney(dashboard.modules?.immobilisations.netBookValue ?? 0)}
                  subtitle={`${dashboard.modules?.immobilisations.activeAssetsCount ?? 0} actif(s) · Amort. comptabilisés : ${formatDashboardMoney(dashboard.modules?.immobilisations.postedDepreciationTotal ?? 0)}`}
                  theme="cyan"
                  href="/immobilisations"
                  badge={{ text: "OD 681 / 28x", variant: "info" }}
                  icon={
                    <Landmark className="h-6 w-6" aria-hidden="true" />
                  }
                />
              </div>
            )}

            {/* Operations Tab Specific KPIs */}
            {activeTab === "operations" && isAuxLoading && <LoadingBlock label="Chargement en cours" minHeight="min-h-[140px]" />}
            {activeTab === "operations" && !isAuxLoading && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ExecutiveKpiCard
                  label="Alertes Rupture & Stock"
                  value={`${metrics.stock.openAlertsCount} article(s)`}
                  subtitle="Seuil minimum ou rupture"
                  theme={metrics.stock.openAlertsCount > 0 ? "rose" : "emerald"}
                  href="/stock/alertes"
                  badge={metrics.stock.openAlertsCount > 0 ? { text: "Critique", variant: "danger" } : undefined}
                  icon={
                    <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Réapprovisionnements"
                  value={`${metrics.stock.pendingReplenishments} proposition(s)`}
                  subtitle="En attente de validation achat"
                  theme="amber"
                  href="/stock/alertes"
                  icon={
                    <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Masse Salariale Brute"
                  value={formatDashboardMoney(metrics.rh.masseSalarialeBrute)}
                  subtitle={`${metrics.rh.totalActifs} contrats actifs déclarés`}
                  theme="emerald"
                  href="/rh/paie"
                  icon={
                    <Users className="h-6 w-6" aria-hidden="true" />
                  }
                />
                <ExecutiveKpiCard
                  label="Notes de Frais à Valider"
                  value={`${metrics.notesFrais.rapportsEnAttenteCount} rapport(s)`}
                  subtitle={
                    metrics.notesFrais.montantEnAttente > 0
                      ? `Remboursement : ${formatDashboardMoney(metrics.notesFrais.montantEnAttente)}`
                      : "Aucun débours en attente"
                  }
                  theme="teal"
                  href="/notes-frais/validation"
                  icon={
                    <ReceiptText className="h-6 w-6" aria-hidden="true" />
                  }
                />
              </div>
            )}

            {/* 5. Executive Charts & Balance Âgée */}
            <ExecutiveChartsSection
              revenue={dashboard.revenue}
              agedBalance={dashboard.agedBalance}
              totalOverdueAmountTtc={dashboard.totalOverdueAmountTtc}
            />

            {/* 6. Operational Radar: Upcoming J+7 Invoices & Multi-Module Compliance */}
            <OperationalActionRadar
              upcomingInvoices={dashboard.upcomingDueInvoices}
              metrics={metrics}
            />

            {/* 7. Top Performers Panel: Top Clients & Top Articles */}
            <TopPerformersPanel
              topClients={dashboard.topClients}
              topArticles={dashboard.topArticles}
              totalRevenueHt={dashboard.revenue.revenueHt}
            />

            {/* 8. Full ERP Ecosystem Navigation Grid (Données réelles par module) */}
            <ModuleEcosystemGrid dashboard={dashboard} metrics={metrics} />
          </>
        ) : null}
      </div>
    </RequireDashboardAccess>
  );
}
