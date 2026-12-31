import { AppError } from "@/shared/core/AppError";
import { OfflineError } from "@/shared/core/OfflineError";
import { isBrowserOnline } from "@/shared/hooks/useNetworkStatus";
import { env } from "@/shared/config/env";
import { apiClient } from "@/shared/http/apiClient";
import { setActiveCurrencyCode } from "@/shared/utils/currency";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import type { ProfileResponse } from "@/modules/profile/types/profile.types";
import type {
  AuthApiResponse,
  AuthSession,
  AuthUser,
  LoginCredentials,
  RegisterDirigeantData,
} from "../types/auth.types";
import {
  APP_ROLE_TO_USER_ROLE,
  CABINET_APP_ROLES,
} from "../constants/roles";
import { USER_ROLES } from "../types/user.types";
import { WORKSPACE_TYPES } from "../types/user.types";
import { tokenStorage } from "./tokenStorage.service";
import { refreshAccessToken } from "@/shared/http/refreshAccessToken";

const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;
const SUPER_ADMIN_ROLES = new Set(["SUPER_ADMIN", "SUPERADMIN", "PLATFORM_ADMIN"]);

function haveSamePermissions(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(b);
  return a.every((permission) => set.has(permission));
}

function resolveWorkspace(
  tenantType: AuthApiResponse["user"]["tenantType"] | undefined,
  roles: string[],
  isSuperAdmin?: boolean,
  targetSpace?: "platform" | "cabinet" | "entreprise",
  currentWorkspace?: AuthUser["workspace"],
  tenantId?: string | null,
): AuthUser["workspace"] {
  if (targetSpace === "platform" && isSuperAdmin) {
    return WORKSPACE_TYPES.PLATFORM;
  }
  if (targetSpace === "entreprise") {
    return tenantType === "cabinet" ? WORKSPACE_TYPES.CABINET : WORKSPACE_TYPES.ENTREPRISE;
  }
  if (targetSpace === "cabinet") {
    return WORKSPACE_TYPES.CABINET;
  }
  if (currentWorkspace === WORKSPACE_TYPES.ENTREPRISE) {
    return WORKSPACE_TYPES.ENTREPRISE;
  }
  if (currentWorkspace === WORKSPACE_TYPES.CABINET) {
    return WORKSPACE_TYPES.CABINET;
  }
  if (currentWorkspace === WORKSPACE_TYPES.PLATFORM && isSuperAdmin) {
    return WORKSPACE_TYPES.PLATFORM;
  }
  // Aucun utilisateur ayant un vrai compte entreprise/cabinet ne doit être redirigé vers Super-Admin par défaut
  const hasRealTenant = Boolean(tenantId && tenantId !== "platform");
  if (isSuperAdmin && !hasRealTenant) {
    return WORKSPACE_TYPES.PLATFORM;
  }
  if (tenantType === "cabinet") {
    return WORKSPACE_TYPES.CABINET;
  }
  if (tenantType === "company") {
    return WORKSPACE_TYPES.ENTREPRISE;
  }
  const isCabinet = roles.some((r) => CABINET_APP_ROLES.has(r));
  return isCabinet ? WORKSPACE_TYPES.CABINET : WORKSPACE_TYPES.ENTREPRISE;
}

