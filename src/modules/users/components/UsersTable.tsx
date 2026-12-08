"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn } from "@/shared/components/table";
import { EmptyState } from "@/shared/components/feedback";
import type { UserSummary } from "../types/user.types";
import { formatUserDate, getUserFullName } from "../utils/userFormatters";
import { UserStatusBadge } from "./UserStatusBadge";

type Props = {
  users: UserSummary[];
  canManage?: boolean;
  isBusy?: boolean;
  onToggleStatus: (user: UserSummary) => void;
  onRemove: (user: UserSummary) => void;
};

export function UsersTable({
  users,
  canManage = true,
  isBusy = false,
  onToggleStatus,
  onRemove,
}: Props) {
  const columns: DataTableColumn<UserSummary>[] = [
    {
      key: "name",
      header: "Utilisateur",
      render: (user) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white/90">
            {getUserFullName(user)}
          </p>
          <p className="text-xs text-gray-500">{user.email}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Rôles",
      render: (user) => (
        <div className="flex flex-wrap gap-1">
          {user.roles.length === 0
            ? "—"
            : user.roles.map((roleItem) => (
                <span
                  key={roleItem.role.id}
                  className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                >
                  {roleItem.role.name}
                </span>
              ))}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Créé le",
      render: (user) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {formatUserDate(user.createdAt)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (user) => <UserStatusBadge isActive={user.isActive} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <Link
            href={`/utilisateurs/${user.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
          >
            Voir
          </Link>
          {canManage ? (
            <>
              <Link
                href={`/utilisateurs/${user.id}/modifier`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
              >
                Modifier
              </Link>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onToggleStatus(user)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs whitespace-nowrap"
              >
                {user.isActive ? "Désactiver" : "Activer"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRemove(user)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
              >
                Supprimer
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[960px]">
          <DataTable<UserSummary>
            data={users}
            columns={columns}
            rowKey={(user) => user.id}
            emptyState={
              <EmptyState
                title="Aucun utilisateur"
                description="Commencez par créer un premier utilisateur pour ce tenant."
                className="border-0 bg-transparent py-8"
                action={
                  canManage ? (
                    <Link
                      href="/utilisateurs/nouveau"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                    >
                      Créer un utilisateur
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
