"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AUTH_ROUTES } from "@/modules/auth/constants/routes";
import { tokenStorage } from "@/modules/auth/services/tokenStorage.service";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import { LoadingBlock } from "@/shared/components/feedback";

const CABINET_ALLOWED_ADMIN_PATHS = [
  "/utilisateurs",
  "/parametres",
  "/profile",
];

type Props = {
  children: React.ReactNode;
};

export function RequireEntrepriseWorkspace({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const isSessionReady = useAuthStore((state) => state.isSessionReady);
  const isSharedAdminPath = CABINET_ALLOWED_ADMIN_PATHS.some((path) =>
    pathname.startsWith(path),
  );

  useEffect(() => {
    if (!isSessionReady) return;
    if (!user) {
      tokenStorage.clearTokens();
      window.location.replace(AUTH_ROUTES.signIn);
      return;
    }
    if (
      user.workspace === WORKSPACE_TYPES.CABINET &&
      !isSharedAdminPath
    ) {
      router.replace("/cabinet");
      return;
    }
    if (
      user.workspace === WORKSPACE_TYPES.PLATFORM &&
      user.isSuperAdmin &&
      !isSharedAdminPath
    ) {
      router.replace("/platform/dashboard");
      return;
    }
    if (
      user.isSuperAdmin &&
      (!user.tenantId || user.tenantId === "platform") &&
      !isSharedAdminPath
    ) {
      router.replace("/platform/assistance");
      return;
    }
  }, [isSessionReady, isSharedAdminPath, router, user]);

  if (!isSessionReady) {
    return <LoadingBlock fullScreen label="Chargement..." />;
  }

  if (!user) {
    return <LoadingBlock fullScreen label="Redirection vers la connexion..." />;
  }

  if (user.workspace === WORKSPACE_TYPES.CABINET && !isSharedAdminPath) {
    return <LoadingBlock fullScreen label="Redirection vers l'espace cabinet..." />;
  }

  if (
    user.workspace === WORKSPACE_TYPES.PLATFORM &&
    user.isSuperAdmin &&
    !isSharedAdminPath
  ) {
    return <LoadingBlock fullScreen label="Redirection vers la console Super Admin..." />;
  }

  if (
    user.isSuperAdmin &&
    (!user.tenantId || user.tenantId === "platform") &&
    !isSharedAdminPath
  ) {
    return <LoadingBlock fullScreen label="Redirection vers l'assistance JIT (sélection d'entreprise requise)..." />;
  }

  return <>{children}</>;
}