function mapApiResponse(
  response: AuthApiResponse,
  targetSpace?: "platform" | "cabinet" | "entreprise",
  currentWorkspace?: AuthUser["workspace"],
): AuthSession {
  const primaryAppRole = response.user.roles[0] ?? "CEO";
  const role = APP_ROLE_TO_USER_ROLE[primaryAppRole] ?? USER_ROLES.DIRIGEANT;
  const tenantType = response.user.tenantType ?? "company";
  const isSuperAdmin = Boolean(
    (response.user as any).isSuperAdmin ||
      response.user.roles?.some((r) => SUPER_ADMIN_ROLES.has(r.toUpperCase())),
  );
  const workspace = resolveWorkspace(
    response.user.tenantType,
    response.user.roles,
    isSuperAdmin,
    targetSpace,
    currentWorkspace,
    response.user.tenantId,
  );

  const user: AuthUser = {
    id: response.user.id,
    email: response.user.email,
    firstName: response.user.firstName,
    lastName: response.user.lastName,
    tenantId: response.user.tenantId,
    tenantType,
    role,
    roles: response.user.roles,
    permissions: response.user.permissions,
    workspace,
    isSuperAdmin,
    lastLoginIp: response.user.lastLoginIp ?? null,
  };

  return {
    user,
    tokens: {
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
      expiresAt: Date.now() + ACCESS_TOKEN_TTL_MS,
    },
  };
}

function persistSession(session: AuthSession, rememberMe = false) {
  tokenStorage.setTokens(session.tokens, rememberMe);
  tokenStorage.setStoredUser(session.user);
}

function getCachedSession(): AuthSession | null {
  const storedUser = tokenStorage.getStoredUser();
  const accessToken = tokenStorage.getAccessToken();
  const refreshToken = tokenStorage.getRefreshToken();
  const expiresAt = tokenStorage.getExpiresAt();

  if (!storedUser || !accessToken || !refreshToken) {
    return null;
  }

  return {
    user: storedUser,
    tokens: {
      accessToken,
      refreshToken,
      expiresAt: expiresAt ?? Date.now(),
    },
  };
}

export class AuthApiService {
  async login(
    credentials: LoginCredentials,
    targetSpace?: "platform" | "cabinet" | "entreprise",
  ): Promise<AuthSession> {
    const response = await apiClient<AuthApiResponse>("/auth/login", {
      method: "POST",
      body: {
        email: credentials.email,
        password: credentials.password,
      },
    });

    const isSuperAdmin = Boolean(
      (response.user as any).isSuperAdmin ||
        response.user.roles?.some((r) => SUPER_ADMIN_ROLES.has(r.toUpperCase())),
    );

    if (targetSpace === "platform" && !isSuperAdmin) {
      throw new AppError(
        "Accès refusé : Ce compte ne dispose pas des privilèges Super Administrateur de la plateforme.",
        "FORBIDDEN",
        403,
      );
    }

    const session = mapApiResponse(response, targetSpace);
    persistSession(session, credentials.rememberMe);
    return session;
  }

  async registerDirigeant(data: RegisterDirigeantData): Promise<AuthSession> {
    const response = await apiClient<AuthApiResponse>("/auth/register", {
      method: "POST",
      body: data,
    });

    const session = mapApiResponse(response);
    persistSession(session);
    return session;
  }

