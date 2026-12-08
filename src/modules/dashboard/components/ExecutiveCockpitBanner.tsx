"use client";

import { Banknote, Clock, FileBarChart, FileText, Package, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { useAuthUser } from "@/modules/auth/hooks/useAuthUser";

interface ExecutiveCockpitBannerProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function ExecutiveCockpitBanner({
  onRefresh,
  isRefreshing = false,
}: ExecutiveCockpitBannerProps) {
  const user = useAuthUser();
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  const handleRefresh = () => {
    setLastRefreshedAt(new Date());
    onRefresh?.();
  };

  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : "Dirigeant";

  const todayStr = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const timeStr = lastRefreshedAt.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="relative overflow-hidden rounded-2xl border border-brand-800/40 bg-gradient-to-br from-brand-950 via-brand-900 to-slate-900 p-6 text-white shadow-xl shadow-brand-950/20">
      {/* Decorative gradient orbs */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="pointer-events-none absolute right-1/4 top-1/2 h-36 w-36 rounded-full bg-amber-500/10 blur-2xl" />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Salutation & live badges */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              e-MECeF DGI Bénin Connecté
            </span>

            <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              SYSCOHADA AUDCIF 2017
            </span>

            <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              XOF (FCFA)
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Cockpit de Pilotage Général NEXERA
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Bienvenue, <span className="font-semibold text-brand-200">{displayName}</span> •{" "}
              <span className="capitalize">{todayStr}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Dernière synchronisation des indicateurs à {timeStr}</span>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-brand-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
              title="Rafraîchir les données"
            >
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              <span>{isRefreshing ? "Actualisation..." : "Actualiser"}</span>
            </button>
          </div>
        </div>

        {/* Right: Quick actions bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/factures/nouvelle"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-md shadow-brand-500/20 transition-all hover:bg-brand-400 hover:shadow-brand-500/40 active:scale-95 justify-center transition shadow-theme-xs"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nouvelle Facture</span>
          </Link>

          <Link
            href="/encaissements/nouveau"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20 active:scale-95"
          >
            <Banknote className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Encaisser</span>
          </Link>

          <Link
            href="/comptabilite/ecritures"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20 active:scale-95"
          >
            <FileText className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            <span>Journal Compta</span>
          </Link>

          <Link
            href="/stock/mouvements/nouvelle-entree"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20 active:scale-95"
          >
            <Package className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span>Entrée Stock</span>
          </Link>

          <Link
            href="/rapports"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition-all hover:bg-slate-700 hover:text-white active:scale-95"
            title="Consulter les rapports détaillés"
          >
            <FileBarChart className="h-4 w-4" aria-hidden="true" />
            <span>Rapports</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
