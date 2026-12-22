"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ErrorState,
  LoadingBlock,
  useActionFeedback,
} from "@/shared/components/feedback";
import { enterClientDossierWorkspace } from "../utils/cabinetWorkspaceSwitch";
import { Pagination } from "@/shared/components/table";
import { RequireCabinetAccess } from "../components/RequireCabinetAccess";
import { CompanyInvoicesTable } from "../components/CompanyInvoicesTable";
import { CompanyPaymentsTable } from "../components/CompanyPaymentsTable";
import { CompanyClientsTable } from "../components/CompanyClientsTable";
import {
  CompanyAccountingTab,
  CompanyFeuillesMaitressesTab,
  CompanyPayrollTab,
  CompanyTaxTab,
} from "../components/CompanyDossierExpertTabs";
import { CabinetPermissionBadges } from "../components/CabinetPermissionBadges";
import {
  CABINET_SCOPE_PERMISSIONS,
  hasCabinetScopePermission,
} from "../constants/cabinetPermissionLabels";
import { CABINET_ROUTES } from "../constants/routes";
import { useCompanyInvoices } from "../hooks/useCompanyInvoices";
import { useCompanyPayments } from "../hooks/useCompanyPayments";
import { useCompanyClients } from "../hooks/useCompanyClients";
import { useLinkedCompanies } from "../hooks/useLinkedCompanies";

type Props = {
  companyTenantId: string;
};

type TabKey =
  | "invoices"
  | "payments"
  | "clients"
  | "accounting"
  | "feuilles_maitresses"
  | "tax"
  | "payroll";