  async refreshSession(): Promise<AuthSession | null> {
    // En Mode Tenue Cabinet, déléguer au refresh scopé pour ne jamais écraser
    // la session dossier client par les permissions complètes du cabinet.
    if (
      typeof window !== "undefined" &&
      sessionStorage.getItem("nexera_cabinet_return_session")
    ) {
      const ok = await refreshAccessToken();
      return ok ? getCachedSession() : null;
    }

    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await apiClient<AuthApiResponse>("/auth/refresh", {
        method: "POST",
        refreshToken: true,
      });

      const currentWorkspace = tokenStorage.getStoredUser()?.workspace;
      const session = mapApiResponse(response, undefined, currentWorkspace);
      persistSession(session);
      return session;
    } catch (error) {
      if (!isBrowserOnline()) {
        return getCachedSession();
      }
      if (error instanceof AppError && error.statusCode === 401) {
        tokenStorage.clearTokens();
        return null;
      }
      return getCachedSession();
    }
  }

  private async syncPermissionsFromProfile(
    session: AuthSession,
  ): Promise<AuthSession> {
    if (!isBrowserOnline()) {
      return session;
    }

    // Ne pas écraser une session scopée "Mode Tenue Cabinet" ou "Assistance JIT Super Admin"
    if (
      typeof window !== "undefined" &&
      (sessionStorage.getItem("nexera_cabinet_return_session") ||
        sessionStorage.getItem("nexera_assistance_info"))
    ) {
      return session;
    }

    try {
      const profile = await authorizedFetch<ProfileResponse>("/profile");
      const permissionsChanged = !haveSamePermissions(
        session.user.permissions,
        profile.permissions,
      );

      let activeSession = session;

      if (permissionsChanged) {
        const refreshed = await this.refreshSession();
        if (refreshed) {
          activeSession = refreshed;
        }
      }

      const tenantType =
        profile.tenant.type === "cabinet" ? "cabinet" : "company";
      const primaryAppRole = profile.roles[0] ?? activeSession.user.roles[0];
      const isSuperAdmin = Boolean(
        profile.isSuperAdmin ||
          activeSession.user.isSuperAdmin ||
          profile.roles?.some((r) => SUPER_ADMIN_ROLES.has(r.toUpperCase())),
      );
      const resolvedTenantId = profile.tenantId ?? activeSession.user.tenantId;
      if (profile.tenant?.primaryCurrency) {
        setActiveCurrencyCode(profile.tenant.primaryCurrency, resolvedTenantId);
      }
      const currentWorkspace = activeSession.user.workspace;
      const workspace =
        currentWorkspace === WORKSPACE_TYPES.PLATFORM && isSuperAdmin
          ? WORKSPACE_TYPES.PLATFORM
          : currentWorkspace === WORKSPACE_TYPES.ENTREPRISE
          ? WORKSPACE_TYPES.ENTREPRISE
          : currentWorkspace === WORKSPACE_TYPES.CABINET
          ? WORKSPACE_TYPES.CABINET
          : resolveWorkspace(tenantType, profile.roles, isSuperAdmin, undefined, undefined, resolvedTenantId);

      const updatedUser: AuthUser = {
        ...activeSession.user,
        tenantId: profile.tenantId ?? activeSession.user.tenantId,
        permissions: profile.permissions,
        roles: profile.roles,
        tenantType,
        isSuperAdmin,
        role:
          APP_ROLE_TO_USER_ROLE[primaryAppRole ?? ""] ??
          activeSession.user.role,
        workspace,
        lastLoginIp: profile.lastLoginIp ?? activeSession.user.lastLoginIp ?? null,
      };
      tokenStorage.setStoredUser(updatedUser);
      return { ...activeSession, user: updatedUser };
    } catch {
      return session;
    }
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    const cached = getCachedSession();
    if (!cached) {
      return null;
    }

    const isExpired = Date.now() >= cached.tokens.expiresAt;
    let session = cached;

    if (isExpired && isBrowserOnline()) {
      session = (await this.refreshSession()) ?? cached;
      if (!session) return null;
    }

    return this.syncPermissionsFromProfile(session);
  }

  logout(): void {
    const token = tokenStorage.getAccessToken();
    if (token && isBrowserOnline()) {
      fetch(`${env.apiBaseUrl}/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        keepalive: true,
      }).catch(() => {});
    }
    tokenStorage.clearTokens();
  }

  getRedirectPath(
    session: AuthSession,
    targetSpace?: "platform" | "cabinet" | "entreprise",
  ): string {
    if (targetSpace === "platform") {
      return "/platform/dashboard";
    }
    if (targetSpace === "cabinet") {
      return "/cabinet";
    }
    if (targetSpace === "entreprise") {
      return session.user.workspace === WORKSPACE_TYPES.CABINET ? "/cabinet" : "/";
    }
    if (session.user.workspace === WORKSPACE_TYPES.PLATFORM) {
      return "/platform/dashboard";
    }
    if (session.user.workspace === WORKSPACE_TYPES.CABINET) {
      return "/cabinet";
    }
    return "/";
  }
}

export const authApi = new AuthApiService();
