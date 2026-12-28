"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useIsClient } from "@/shared/hooks/useIsClient";
import { AppError } from "@/shared/core/AppError";
import { OfflineError } from "@/shared/core/OfflineError";
import { useActionFeedback } from "@/shared/components/feedback";
import { AUTH_QUERY_KEYS, AUTH_ROUTES } from "../constants/routes";
import { authApi } from "../services/authApi.service";
import { logAuthAudit } from "../services/authAudit.service";
import { tokenStorage } from "../services/tokenStorage.service";
import { useAuthStore } from "../store/authStore";
import type {
  LoginCredentials,
  RegisterDirigeantData,
} from "../types/auth.types";

function extractAuthErrorMessage(err: unknown, fallbackMessage: string): string {
  if (err instanceof OfflineError) {
    return "Serveur ou réseau indisponible : vérifiez votre connexion Internet ou réessayez dans quelques instants.";
  }
  if (err instanceof AppError) {
    return err.message;
  }
  const msg = (err as { message?: unknown } | null)?.message;
  if (typeof msg === "string" && msg.length > 0) {
    const lower = msg.toLowerCase();
    if (
      lower.includes("fetch") ||
      lower.includes("network") ||
      lower.includes("connexion")
    ) {
      return "Le serveur Nexera est momentanément inaccessible. Vérifiez votre connexion ou réessayez dans quelques instants.";
    }
    return msg;
  }
  return fallbackMessage;
}

function resolvePostAuthRedirect(
  baseRedirectPath: string,
  targetSpace?: "platform" | "cabinet" | "entreprise",
): string {
  if (typeof window === "undefined") return baseRedirectPath;
  const redirectParam = new URLSearchParams(window.location.search).get("redirect");
  if (
    !redirectParam ||
    !redirectParam.startsWith("/") ||
    redirectParam.startsWith("//")
  ) {
    return baseRedirectPath;
  }

  if (baseRedirectPath.startsWith("/platform")) {
    return redirectParam.startsWith("/platform") &&
      redirectParam !== AUTH_ROUTES.platformLogin
      ? redirectParam
      : baseRedirectPath;
  }

  if (baseRedirectPath.startsWith(AUTH_ROUTES.cabinet)) {
    return redirectParam.startsWith(AUTH_ROUTES.cabinet)
      ? redirectParam
      : baseRedirectPath;
  }

  if (targetSpace !== "platform") {
    const isBlockedWorkspacePath =
      redirectParam.startsWith("/platform") ||
      redirectParam.startsWith(AUTH_ROUTES.cabinet) ||
      redirectParam === AUTH_ROUTES.signIn ||
      redirectParam === AUTH_ROUTES.signUp;
    return isBlockedWorkspacePath ? baseRedirectPath : redirectParam;
  }

  return baseRedirectPath;
}

