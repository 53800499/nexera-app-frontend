"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CircleHelp,
  Download,
  FileText,
  LayoutDashboard,
  Printer,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import Badge from "@/components/ui/badge/Badge";
import {
  ErrorState,
  LoadingBlock,
  useActionFeedback,
} from "@/shared/components/feedback";
import { useHelpDrawer } from "@/modules/help-center";
import { AgedBalancePanel } from "../components/AgedBalancePanel";
import { DashboardPeriodPresets } from "../components/DashboardPeriodPresets";
import {
  TopArticlesTable,
  TopClientsTable,
} from "../components/DashboardRankings";
import { ExecutiveChartsSection } from "../components/ExecutiveChartsSection";
import { ExecutiveKpiCard } from "../components/ExecutiveKpiCard";
import { RequireDashboardAccess } from "../components/RequireDashboardAccess";
import { UpcomingDueInvoicesTable } from "../components/UpcomingDueInvoicesTable";
import { useCommercialDashboard } from "../hooks/useDashboard";
import {
  formatDashboardMoney,
  formatDashboardMoneyPrecise,
  formatDashboardPercent,
  formatPeriodLabel,
  getDefaultDashboardPeriod,
} from "../utils/dashboardFormatters";

type ReportTab = "all" | "charts" | "rankings" | "receivables";

