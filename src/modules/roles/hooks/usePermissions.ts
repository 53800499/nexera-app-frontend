"use client";

import { useQuery } from "@tanstack/react-query";
import { useQueryEnabled } from "@/shared/hooks/useQueryEnabled";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { permissionsApi } from "../services/permissionsApi.service";

export const PERMISSIONS_QUERY_KEY = ["permissions"] as const;

export function usePermissions() {
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryEnabled = useQueryEnabled(tenantId !== "anonymous");

  const permissionsQuery = useQuery({
    queryKey: ["permissions", tenantId] as const,
    queryFn: permissionsApi.list,
    enabled: queryEnabled,
    staleTime: 1000 * 60 * 30, // Référentiel quasi-statique (81 permissions) : cache 30 min isolé par tenant
  });

  return { permissionsQuery };
}
