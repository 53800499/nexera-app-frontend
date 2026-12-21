"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  exitClientDossierWorkspace,
  getCabinetActingSession,
  type CabinetReturnSession,
} from "../utils/cabinetWorkspaceSwitch";

export function CabinetActingBanner() {
  const pathname = usePathname();
  const [session, setSession] = useState<CabinetReturnSession | null>(null);

  useEffect(() => {
    setSession(getCabinetActingSession());
  }, []);

  if (!session) return null;

  const shortcuts = [
    { href: "/comptabilite", label: "Comptabilité" },
    { href: "/fiscalite", label: "Fiscalité" },
    { href: "/rh/paie", label: "RH & Paie" },
  ];

  const niveauLabels: Record<string, string> = {
    CONSULTATION: "Consultation seule",
    ANNOTATION: "Saisie brouillon uniquement",
    VALIDATION: "Révision & Validation",
    SIGNATURE: "Tenue complète & Signature",
  };

  return (
    <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 shadow-xs dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-100">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
        <span>
          <strong>Mode Tenue Cabinet</strong> — Dossier :{" "}
          <strong className="underline">{session.companyName}</strong>
          {session.actingCollaborateurNom && (
            <span className="ml-1.5 text-[11px] opacity-90">
              • {session.actingCollaborateurNom}
              {session.actingCabinetNiveau
                ? ` (${niveauLabels[session.actingCabinetNiveau] || session.actingCabinetNiveau})`
                : ""}
            </span>
          )}
        </span>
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
