"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import type { UserPermissionsResponse } from "../types/user.types";
import { groupPermissionEntries } from "../utils/permissionLabels";

type Props = {
  permissions: UserPermissionsResponse;
};

export function UserPermissionsPanel({ permissions }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const grouped = groupPermissionEntries(
    permissions.permissions.map((code) => ({ code })),
  );

  return (
    <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen ? "true" : "false"}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-brand-500 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">
              Rôles &amp; Permissions effectives
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">
              {permissions.roles.length} rôle(s) assigné(s) • {permissions.permissions.length} permission(s) regroupées par module
            </p>
          </div>
        </div>
        <span className="text-gray-400">
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen ? (
        <div className="border-t border-gray-100 px-5 py-4 space-y-4 dark:border-gray-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500">Rôles actifs :</span>
            {permissions.roles.length === 0 ? (
              <span className="text-xs text-amber-600">Aucun rôle attribué</span>
            ) : (
              permissions.roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                >
                  {role}
                </span>
              ))
            )}
          </div>

          {grouped.length === 0 ? (
            <p className="text-xs text-gray-500">
              Cet utilisateur ne dispose d&apos;aucune permission active.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {grouped.map((group) => (
                <div
                  key={group.groupLabel}
                  className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/40"
                >
                  <p className="text-xs font-semibold text-gray-800 dark:text-white/90">
                    {group.groupLabel} ({group.items.length})
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {group.items.map((perm) => (
                      <li
                        key={perm.code}
                        title={perm.code}
                        className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                      >
                        {perm.label}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
