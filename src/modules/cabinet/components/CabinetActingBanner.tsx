"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { env } from "@/shared/config/env";
import { useNavPermissions } from "@/layout/navigation/useNavPermissions";
import {
  exitClientDossierWorkspace,
  getCabinetActingSession,
  switchClientDossierWorkspace,
  type CabinetReturnSession,
} from "../utils/cabinetWorkspaceSwitch";

type SwitchableCompany = {
  id: string;
  name: string;
  permissions?: string[];
};

export function CabinetActingBanner() {
  const pathname = usePathname();
  const navPerms = useNavPermissions();
  const [session, setSession] = useState<CabinetReturnSession | null>(null);
  const [dossiers, setDossiers] = useState<SwitchableCompany[]>([]);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    const active = getCabinetActingSession();
    setSession(active);
    if (!active?.accessToken) return;

    fetch(`${env.apiBaseUrl}/cabinet/companies`, {
      headers: { Authorization: `Bearer ${active.accessToken}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        const fullMgmt = list.filter(
          (c: any) =>
            c?.id &&
            Array.isArray(c?.permissions) &&
            c.permissions.includes("full_management"),
        );
        setDossiers(fullMgmt);
      })
      .catch(() => {});
  }, []);

  if (!session) return null;

  const shortcuts = [
    { href: "/comptabilite", label: "Comptabilité", allowed: navPerms.comptabilite },
    { href: "/fiscalite", label: "Fiscalité", allowed: navPerms.fiscalite },
    { href: "/rh/paie", label: "RH & Paie", allowed: navPerms.rh },
  ].filter((s) => s.allowed);

  const niveauLabels: Record<string, string> = {
    CONSULTATION: "Consultation seule",
    ANNOTATION: "Saisie brouillon uniquement",
    VALIDATION: "Révision & Validation",
    SIGNATURE: "Tenue complète & Signature",
  };

  const handleSwitchDossier = async (targetCompanyId: string) => {
    if (!targetCompanyId || targetCompanyId === session.companyId) return;
    setSwitching(true);
    try {
      await switchClientDossierWorkspace(targetCompanyId);
    } catch {
      setSwitching(false);
    }
  };

  return (
    <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 shadow-xs dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-100">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
        <span>
          <strong>Mode Tenue Cabinet</strong> - Dossier :{" "}
          {dossiers.length > 1 && !session.isOwnCabinet ? (
            <select
              aria-label="Changer de dossier client"
              disabled={switching}
              value={session.companyId}
              onChange={(e) => void handleSwitchDossier(e.target.value)}
              className="ml-1 rounded-md border border-amber-300 bg-white px-2 py-0.5 text-xs font-bold text-amber-950 focus:outline-hidden focus:ring-2 focus:ring-amber-500/30 dark:border-amber-700 dark:bg-amber-900/70 dark:text-amber-100"
            >
              {!dossiers.some((d) => d.id === session.companyId) && (
                <option value={session.companyId}>{session.companyName}</option>
              )}
              {dossiers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          ) : (
            <strong className="underline">{session.companyName}</strong>
          )}
          {session.actingCollaborateurNom && (
            <span className="ml-1.5 text-[11px] opacity-90">
              • {session.actingCollaborateurNom}
              {session.actingCabinetNiveau
                ? ` (${niveauLabels[session.actingCabinetNiveau] || session.actingCabinetNiveau})`
                : ""}
            </span>
          )}
        </span>
        {shortcuts.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 pl-2">
            {shortcuts.map((s) => {
              const active = pathname?.startsWith(s.href);
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "bg-amber-200 text-amber-950 dark:bg-amber-800 dark:text-white"
                      : "bg-white/70 text-amber-900 hover:bg-amber-200/70 dark:bg-amber-900/50 dark:text-amber-200"
                  }`}
                >
                  {s.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => exitClientDossierWorkspace()}
        className="inline-flex items-center justify-center rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition shadow-xs"
      >
        ← Quitter et revenir à l&apos;Espace Cabinet
      </button>
    </div>
  );
}
