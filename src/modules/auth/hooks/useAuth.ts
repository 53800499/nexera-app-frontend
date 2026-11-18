"use client";

import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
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

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isClient = useIsClient();
  const { showResult } = useActionFeedback();
  const user = useAuthStore((s) => s.user);
  const error = useAuthStore((s) => s.error);
  const setUser = useAuthStore((s) => s.setUser);
  const setError = useAuthStore((s) => s.setError);
  const setSessionReady = useAuthStore((s) => s.setSessionReady);
  const isSessionReady = useAuthStore((s) => s.isSessionReady);
  const clearError = useAuthStore((s) => s.clearError);

  useEffect(() => {
    const storedUser = tokenStorage.getStoredUser();
    const accessToken = tokenStorage.getAccessToken();
    if (storedUser && accessToken && !useAuthStore.getState().user) {
      setUser(storedUser);
    }
  }, [setUser]);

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
      setSessionReady(false);
      return;
    }

    if (sessionQuery.data?.user) {
      setUser(sessionQuery.data.user);
    } else if (sessionQuery.isSuccess && !sessionQuery.data) {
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

    window.location.assign(AUTH_ROUTES.signIn);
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
        setUser(session.user);
        setSessionReady(true);
        await logAuthAudit({
          action: "login",
          email: credentials.email,
          status: "success",
          createdAt: Date.now(),
        });
        const redirectPath = authApi.getRedirectPath(session, targetSpace);
        const userName = session.user.firstName ? ` ${session.user.firstName}` : "";
        const isPlatformRedirect = redirectPath.startsWith("/platform");

        await showResult({
          variant: isPlatformRedirect ? "brand" : "brand",
          title: "Connexion réussie !",
          message: isPlatformRedirect
            ? `Bienvenue${userName} ! Redirection vers la Console Super Administrateur...`
            : `Ravi de vous revoir${userName} ! Redirection vers votre espace de travail...`,
          closeLabel: isPlatformRedirect ? "Accéder au Control Plane" : "Accéder au tableau de bord",
          autoCloseMs: 2000,
        });
        window.location.assign(redirectPath);
        return redirectPath;
      } catch (err: any) {
        let message = "Impossible de se connecter. Vérifiez vos identifiants et réessayez.";
        if (err instanceof OfflineError) {
          message = "Serveur ou réseau indisponible : vérifiez votre connexion Internet ou réessayez dans quelques instants.";
        } else if (err instanceof AppError) {
          message = err.message;
        } else if (err?.message && typeof err.message === "string") {
          const lower = err.message.toLowerCase();
          if (lower.includes("fetch") || lower.includes("network") || lower.includes("connexion")) {
            message = "Le serveur Nexera est momentanément inaccessible. Vérifiez votre connexion ou réessayez dans quelques instants.";
          } else {
            message = err.message;
          }
        }
        setError(message);
        await logAuthAudit({
          action: "login",
          email: credentials.email,
          status: "error",
          message,
          createdAt: Date.now(),
        });
        throw err;
      }
    },
    [clearError, loginMutation, setError, setSessionReady, setUser, showResult],
  );

  const register = useCallback(
    async (data: RegisterDirigeantData) => {
      clearError();
      try {
        const session = await registerMutation.mutateAsync(data);
        setUser(session.user);
        setSessionReady(true);
        await logAuthAudit({
          action: "register",
          email: data.email,
          status: "success",
          createdAt: Date.now(),
        });
        const redirectPath = authApi.getRedirectPath(session);
        const userName = session.user.firstName ? ` ${session.user.firstName}` : "";
        await showResult({
          variant: "brand",
          title: "Compte créé avec succès !",
          message: `Bienvenue${userName} ! Votre compte NEXERA ERP a été configuré avec succès.`,
          closeLabel: "Accéder à mon espace",
          autoCloseMs: 2500,
        });
        window.location.assign(redirectPath);
        return redirectPath;
      } catch (err: any) {
        let message = "Impossible de créer le compte. Vérifiez les informations saisies.";
        if (err instanceof OfflineError) {
          message = "Serveur ou réseau indisponible : vérifiez votre connexion Internet ou réessayez dans quelques instants.";
        } else if (err instanceof AppError) {
          message = err.message;
        } else if (err?.message && typeof err.message === "string") {
          const lower = err.message.toLowerCase();
          if (lower.includes("fetch") || lower.includes("network") || lower.includes("connexion")) {
            message = "Le serveur Nexera est momentanément inaccessible. Vérifiez votre connexion ou réessayez dans quelques instants.";
          } else {
            message = err.message;
          }
        }
        setError(message);
        await logAuthAudit({
          action: "register",
          email: data.email,
          status: "error",
          message,
          createdAt: Date.now(),
        });
        throw err;
      }
    },
    [clearError, registerMutation, setError, setSessionReady, setUser, showResult],
  );

  return {
    user,
    isAuthenticated: Boolean(user),
    isLoading:
      (isClient && (sessionQuery.isPending || !isSessionReady)) ||
      loginMutation.isPending ||
      registerMutation.isPending,
    error,
    login,
    register,
    logout,
    clearError,
  };
}