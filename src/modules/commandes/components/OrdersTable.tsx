"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn } from "@/shared/components/table";
import { EmptyState } from "@/shared/components/feedback";
import type { OrderSummary } from "../types/order.types";
import { formatMoney } from "@/modules/devis/utils/quotationCalculations";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { normalizeOrderStatus } from "../utils/orderLabels";
import { canEditOrder } from "../utils/orderStatusRules";

type Props = {
  orders: OrderSummary[];
  canManage: boolean;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("fr-FR");
}

export function OrdersTable({ orders, canManage }: Props) {
  const columns: DataTableColumn<OrderSummary>[] = [
    {
      key: "number",
      header: "N° BC",
      render: (row) => (
        <p className="font-medium text-gray-800 dark:text-white/90">
          {row.number}
        </p>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (row) => (
        <div>
          <p className="text-sm">{row.client?.companyName ?? "—"}</p>
          <p className="text-xs text-gray-500">{row.client?.code ?? ""}</p>
        </div>
      ),
    },
    {
      key: "quotation",
      header: "Devis source",
      render: (row) =>
        row.quotation ? (
          <Link
            href={`/devis/${row.quotation.id}`}
            className="text-sm text-brand-600 hover:underline"
          >
            {row.quotation.number}
          </Link>
        ) : (
          "—"
        ),
    },
    {
      key: "date",
      header: "Date",
      render: (row) => formatDate(row.issueDate),
    },
    {
      key: "amount",
      header: "Montant TTC",
      render: (row) => formatMoney(row.totalTtc, row.currency),
    },
    {
      key: "billing",
      header: "Facturé",
      render: (row) => `${row.billing.billingProgressPct.toFixed(0)} %`,
    },
    {
      key: "status",
      header: "Statut",
      render: (row) => (
        <OrderStatusBadge status={normalizeOrderStatus(row.status)} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <Link
            href={`/commandes/${row.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
          >
            Détail
          </Link>
          {canManage && canEditOrder(row.status) ? (
            <Link
              href={`/commandes/${row.id}/modifier`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
            >
              Modifier
            </Link>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1000px]">
          <DataTable<OrderSummary>
            data={orders}
            columns={columns}
            rowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="Aucun bon de commande"
                description="Créez un BC manuellement ou convertissez un devis accepté."
                className="border-0 bg-transparent py-8"
                action={
                  canManage ? (
                    <Link
                      href="/commandes/nouveau"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                    >
                      Nouveau BC
                    </Link>
                  ) : undefined
                }
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