export function useAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const isClient = useIsClient();
  const { showResult } = useActionFeedback();
  const [isNavigating, setIsNavigating] = useState(false);
  const user = useAuthStore((s) => s.user);
  const error = useAuthStore((s) => s.error);
  const setUser = useAuthStore((s) => s.setUser);
  const setError = useAuthStore((s) => s.setError);
  const setSessionReady = useAuthStore((s) => s.setSessionReady);
  const isSessionReady = useAuthStore((s) => s.isSessionReady);
  const clearError = useAuthStore((s) => s.clearError);

  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  useEffect(() => {
    const storedUser = tokenStorage.getStoredUser();
    const accessToken = tokenStorage.getAccessToken();
    if (storedUser && accessToken) {
      if (!useAuthStore.getState().user) {
        setUser(storedUser);
      }
      setSessionReady(true);
    }
  }, [setSessionReady, setUser]);

  const sessionQuery = useQuery({
    queryKey: AUTH_QUERY_KEYS.currentUser,
    queryFn: () => authApi.getCurrentSession(),
    enabled: isClient,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: true,
    networkMode: "always",
    retry: false,
  });

  useEffect(() => {
    if (!isClient) return;

    if (sessionQuery.isPending) {
      const hasCachedSession = Boolean(
        useAuthStore.getState().user ||
          (tokenStorage.getStoredUser() && tokenStorage.getAccessToken()),
      );
      if (!hasCachedSession) {
        setSessionReady(false);
      }
      return;
    }

    if (sessionQuery.data?.user) {
      const incoming = sessionQuery.data.user;
      const current = useAuthStore.getState().user;
      const changed =
        !current ||
        current.id !== incoming.id ||
        current.tenantId !== incoming.tenantId ||
        current.workspace !== incoming.workspace ||
        current.role !== incoming.role ||
        current.isSuperAdmin !== incoming.isSuperAdmin ||
        (current.permissions?.length ?? 0) !== (incoming.permissions?.length ?? 0);
      if (changed) {
        setUser(incoming);
      }
    } else if (
      sessionQuery.isSuccess &&
      !sessionQuery.data &&
      !tokenStorage.getAccessToken()
    ) {
      tokenStorage.clearTokens();
      setUser(null);
    } else if (sessionQuery.isSuccess && !sessionQuery.data) {
      // Session locale incomplète (ex. accessToken présent sans storedUser/refreshToken) : purger pour éviter une boucle middleware
      tokenStorage.clearTokens();
      setUser(null);
    }

    setSessionReady(true);
  }, [
    isClient,
    sessionQuery.data,
    sessionQuery.isPending,
    sessionQuery.isSuccess,
    setSessionReady,
    setUser,
  ]);

  const loginMutation = useMutation({
    mutationFn: (variables: {
      credentials: LoginCredentials;
      targetSpace?: "platform" | "cabinet" | "entreprise";
    }) => authApi.login(variables.credentials, variables.targetSpace),
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterDirigeantData) =>
      authApi.registerDirigeant(data),
  });

  const logout = useCallback(() => {
    authApi.logout();
    setUser(null);
    setError(null);
    setSessionReady(false);
    queryClient.clear();

    void logAuthAudit({
      action: "logout",
      status: "success",
      createdAt: Date.now(),
    });

    window.location.replace(AUTH_ROUTES.signIn);
  }, [queryClient, setError, setSessionReady, setUser]);

  const login = useCallback(
    async (
      credentials: LoginCredentials,
      targetSpace?: "platform" | "cabinet" | "entreprise",
    ) => {
      clearError();
      try {
        const session = await loginMutation.mutateAsync({
          credentials,
          targetSpace,
        });
        queryClient.setQueryData(AUTH_QUERY_KEYS.currentUser, session);
        setUser(session.user);
        setSessionReady(true);
        void logAuthAudit({
          action: "login",
          email: credentials.email,
          status: "success",
          createdAt: Date.now(),
        }).catch(() => {});

        const baseRedirectPath = authApi.getRedirectPath(session, targetSpace);
        let redirectPath = resolvePostAuthRedirect(baseRedirectPath, targetSpace);

        // Si un token d'invitation cabinet est présent dans l'URL (?invite=...), accepter automatiquement la liaison
        if (typeof window !== "undefined") {
          const inviteToken = new URLSearchParams(window.location.search).get("invite");
          if (inviteToken && session.user.tenantType === "company") {
            try {
              const { authorizedFetch } = await import("@/shared/http/authorizedFetch");
              await authorizedFetch("/cabinet/invitations/accept", {
                method: "POST",
                body: JSON.stringify({ token: inviteToken }),
              });
              redirectPath = "/parametres/cabinet";
            } catch {
              // Ignorer si déjà lié ou expiré, on laisse l'utilisateur accéder à son espace
            }
          }
        }

        const userName = session.user.firstName ? ` ${session.user.firstName}` : "";
        const isPlatformRedirect = redirectPath.startsWith("/platform");

        setIsNavigating(true);
        void showResult({
          variant: "brand",
          title: "Connexion réussie !",
          message: isPlatformRedirect
            ? `Bienvenue${userName} dans la Console Super Administrateur.`
            : redirectPath === "/parametres/cabinet"
              ? `Bienvenue${userName} ! Votre entreprise a été reliée au cabinet comptable.`
              : `Ravi de vous revoir${userName} !`,
          closeLabel: isPlatformRedirect
            ? "Accéder au Control Plane"
            : "Accéder au tableau de bord",
          autoCloseMs: 1500,
        });
        // Navigation complète pour garantir la lecture immédiate des nouveaux cookies par middleware.ts (évite le cache prefetch 307)
        if (typeof window !== "undefined") {
          window.location.replace(redirectPath);
        } else {
          router.replace(redirectPath);
        }
        return redirectPath;
      } catch (err: unknown) {
        setIsNavigating(false);
        const message = extractAuthErrorMessage(
          err,
          "Impossible de se connecter. Vérifiez vos identifiants et réessayez.",
        );
        setError(message);
        void logAuthAudit({
          action: "login",
          email: credentials.email,
          status: "error",
          message,
          createdAt: Date.now(),
        }).catch(() => {});
        throw err;
      }
    },
    [clearError, loginMutation, queryClient, router, setError, setSessionReady, setUser, showResult],
  );

  const register = useCallback(
    async (data: RegisterDirigeantData) => {
      clearError();
      try {
        const session = await registerMutation.mutateAsync(data);
        queryClient.setQueryData(AUTH_QUERY_KEYS.currentUser, session);
        setUser(session.user);
        setSessionReady(true);
        void logAuthAudit({
          action: "register",
          email: data.email,
          status: "success",
          createdAt: Date.now(),
        }).catch(() => {});

        let redirectPath = authApi.getRedirectPath(session);

        // Si inscription via lien d'invitation cabinet (?invite=...), lier immédiatement le cabinet
        if (typeof window !== "undefined") {
          const inviteToken = new URLSearchParams(window.location.search).get("invite");
          if (inviteToken && session.user.tenantType === "company") {
            try {
              const { authorizedFetch } = await import("@/shared/http/authorizedFetch");
              await authorizedFetch("/cabinet/invitations/accept", {
                method: "POST",
                body: JSON.stringify({ token: inviteToken }),
              });
              redirectPath = "/parametres/cabinet";
            } catch {
              // Ignorer si déjà lié
            }
          }
        }

        const userName = session.user.firstName ? ` ${session.user.firstName}` : "";

        setIsNavigating(true);
        void showResult({
          variant: "brand",
          title: "Compte créé avec succès !",
          message:
            redirectPath === "/parametres/cabinet"
              ? `Bienvenue${userName} ! Votre compte est créé et relié à votre cabinet comptable.`
              : `Bienvenue${userName} ! Votre compte NEXERA ERP a été configuré avec succès.`,
          closeLabel: "Accéder à mon espace",
          autoCloseMs: 1800,
        });
        if (typeof window !== "undefined") {
          window.location.replace(redirectPath);
        } else {
          router.replace(redirectPath);
        }
        return redirectPath;
      } catch (err: unknown) {
        setIsNavigating(false);
        const message = extractAuthErrorMessage(
          err,
          "Impossible de créer le compte. Vérifiez les informations saisies.",
        );
        setError(message);
        void logAuthAudit({
          action: "register",
          email: data.email,
          status: "error",
          message,
          createdAt: Date.now(),
        }).catch(() => {});
        throw err;
      }
    },
    [clearError, queryClient, registerMutation, router, setError, setSessionReady, setUser, showResult],
  );

  return {
    user,
    isAuthenticated: Boolean(user),
    isLoading:
      loginMutation.isPending ||
      registerMutation.isPending ||
      isNavigating,
    error,
    login,
    register,
    logout,
    clearError,
  };
}