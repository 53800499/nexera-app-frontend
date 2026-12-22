import type { NavItemConfig } from "./types";
import type { AuthUser } from "@/modules/auth/types/auth.types";

export type PlatformNavPermissions = {
  isSuperAdmin: boolean;
};

export function getPlatformNavPermissions(
  user: AuthUser | null | undefined,
): PlatformNavPermissions {
  const isSuperAdmin = Boolean(
    user?.isSuperAdmin ||
      (user?.role && ["SUPER_ADMIN", "SUPERADMIN", "PLATFORM_ADMIN"].includes(user.role))
  );
  return { isSuperAdmin };
}

export const PLATFORM_NAV_CONFIG: NavItemConfig<PlatformNavPermissions>[] = [
  {
    id: "platform-dashboard",
    name: "Tableau de bord",
    iconKey: "grid",
    path: "/platform/dashboard",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-tenants",
    name: "Entreprises (Tenants)",
    iconKey: "building",
    path: "/platform/tenants",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-users",
    name: "Utilisateurs Globaux",
    iconKey: "user",
    path: "/platform/users",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-assistance",
    name: "Assistance Contrôlée",
    iconKey: "shield",
    path: "/platform/assistance",
    badge: "JIT",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-audit",
    name: "Journal d’Audit",
    iconKey: "docs",
    badge: "Append-Only",
    path: "/platform/audit",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-monitoring",
    name: "Santé & Incidents",
    iconKey: "activity",
    path: "/platform/monitoring",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-fonctionnalites",
    name: "Fonctionnalités (E2E)",
    iconKey: "task",
    badge: "V2.2",
    path: "/platform/fonctionnalites",
    canAccess: (p) => p.isSuperAdmin,
  },
  {
    id: "platform-aide",
    name: "Centre d'Aide",
    iconKey: "docs",
    path: "/platform/aide",
    canAccess: (p) => p.isSuperAdmin,
  },
];

