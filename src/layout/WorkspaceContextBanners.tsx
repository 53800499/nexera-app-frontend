"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import { getUserDisplayName } from "@/modules/auth";
import { WORKSPACE_LABELS } from "@/modules/auth/constants/roles";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { USER_ROLES, WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import { useCabinetDossierContext } from "@/modules/cabinet/hooks/useCabinetDossierContext";
import { CABINET_ROUTES } from "@/modules/cabinet/constants/routes";
import { TokenStorageService } from "@/modules/auth/services/tokenStorage.service";
import { platformApi } from "@/modules/platform/services/platformApi.service";
import type { PlatformBroadcastItem } from "@/modules/platform/types/platform.types";

function ReadOnlyBadge() {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-400/25 px-3 py-1 text-xs font-semibold text-amber-50"
      role="status"
      aria-label="Mode lecture seule - droits limités"
    >
      <Lock className="size-3.5 shrink-0" aria-hidden="true" />
      Mode lecture seule - droits limités
    </span>
  );
}

export function WorkspaceContextBanners() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const isPlatformWorkspace =
    (pathname ? pathname.startsWith("/platform") : false) ||
    user?.workspace === WORKSPACE_TYPES.PLATFORM;
  const isCabinetWorkspace = user?.workspace === WORKSPACE_TYPES.CABINET;
  const isReadOnly = user?.role === USER_ROLES.COLLABORATEUR_CABINET;
  const displayName = user ? getUserDisplayName(user) : "";
  const consultantLabel =
    user?.role === USER_ROLES.EXPERT_COMPTABLE ? "Expert" : "Collaborateur";
  const { isInDossier, companyName, isLoading } = useCabinetDossierContext();

  const [assistanceInfo, setAssistanceInfo] = useState<{
    ticketRef?: string;
    tenantName?: string;
  } | null>(null);

  const [activeBroadcast, setActiveBroadcast] = useState<PlatformBroadcastItem | null>(null);
  const [broadcastDismissed, setBroadcastDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const backup = sessionStorage.getItem("nexera_superadmin_access_backup");
    const infoStr = sessionStorage.getItem("nexera_assistance_info");
    if (backup) {
      try {
        setAssistanceInfo(infoStr ? JSON.parse(infoStr) : {});
      } catch {
        setAssistanceInfo({});
      }
    } else {
      setAssistanceInfo(null);
    }

    // Check active platform broadcast
    platformApi.getActiveBroadcast()
      .then((b) => {
        if (b && b.isActive) {
          const dismissedId = sessionStorage.getItem(`nexera_broadcast_dismissed_${b.id}`);
          if (!dismissedId) {
            setActiveBroadcast(b);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleDismissBroadcast = (id: string) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(`nexera_broadcast_dismissed_${id}`, "true");
    }
    setBroadcastDismissed(true);
  };

  const handleExitAssistance = () => {
    if (typeof window === "undefined") return;
    const backupAccess = sessionStorage.getItem("nexera_superadmin_access_backup");
    const backupRefresh = sessionStorage.getItem("nexera_superadmin_refresh_backup");
    const backupUser = sessionStorage.getItem("nexera_superadmin_user_backup");

    if (backupAccess) {
      const tokenStorage = new TokenStorageService();
      tokenStorage.setTokens({
        accessToken: backupAccess,
        refreshToken: backupRefresh || backupAccess,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      });
      if (backupUser) {
        try {
          useAuthStore.getState().setUser(JSON.parse(backupUser));
        } catch {}
      }
    }

    sessionStorage.removeItem("nexera_superadmin_access_backup");
    sessionStorage.removeItem("nexera_superadmin_refresh_backup");
    sessionStorage.removeItem("nexera_superadmin_user_backup");
    sessionStorage.removeItem("nexera_assistance_info");

    window.location.href = "/platform/assistance";
  };

  if (!user && !assistanceInfo) {
    return null;
  }

  return (
    <>
      {/* Global Platform Broadcast Announcement */}
      {activeBroadcast && !broadcastDismissed && (
        <div
          className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold text-white shadow-md z-50 ${
            activeBroadcast.type === 'ALERT'
              ? 'bg-rose-700'
              : activeBroadcast.type === 'WARNING'
                ? 'bg-amber-600'
                : 'bg-indigo-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">📢 [{activeBroadcast.title}]</span>
            <span className="font-normal opacity-95">{activeBroadcast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => handleDismissBroadcast(activeBroadcast.id)}
            className="text-white/80 hover:text-white font-bold text-sm px-2 py-0.5 rounded hover:bg-black/20"
            title="Masquer cette annonce"
          >
            ✕
          </button>
        </div>
      )}

      {assistanceInfo && (
        <div className="flex w-full flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 px-4 py-2.5 text-xs font-semibold text-white shadow-md z-50">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
            <span>
              MODE ASSISTANCE JIT ACTIF - Entreprise : <strong>{assistanceInfo.tenantName || "Client"}</strong>
              {assistanceInfo.ticketRef ? ` (Ticket: ${assistanceInfo.ticketRef})` : ""}
            </span>
          </div>
          <button
            type="button"
            onClick={handleExitAssistance}
            className="rounded bg-black/40 hover:bg-black/60 px-3 py-1 font-bold text-white transition shadow-sm border border-white/20"
          >
            ✕ Quitter l&apos;assistance &amp; Revenir au Super Admin
          </button>
        </div>
      )}

      {isPlatformWorkspace ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 px-4 py-1 text-[11px] text-white/95 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold tracking-wide">
              Console Super Administrateur • Control Plane
            </span>
            <span className="text-white/80">- {displayName}</span>
          </div>
          <span className="rounded bg-black/30 px-2 py-0.5 text-[10px] font-mono border border-white/20 text-indigo-100">
            SUPERVISION GLOBALE
          </span>
        </div>
      ) : isCabinetWorkspace ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 bg-[var(--color-nexera-cabinet)] px-4 py-1 text-[11px] text-white/95">
          <span className="font-medium">
            {WORKSPACE_LABELS.cabinet} - {displayName}
          </span>
          {isReadOnly ? <ReadOnlyBadge /> : null}
        </div>
      ) : (
        <div className="flex w-full items-center gap-2 bg-[var(--color-nexera-primary)] px-4 py-1 text-[11px] font-medium text-white/95">
          <span>
            {WORKSPACE_LABELS.entreprise} - {displayName}
          </span>
        </div>
      )}

      {isCabinetWorkspace && isInDossier ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-cabinet-800 bg-cabinet-700 px-4 py-1.5 text-xs text-white/95">
          <p className="min-w-0">
            <span className="text-white/75">Vous consultez le dossier :</span>{" "}
            <span className="font-semibold">
              {isLoading ? "Chargement…" : (companyName ?? "Dossier client")}
            </span>
            <span className="text-white/60"> - </span>
            <span className="text-white/75">{consultantLabel} :</span>{" "}
            <span className="font-medium">{displayName}</span>
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isReadOnly ? <ReadOnlyBadge /> : null}
            <Link
              href={CABINET_ROUTES.dossiers}
              className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20"
            >
              Tous les dossiers
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}