const REPORT_TABS: Array<{ key: ReportTab; label: string; icon: React.ReactNode }> = [
  { key: "all", label: "Vue complète", icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { key: "charts", label: "Graphiques & CA", icon: <TrendingUp className="w-3.5 h-3.5" /> },
  { key: "rankings", label: "Top Clients & Articles", icon: <Users className="w-3.5 h-3.5" /> },
  { key: "receivables", label: "Créances & Échéances", icon: <CalendarClock className="w-3.5 h-3.5" /> },
];

export default function CommercialReportsPage() {
  const defaults = getDefaultDashboardPeriod();
  const [query, setQuery] = useState(defaults);
  const [activeTab, setActiveTab] = useState<ReportTab>("all");
  const { openHelp } = useHelpDrawer();
  const { showResult } = useActionFeedback();

  const dashboardQuery = useCommercialDashboard(query);
  const dashboard = dashboardQuery.data;

  const variation = dashboard?.revenue.variationPercent ?? null;

  const derivedMetrics = useMemo(() => {
    if (!dashboard) {
      return {
        averageInvoiceHt: 0,
        upcomingTotalTtc: 0,
        upcomingCount: 0,
        topClientsTotalHt: 0,
      };
    }
    const averageInvoiceHt =
      dashboard.issuedInvoiceCount > 0
        ? dashboard.revenue.revenueHt / dashboard.issuedInvoiceCount
        : 0;
    const upcomingTotalTtc = (dashboard.upcomingDueInvoices || []).reduce(
      (sum, inv) => sum + Number(inv.amountDue || 0),
      0,
    );
    const topClientsTotalHt = (dashboard.topClients || []).reduce(
      (sum, c) => sum + Number(c.revenueHt || 0),
      0,
    );
    return {
      averageInvoiceHt,
      upcomingTotalTtc,
      upcomingCount: dashboard.upcomingDueInvoices?.length || 0,
      topClientsTotalHt,
    };
  }, [dashboard]);

  const handleExportCsv = async () => {
    if (!dashboard) return;
    const lines: string[] = [
      "Section;Libelle;Valeur;Detail",
      `Synthese;Periode;${dashboard.period.from} au ${dashboard.period.to};`,
      `Synthese;Chiffre d'affaires HT;${dashboard.revenue.revenueHt};N-1: ${dashboard.revenue.previousPeriodRevenueHt}`,
      `Synthese;Variation CA (%);${variation != null ? variation.toFixed(1) : ""};`,
      `Synthese;Factures emises;${dashboard.issuedInvoiceCount};Panier moyen: ${Math.round(derivedMetrics.averageInvoiceHt)}`,
      `Synthese;Impayes en retard TTC;${dashboard.totalOverdueAmountTtc};`,
      `Synthese;Taux conversion devis (%);${dashboard.quotationConversionRate != null ? dashboard.quotationConversionRate.toFixed(1) : ""};`,
      "",
      "Balance agee;Tranche;Montant TTC;Nombre factures",
      ...(dashboard.agedBalance || []).map(
        (b) => `Balance agee;${b.label.replace(/;/g, ",")};${b.amountTtc};${b.invoiceCount}`,
      ),
      "",
      "Top Clients;Client;CA HT;Nombre factures",
      ...(dashboard.topClients || []).map(
        (c) => `Top Clients;${c.clientName.replace(/;/g, ",")};${c.revenueHt};${c.invoiceCount}`,
      ),
      "",
      "Top Articles;Article;CA HT;Quantite",
      ...(dashboard.topArticles || []).map(
        (a) => `Top Articles;${a.label.replace(/;/g, ",")};${a.revenueHt};${a.quantity}`,
      ),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `nexera-rapport-commercial-${dashboard.period.from}-${dashboard.period.to}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    await showResult({
      variant: "success",
      title: "Rapport exporté",
      message: `Le fichier CSV de la période ${formatPeriodLabel(dashboard.period.from, dashboard.period.to)} a été téléchargé.`,
    });
  };

  return (
    <RequireDashboardAccess>
      <div className="space-y-6">
        <PageBreadcrumb pageTitle="Rapports & Analyses Commerciales" />

        {/* En-tête Exécutif & Barre d'Actions */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900/70">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
                    Rapports &amp; Pilotage Commercial
                  </h1>
                  {dashboard && (
                    <Badge color="primary" variant="light" size="sm">
                      {formatPeriodLabel(dashboard.period.from, dashboard.period.to)}
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                  Analysez l&apos;évolution du chiffre d&apos;affaires, vos meilleurs clients/articles et l&apos;ancienneté des créances.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportCsv}
                disabled={!dashboard}
                startIcon={<Download className="w-3.5 h-3.5" />}
              >
                Exporter CSV
              </Button>
              <Button
                size="sm"
                variant="brand"
                onClick={() => {
                  if (!dashboard) return;
                  const d = dashboard as any;
                  void exportStructuredPdf({
                    fileName: `Rapport_Commercial_${new Date().toISOString().slice(0, 10)}.pdf`,
                    title: "Rapport Commercial & Balance Âgée",
                    subtitle: "Synthèse des performances commerciales",
                    sections: [
                      {
                        type: "kpis",
                        heading: "Indicateurs Clés",
                        items: [
                          { label: "CA HT Période", value: `${Number(d.revenue?.totalHt ?? d.revenue?.current ?? 0).toLocaleString("fr-FR")} XOF` },
                          { label: "Factures émises", value: String(d.invoicesCount ?? d.invoices?.count ?? 0) },
                          { label: "Impayés", value: `${Number(d.overdue?.totalAmount ?? d.unpaid?.totalAmount ?? 0).toLocaleString("fr-FR")} XOF` },
                          { label: "Conversion Devis", value: `${Number(d.quotations?.conversionRate ?? d.conversionRate ?? 0).toFixed(1)} %` },
                        ],
                      },
                      {
                        type: "table",
                        heading: "Top Clients",
                        headers: ["Client", "Factures", "CA HT (XOF)"],
                        rightAlignCols: [1, 2],
                        rows: (d.topClients || []).map((c: any) => [
                          c.name || c.clientName || "Client",
                          String(c.invoiceCount ?? c.count ?? 0),
                          Number(c.totalHt ?? c.revenueHt ?? 0).toLocaleString("fr-FR"),
                        ]),
                      },
                    ],
                  });
                }}
                disabled={!dashboard}
                startIcon={<Download className="w-3.5 h-3.5" />}
              >
                Exporter PDF
              </Button>
              <Link href="/">
                <Button
                  size="sm"
                  variant="outline"
                  startIcon={<LayoutDashboard className="w-3.5 h-3.5" />}
                >
                  Tableau de bord
                </Button>
              </Link>
              <Button
                size="sm"
                variant="primary"
                onClick={() => dashboardQuery.refetch()}
                disabled={dashboardQuery.isFetching}
                startIcon={
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${dashboardQuery.isFetching ? "animate-spin" : ""}`}
                  />
                }
              >
                Actualiser
              </Button>
            </div>
          </div>
        </div>

        {/* Sélecteur de période avec raccourcis */}
        <div className="print:hidden">
          <DashboardPeriodPresets
            currentFrom={query.from}
            currentTo={query.to}
            onApply={(range) => setQuery(range)}
          />
        </div>

        {dashboardQuery.isPending && !dashboardQuery.data && (
          <LoadingBlock label="Chargement des rapports commerciaux..." />
        )}

        {dashboardQuery.isError && (
          <ErrorState
            title="Échec du chargement"
            message="Impossible de charger les indicateurs commerciaux pour cette période."
            onRetry={() => dashboardQuery.refetch()}
          />
        )}

        {dashboard ? (
          <div className="space-y-6">
            {/* Cartes KPI Exécutives */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <ExecutiveKpiCard
                label="Chiffre d'affaires HT"
                value={formatDashboardMoney(dashboard.revenue.revenueHt)}
                subtitle={`Période N-1 : ${formatDashboardMoney(dashboard.revenue.previousPeriodRevenueHt)}`}
                icon={<TrendingUp className="h-5 w-5" />}
                theme="primary"
                href="/factures"
                trend={
                  variation != null
                    ? {
                        value: formatDashboardPercent(variation),
                        isPositive: variation >= 0,
                        comparisonText: "vs N-1",
                      }
                    : undefined
                }
              />

              <ExecutiveKpiCard
                label="Factures émises"
                value={String(dashboard.issuedInvoiceCount)}
                subtitle={`Panier moyen : ${formatDashboardMoney(derivedMetrics.averageInvoiceHt)}`}
                icon={<FileText className="h-5 w-5" />}
                theme="indigo"
                href="/factures"
              />

              <ExecutiveKpiCard
                label="Impayés en retard"
                value={formatDashboardMoneyPrecise(dashboard.totalOverdueAmountTtc)}
                subtitle="Créances échues non soldées"
                icon={<AlertTriangle className="h-5 w-5" />}
                theme={dashboard.totalOverdueAmountTtc > 0 ? "rose" : "emerald"}
                href="/relances"
                badge={
                  dashboard.totalOverdueAmountTtc > 0
                    ? { text: "Relance requise", variant: "danger" }
                    : { text: "À jour", variant: "success" }
                }
              />

              <ExecutiveKpiCard
                label="Conversion devis"
                value={
                  dashboard.quotationConversionRate != null
                    ? `${dashboard.quotationConversionRate.toFixed(1)} %`
                    : "—"
                }
                subtitle="Devis convertis / envoyés"
                icon={<Target className="h-5 w-5" />}
                theme="teal"
                href="/devis"
                progress={
                  dashboard.quotationConversionRate != null
                    ? {
                        percent: Math.min(100, Math.max(0, dashboard.quotationConversionRate)),
                        label: "Taux de transformation",
                      }
                    : undefined
                }
              />

              <ExecutiveKpiCard
                label="Échéances à venir"
                value={formatDashboardMoneyPrecise(derivedMetrics.upcomingTotalTtc)}
                subtitle={`${derivedMetrics.upcomingCount} facture${derivedMetrics.upcomingCount > 1 ? "s" : ""} proche${derivedMetrics.upcomingCount > 1 ? "s" : ""} d'échéance`}
                icon={<CalendarClock className="h-5 w-5" />}
                theme="amber"
                href="/encaissements"
              />
            </div>

            {/* Onglets de navigation du rapport */}
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3 dark:border-gray-800 print:hidden">
              {REPORT_TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      isActive
                        ? "bg-brand-500 text-white shadow-xs"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Section 1 : Graphiques CA & Balance Âgée */}
            {(activeTab === "all" || activeTab === "charts") && (
              <ExecutiveChartsSection
                revenue={dashboard.revenue}
                agedBalance={dashboard.agedBalance}
                totalOverdueAmountTtc={dashboard.totalOverdueAmountTtc}
              />
            )}

            {/* Section 2 : Classements Top Clients & Top Articles */}
            {(activeTab === "all" || activeTab === "rankings") && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      Classements Top Clients &amp; Top Articles
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Contribution au chiffre d&apos;affaires HT sur la période sélectionnée
                      {derivedMetrics.topClientsTotalHt > 0 && dashboard.revenue.revenueHt > 0
                        ? ` • Top clients = ${Math.min(100, Math.round((derivedMetrics.topClientsTotalHt / dashboard.revenue.revenueHt) * 100))} % du CA`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 print:hidden">
                    <Link
                      href="/clients"
                      className="text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
                    >
                      Voir tous les clients &rarr;
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <TopClientsTable clients={dashboard.topClients} />
                  <TopArticlesTable articles={dashboard.topArticles} />
                </div>
              </section>
            )}

            {/* Section 3 : Balance âgée détaillée & Factures à échéance */}
            {(activeTab === "all" || activeTab === "receivables") && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      Balance Âgée &amp; Suivi des Échéances
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Répartition des impayés par ancienneté et factures arrivant bientôt à échéance
                    </p>
                  </div>
                  <Link
                    href="/relances"
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 print:hidden"
                  >
                    Gérer les relances clients &rarr;
                  </Link>
                </div>

                <AgedBalancePanel
                  buckets={dashboard.agedBalance}
                  totalOverdueAmountTtc={dashboard.totalOverdueAmountTtc}
                />

                <UpcomingDueInvoicesTable invoices={dashboard.upcomingDueInvoices} />
              </section>
            )}
          </div>
        ) : null}
      </div>
    </RequireDashboardAccess>
  );
}
