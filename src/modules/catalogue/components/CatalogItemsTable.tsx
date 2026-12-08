"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn } from "@/shared/components/table";
import { EmptyState } from "@/shared/components/feedback";
import type { CatalogItem } from "../types/catalogue.types";
import { formatPriceHt, ITEM_TYPE_LABELS } from "../utils/catalogueLabels";
import { CatalogItemStatusBadge } from "./CatalogItemStatusBadge";

type Props = {
  items: CatalogItem[];
  canManage: boolean;
};

export function CatalogItemsTable({ items, canManage }: Props) {
  const columns: DataTableColumn<CatalogItem>[] = [
    {
      key: "item",
      header: "Article / Service",
      render: (item) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white/90">
            {item.name}
          </p>
          <p className="text-xs text-gray-500">{item.reference}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (item) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {ITEM_TYPE_LABELS[item.itemType]}
        </span>
      ),
    },
    {
      key: "category",
      header: "Catégorie",
      render: (item) => item.category?.name ?? "—",
    },
    {
      key: "price",
      header: "Prix HT",
      render: (item) => formatPriceHt(item.priceHt),
    },
    {
      key: "tax",
      header: "TVA",
      render: (item) =>
        item.taxRate ? `${item.taxRate.name} (${item.taxRate.rate}%)` : "—",
    },
    {
      key: "stock",
      header: "Stock dispo",
      render: (item) =>
        item.itemType === "product" ? (
          <Link
            href={`/stock/articles/${item.id}`}
            className="group flex items-center gap-1.5"
            title="Gérer dans le module Stocks"
          >
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                (item.stockQuantity ?? 0) > 0
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                  : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
              }`}
            >
              {item.stockQuantity ?? 0} {item.unit}
            </span>
          </Link>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        ),
    },
    {
      key: "status",
      header: "Statut",
      render: (item) => <CatalogItemStatusBadge isArchived={item.isArchived} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <Link
            href={`/catalogue/${item.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
          >
            Fiche
          </Link>
          {canManage && !item.isArchived ? (
            <Link
              href={`/catalogue/${item.id}/modifier`}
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
        <div className="min-w-[900px]">
          <DataTable<CatalogItem>
            data={items}
            columns={columns}
            rowKey={(item) => item.id}
            emptyState={
              <EmptyState
                title="Aucun article"
                description="Créez votre premier article ou service du catalogue."
                className="border-0 bg-transparent py-8"
                action={
                  canManage ? (
                    <Link
                      href="/catalogue/nouveau"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                    >
                      Nouvel article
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
