import { tokenStorage } from "@/modules/auth/services/tokenStorage.service";
import { useAuthStore } from "@/modules/auth/store/authStore";
import type { AuthUser } from "@/modules/auth/types/auth.types";
import { WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import { cabinetApi } from "../services/cabinetApi.service";

const CABINET_RETURN_SESSION_KEY = "nexera_cabinet_return_session";

export interface CabinetReturnSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: AuthUser;
  companyId: string;
  companyName: string;
  isOwnCabinet?: boolean;
  actingCollaborateurNom?: string;
  actingCabinetRoleLabel?: string;
  actingCabinetNiveau?: string;
  returnPath: string;
}

export function getCabinetActingSession(): CabinetReturnSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(CABINET_RETURN_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CabinetReturnSession;
  } catch {
    return null;
  }
}

export async function enterClientDossierWorkspace(companyTenantId: string): Promise<void> {
  const currentAccess = tokenStorage.getAccessToken();
  const currentRefresh = tokenStorage.getRefreshToken() || "";
  const currentExpires = tokenStorage.getExpiresAt() || Date.now() + 15 * 60 * 1000;
  const currentUser = useAuthStore.getState().user || tokenStorage.getStoredUser();

  if (!currentAccess || !currentUser) {
    throw new Error("Session cabinet introuvable. Veuillez vous reconnecter.");
  }

  const res = await cabinetApi.enterCompanyWorkspace(companyTenantId);

  const returnSession: CabinetReturnSession = {
    accessToken: currentAccess,
    refreshToken: currentRefresh,
    expiresAt: currentExpires,
    user: currentUser,
    companyId: res.company.id,
    companyName: res.company.name,
    actingCollaborateurNom: res.actingCollaborateurNom,
    actingCabinetRoleLabel: res.actingCabinetRoleLabel,
    actingCabinetNiveau: res.actingCabinetNiveau,
    returnPath: `/cabinet/dossiers/${companyTenantId}`,
  };

  sessionStorage.setItem(CABINET_RETURN_SESSION_KEY, JSON.stringify(returnSession));

  const actingUser: AuthUser = {
    ...currentUser,
    tenantId: res.company.id,
    tenantType: "company",
    workspace: WORKSPACE_TYPES.ENTREPRISE,
    roles: res.roles,
    permissions: res.permissions,
  };

  tokenStorage.setTokens(
    {
      accessToken: res.accessToken,
      refreshToken: currentRefresh,
      expiresAt: res.expiresAt,
    },
    false,
  );
  tokenStorage.setStoredUser(actingUser);

  // Naviguer immédiatement sans muter le store React courant pour éviter tout flash de sidebar
  window.location.replace("/comptabilite");
}

export async function switchClientDossierWorkspace(companyTenantId: string): Promise<void> {
  const saved = getCabinetActingSession();
  if (!saved) {
    return enterClientDossierWorkspace(companyTenantId);
  }
  if (saved.companyId === companyTenantId && !saved.isOwnCabinet) return;

  const { env } = await import("@/shared/config/env");
  const response = await fetch(
    `${env.apiBaseUrl}/cabinet/companies/${companyTenantId}/enter-workspace`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${saved.accessToken}`,
      },
    },
  );
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || "Impossible de basculer vers ce dossier client.");
  }
  const res = await response.json();

  const updatedReturn: CabinetReturnSession = {
    ...saved,
    companyId: res.company.id,
    companyName: res.company.name,
    isOwnCabinet: false,
    actingCollaborateurNom: res.actingCollaborateurNom,
    actingCabinetRoleLabel: res.actingCabinetRoleLabel,
    actingCabinetNiveau: res.actingCabinetNiveau,
    returnPath: `/cabinet/dossiers/${companyTenantId}`,
  };
  sessionStorage.setItem(CABINET_RETURN_SESSION_KEY, JSON.stringify(updatedReturn));

  const actingUser: AuthUser = {
    ...saved.user,
    tenantId: res.company.id,
    tenantType: "company",
    workspace: WORKSPACE_TYPES.ENTREPRISE,
    roles: res.roles,
    permissions: res.permissions,
  };

  tokenStorage.setTokens(
    {
      accessToken: res.accessToken,
      refreshToken: saved.refreshToken,
      expiresAt: res.expiresAt,
    },
    false,
  );
  tokenStorage.setStoredUser(actingUser);

  window.location.replace("/comptabilite");
}

export async function enterOwnCabinetInternalWorkspace(): Promise<void> {
  const currentAccess = tokenStorage.getAccessToken();
  const currentRefresh = tokenStorage.getRefreshToken() || "";
  const currentExpires = tokenStorage.getExpiresAt() || Date.now() + 15 * 60 * 1000;
  const currentUser = useAuthStore.getState().user || tokenStorage.getStoredUser();

  if (!currentAccess || !currentUser) {
    throw new Error("Session cabinet introuvable. Veuillez vous reconnecter.");
  }

  const { authorizedFetch } = await import("@/shared/http/authorizedFetch");
  const res = await authorizedFetch<{
    accessToken: string;
    expiresAt: number;
    company: { id: string; name: string };
    actingCollaborateurNom?: string;
    actingCabinetRoleLabel?: string;
    actingCabinetNiveau?: string;
    permissions: string[];
    roles: string[];
  }>("/cabinet/suite/enter-own-workspace", { method: "POST" });

  const returnSession: CabinetReturnSession = {
    accessToken: currentAccess,
    refreshToken: currentRefresh,
    expiresAt: currentExpires,
    user: currentUser,
    companyId: res.company.id,
    companyName: res.company.name,
    isOwnCabinet: true,
    actingCollaborateurNom: res.actingCollaborateurNom,
    actingCabinetRoleLabel: res.actingCabinetRoleLabel,
    actingCabinetNiveau: res.actingCabinetNiveau,
    returnPath: "/cabinet/suite",
  };

  sessionStorage.setItem(CABINET_RETURN_SESSION_KEY, JSON.stringify(returnSession));

  const actingUser: AuthUser = {
    ...currentUser,
    tenantId: res.company.id,
    tenantType: "company",
    workspace: WORKSPACE_TYPES.ENTREPRISE,
    roles: res.roles,
    permissions: res.permissions,
  };

  tokenStorage.setTokens(
    {
      accessToken: res.accessToken,
      refreshToken: currentRefresh,
      expiresAt: res.expiresAt,
    },
    false,
  );
  tokenStorage.setStoredUser(actingUser);

  window.location.replace("/comptabilite");
}

export function exitClientDossierWorkspace(): void {
  const saved = getCabinetActingSession();
  if (!saved) {
    window.location.replace("/cabinet");
    return;
  }

  tokenStorage.setTokens(
    {
      accessToken: saved.accessToken,
      refreshToken: saved.refreshToken,
      expiresAt: saved.expiresAt,
    },
    false,
  );
  tokenStorage.setStoredUser(saved.user);
  sessionStorage.removeItem(CABINET_RETURN_SESSION_KEY);

  window.location.replace(saved.returnPath || "/cabinet");
}
