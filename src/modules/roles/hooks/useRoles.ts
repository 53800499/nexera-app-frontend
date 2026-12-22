"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useQueryEnabled } from "@/shared/hooks/useQueryEnabled";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { rolesApi } from "../services/rolesApi.service";
import type { CreateRolePayload, UpdateRolePayload } from "../types/role.types";

export const ROLES_QUERY_KEY = ["roles"] as const;
export const rolesTenantKey = (tenantId: string) => ["roles", tenantId] as const;
export const roleDetailKey = (tenantId: string, id: string) =>
  ["roles", tenantId, id] as const;

export function useRoles() {
  const queryClient = useQueryClient();
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryEnabled = useQueryEnabled(tenantId !== "anonymous");
  const listKey = rolesTenantKey(tenantId);

  const rolesQuery = useQuery({
    queryKey: listKey,
    queryFn: rolesApi.list,
    enabled: queryEnabled,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateRolePayload) => rolesApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listKey });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRolePayload }) =>
      rolesApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: listKey });
      queryClient.invalidateQueries({ queryKey: roleDetailKey(tenantId, variables.id) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rolesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listKey });
    },
  });

  const togglePermissionMutation = useMutation({
    mutationFn: ({
      roleId,
      permissionId,
      enabled,
    }: {
      roleId: string;
      permissionId: string;
      enabled: boolean;
    }) =>
      enabled
        ? rolesApi.addPermission(roleId, permissionId)
        : rolesApi.removePermission(roleId, permissionId),
    onMutate: async ({ roleId, permissionId, enabled }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previousRoles = queryClient.getQueryData<any[]>(listKey);
      if (Array.isArray(previousRoles)) {
        queryClient.setQueryData(
          listKey,
          previousRoles.map((r) => {
            if (r.id !== roleId) return r;
            const currentLinks = Array.isArray(r.permissions) ? r.permissions : [];
            const nextLinks = enabled
              ? currentLinks.some((l: any) => l.permissionId === permissionId)
                ? currentLinks
                : [...currentLinks, { roleId, permissionId }]
              : currentLinks.filter((l: any) => l.permissionId !== permissionId);
            return { ...r, permissions: nextLinks };
          }),
        );
      }
      return { previousRoles };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousRoles) {
        queryClient.setQueryData(listKey, context.previousRoles);
      }
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: listKey });
      queryClient.invalidateQueries({ queryKey: roleDetailKey(tenantId, variables.roleId) });
    },
  });

  return {
    rolesQuery,
    createMutation,
    updateMutation,
    deleteMutation,
    togglePermissionMutation,
  };
}

export function useRole(id: string) {
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryEnabled = useQueryEnabled(Boolean(id) && tenantId !== "anonymous");

  return useQuery({
    queryKey: roleDetailKey(tenantId, id),
    queryFn: () => rolesApi.byId(id),
    enabled: queryEnabled,
  });
}
