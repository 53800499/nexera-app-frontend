"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn } from "@/shared/components/table";
import { EmptyState } from "@/shared/components/feedback";
import type { Role } from "../types/role.types";

type Props = {
  roles: Role[];
  canManage: boolean;
  onDelete: (role: Role) => void;
  isDeleting?: boolean;
};

export function RolesTable({ roles, canManage, onDelete, isDeleting }: Props) {
  const columns: DataTableColumn<Role>[] = [
    {
      key: "name",
      header: "Rôle",
      render: (role) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white/90">
            {role.name}
          </p>
          <p className="text-xs text-gray-500">{role.code}</p>
        </div>
      ),
    },
    {
      key: "description",
      header: "Description",
      render: (role) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {role.description || "—"}
        </span>
      ),
    },
    {
      key: "permissions",
      header: "Permissions",
      render: (role) => (
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          {role.permissions.length}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (role) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <Link
            href={`/roles/${role.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
          >
            Détail
          </Link>
          {canManage ? (
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onDelete(role)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
            >
              Supprimer
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[800px]">
          <DataTable<Role>
            data={roles}
            columns={columns}
            rowKey={(role) => role.id}
            emptyState={
              <EmptyState
                title="Aucun rôle"
                description="Créez un premier rôle pour structurer les droits de votre équipe."
                className="border-0 bg-transparent py-8"
                action={
                  canManage ? (
                    <Link
                      href="/roles/nouveau"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                    >
                      Créer un rôle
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
