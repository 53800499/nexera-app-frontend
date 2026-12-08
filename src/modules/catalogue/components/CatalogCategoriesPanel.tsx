"use client";

import Link from "next/link";
import {
  ErrorState,
  LoadingBlock,
  useActionFeedback,
} from "@/shared/components/feedback";
import { useCatalogCategories } from "../hooks/useCatalogue";
import type { CatalogCategory } from "../types/catalogue.types";

type Props = {
  canManage: boolean;
};

export function CatalogCategoriesPanel({ canManage }: Props) {
  const { runAction } = useActionFeedback();
  const { categoriesQuery, deleteCategoryMutation } = useCatalogCategories();

  const onDelete = (category: CatalogCategory) => {
    void runAction({
      confirm: {
        title: "Supprimer cette catégorie ?",
        message: `La catégorie « ${category.name} » sera définitivement supprimée.`,
        confirmLabel: "Supprimer",
        variant: "danger",
      },
      loadingMessage: "Suppression de la catégorie...",
      success: {
        title: "Catégorie supprimée",
        message: category.name,
      },
      error: {
        title: "Suppression impossible",
        message:
          "La catégorie est peut-être utilisée par des articles ou contient des sous-catégories.",
      },
      action: () => deleteCategoryMutation.mutateAsync(category.id),
    });
  };

  if (categoriesQuery.isLoading) {
    return <LoadingBlock label="Chargement des catégories..." />;
  }

  if (categoriesQuery.isError) {
    return (
      <ErrorState
        title="Catégories indisponibles"
        message="Impossible de charger les catégories du catalogue."
        onRetry={() => categoriesQuery.refetch()}
      />
    );
  }

  const categories = categoriesQuery.data ?? [];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <div>
          <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
            Catégories du catalogue
          </h3>
          <p className="text-sm text-gray-500">
            Organisation hiérarchique des articles.
          </p>
        </div>
        {canManage ? (
          <Link
            href="/catalogue/categories/nouveau"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
          >
            Nouvelle catégorie
          </Link>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/50">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Parent</th>
              {canManage ? <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 ? (
              <tr>
                <td
                  colSpan={canManage ? 4 : 3}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  Aucune catégorie.
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr
                  key={category.id}
                  className="border-t border-gray-100 dark:border-gray-800"
                >
                  <td className="px-4 py-3 text-sm font-medium">
                    {category.name}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {category.code ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {category.parent?.name ?? "—"}
                  </td>
                  {canManage ? (
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex gap-1.5 justify-end items-center">
                        <Link
                          href={`/catalogue/categories/${category.id}/modifier`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                        >
                          Modifier
                        </Link>
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                          onClick={() => onDelete(category)}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