export default function DossierDetailPage({ companyTenantId }: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>("invoices");
  const [page, setPage] = useState(1);
  const { companiesQuery } = useLinkedCompanies();
  const company = companiesQuery.data?.find((item) => item.id === companyTenantId);

  const canViewInvoices = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.INVOICES_READ,
  );
  const canViewPayments = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.PAYMENTS_READ,
  );
  const canViewClients = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.CLIENTS_READ,
  );
  const canViewAccounting = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.ACCOUNTING_READ,
  );
  const canViewTax = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.TAX_READ,
  );
  const canViewPayroll = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.PAYROLL_READ,
  );
  const canFullManagement = hasCabinetScopePermission(
    company?.permissions,
    CABINET_SCOPE_PERMISSIONS.FULL_MANAGEMENT,
  );
  const { showResult } = useActionFeedback();
  const [isEnteringWorkspace, setIsEnteringWorkspace] = useState(false);

  const handleEnterWorkspace = async () => {
    setIsEnteringWorkspace(true);
    try {
      await enterClientDossierWorkspace(companyTenantId);
    } catch (err: any) {
      setIsEnteringWorkspace(false);
      await showResult({
        variant: "error",
        title: "Accès tenue complète impossible",
        message:
          err?.message ||
          "Impossible de basculer sur le dossier de cette entreprise.",
      });
    }
  };

  useEffect(() => {
    if (!company) return;
    if (activeTab === "invoices" && !canViewInvoices) {
      if (canViewAccounting) setActiveTab("accounting");
      else if (canViewTax) setActiveTab("tax");
      else if (canViewPayroll) setActiveTab("payroll");
      else if (canViewPayments) setActiveTab("payments");
      else if (canViewClients) setActiveTab("clients");
    }
  }, [
    company,
    canViewInvoices,
    canViewPayments,
    canViewClients,
    canViewAccounting,
    canViewTax,
    canViewPayroll,
    activeTab,
  ]);

  const { invoicesQuery } = useCompanyInvoices({
    companyTenantId,
    page,
    limit: 20,
    enabled: activeTab === "invoices" && canViewInvoices,
  });

  const { paymentsQuery } = useCompanyPayments({
    companyTenantId,
    page,
    limit: 20,
    enabled: activeTab === "payments" && canViewPayments,
  });

  const { clientsQuery } = useCompanyClients({
    companyTenantId,
    page,
    limit: 20,
    enabled: activeTab === "clients" && canViewClients,
  });

  const invoices = invoicesQuery.data?.items ?? [];
  const invoicesTotal = invoicesQuery.data?.total ?? 0;
  const invoicesLimit = invoicesQuery.data?.limit ?? 20;

  const payments = paymentsQuery.data?.items ?? [];
  const paymentsTotal = paymentsQuery.data?.total ?? 0;
  const paymentsLimit = paymentsQuery.data?.limit ?? 20;

  const clients = clientsQuery.data?.items ?? [];
  const clientsTotal = clientsQuery.data?.total ?? 0;
  const clientsLimit = clientsQuery.data?.limit ?? 20;

  const tabs: { key: TabKey; label: string; allowed: boolean }[] = [
    {
      key: "accounting",
      label: "Comptabilité",
      allowed: canViewAccounting,
    },
    {
      key: "feuilles_maitresses",
      label: "Feuilles Maîtresses",
      allowed: canViewAccounting,
    },
    {
      key: "tax",
      label: "Fiscalité & Liasse",
      allowed: canViewTax,
    },
    {
      key: "payroll",
      label: "RH & Paie",
      allowed: canViewPayroll,
    },
    {
      key: "invoices",
      label: "Factures",
      allowed: canViewInvoices,
    },
    {
      key: "payments",
      label: "Encaissements",
      allowed: canViewPayments,
    },
    {
      key: "clients",
      label: "Clients",
      allowed: canViewClients,
    },
  ];

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <div>
          <Link
            href={CABINET_ROUTES.dossiers}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            ← Retour aux dossiers clients
          </Link>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
                {company?.name ?? "Dossier client"}
              </h1>
              <p className="text-sm text-gray-500">
                Dossier entreprise — consultation et révision selon les droits accordés par le client.
              </p>
            </div>
            {canFullManagement ? (
              <button
                type="button"
                disabled={isEnteringWorkspace}
                onClick={handleEnterWorkspace}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition shrink-0"
              >
                {isEnteringWorkspace
                  ? "Ouverture du dossier..."
                  : "Travailler sur ce dossier (Tenue complète) →"}
              </button>
            ) : (
              <span className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                Mode consultation uniquement (demandez le droit « Tenue complète » pour saisir)
              </span>
            )}
          </div>
          {company?.permissions?.length ? (
            <div className="mt-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                Droits accordés sur ce dossier
              </p>
              <CabinetPermissionBadges permissions={company.permissions} />
            </div>
          ) : null}
        </div>

        {/* Onglets de navigation */}
        <div className="border-b border-gray-200 dark:border-gray-800">
          <nav className="-mb-px flex space-x-6">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setPage(1);
                  }}
                  className={`flex items-center gap-2 border-b-2 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                      : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.allowed ? (
                    <span
                      className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                      title="Autorisé"
                    />
                  ) : (
                    <span
                      className="inline-block h-2 w-2 rounded-full bg-gray-300 dark:bg-gray-600"
                      title="Non autorisé"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contenu Comptabilité */}
        {activeTab === "accounting" ? (
          !canViewAccounting ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas encore autorisé à réviser la comptabilité de ce dossier. Demandez-lui d&apos;activer le droit « Réviser la comptabilité » dans Paramètres → Cabinet comptable.
            </div>
          ) : (
            <CompanyAccountingTab companyTenantId={companyTenantId} />
          )
        ) : null}

        {/* Contenu Feuilles Maîtresses */}
        {activeTab === "feuilles_maitresses" ? (
          !canViewAccounting ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas encore autorisé à réviser la comptabilité de ce dossier. Demandez-lui d&apos;activer le droit « Réviser la comptabilité » dans Paramètres → Cabinet comptable.
            </div>
          ) : (
            <CompanyFeuillesMaitressesTab companyTenantId={companyTenantId} />
          )
        ) : null}

        {/* Contenu Fiscalité */}
        {activeTab === "tax" ? (
          !canViewTax ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas encore autorisé à consulter la fiscalité de ce dossier. Demandez-lui d&apos;activer le droit « Contrôler la fiscalité &amp; viser la liasse » dans Paramètres → Cabinet comptable.
            </div>
          ) : (
            <CompanyTaxTab companyTenantId={companyTenantId} />
          )
        ) : null}

        {/* Contenu Paie */}
        {activeTab === "payroll" ? (
          !canViewPayroll ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas encore autorisé à consulter la paie de ce dossier. Demandez-lui d&apos;activer le droit « Contrôler la paie &amp; charges sociales » dans Paramètres → Cabinet comptable.
            </div>
          ) : (
            <CompanyPayrollTab companyTenantId={companyTenantId} />
          )
        ) : null}

        {/* Contenu Factures */}
        {activeTab === "invoices" ? (
          !canViewInvoices ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas autorisé à consulter les factures de
              ce dossier. Contactez votre client pour ajuster les droits dans ses
              paramètres.
            </div>
          ) : invoicesQuery.isLoading ? (
            <LoadingBlock label="Chargement des factures..." />
          ) : invoicesQuery.isError ? (
            <ErrorState
              title="Échec du chargement"
              message="Impossible de charger les factures de ce dossier."
            />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-gray-800 dark:text-white/90">
                  Factures du dossier ({invoicesTotal})
                </h2>
              </div>
              <CompanyInvoicesTable invoices={invoices} />
              <Pagination
                currentPage={page}
                totalPages={Math.max(1, Math.ceil(invoicesTotal / invoicesLimit))}
                onPageChange={setPage}
              />
            </>
          )
        ) : null}

        {/* Contenu Encaissements */}
        {activeTab === "payments" ? (
          !canViewPayments ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas autorisé à consulter les encaissements de
              ce dossier. Contactez votre client pour ajuster les droits dans ses
              paramètres.
            </div>
          ) : paymentsQuery.isLoading ? (
            <LoadingBlock label="Chargement des encaissements..." />
          ) : paymentsQuery.isError ? (
            <ErrorState
              title="Échec du chargement"
              message="Impossible de charger les encaissements de ce dossier."
            />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-gray-800 dark:text-white/90">
                  Encaissements du dossier ({paymentsTotal})
                </h2>
              </div>
              <CompanyPaymentsTable payments={payments} />
              <Pagination
                currentPage={page}
                totalPages={Math.max(1, Math.ceil(paymentsTotal / paymentsLimit))}
                onPageChange={setPage}
              />
            </>
          )
        ) : null}

        {/* Contenu Clients */}
        {activeTab === "clients" ? (
          !canViewClients ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              L&apos;entreprise ne vous a pas autorisé à consulter le référentiel clients de
              ce dossier. Contactez votre client pour ajuster les droits dans ses
              paramètres.
            </div>
          ) : clientsQuery.isLoading ? (
            <LoadingBlock label="Chargement des clients..." />
          ) : clientsQuery.isError ? (
            <ErrorState
              title="Échec du chargement"
              message="Impossible de charger le référentiel clients de ce dossier."
            />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-gray-800 dark:text-white/90">
                  Référentiel clients du dossier ({clientsTotal})
                </h2>
              </div>
              <CompanyClientsTable clients={clients} />
              <Pagination
                currentPage={page}
                totalPages={Math.max(1, Math.ceil(clientsTotal / clientsLimit))}
                onPageChange={setPage}
              />
            </>
          )
        ) : null}
      </div>
    </RequireCabinetAccess>
  );
}
