"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useAuthUser } from "@/modules/auth/hooks/useAuthUser";
import { WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import {
  CABINET_NAV_CONFIG,
  getCabinetNavPermissions,
} from "./cabinetNav.config";
import {
  PLATFORM_NAV_CONFIG,
  getPlatformNavPermissions,
} from "./platformNav.config";
import { MAIN_NAV_CONFIG } from "./nav.config";
import { NAV_ICONS } from "./navIcons";
import type { ResolvedNavItem } from "./types";
import { useNavPermissions } from "./useNavPermissions";

export function useAppNavigation() {
  const pathname = usePathname();
  const user = useAuthUser();
  const permissions = useNavPermissions();
  const isCabinetWorkspace = user?.workspace === WORKSPACE_TYPES.CABINET;
  const isPlatformWorkspace =
    (pathname ? pathname.startsWith("/platform") : false) ||
    user?.workspace === WORKSPACE_TYPES.PLATFORM;

  const cabinetPermissions = useMemo(
    () => getCabinetNavPermissions(user),
    [user],
  );

  const platformPermissions = useMemo(
    () => getPlatformNavPermissions(user),
    [user],
  );

  const mainItems = useMemo(() => {
    const items: ResolvedNavItem[] = [];

    if (isPlatformWorkspace) {
      for (const nav of PLATFORM_NAV_CONFIG) {
        if (!nav || !nav.canAccess || !nav.canAccess(platformPermissions)) continue;
        items.push({
          name: nav.name,
          icon: NAV_ICONS[nav.iconKey],
          path: nav.path,
          badge: nav.badge,
          subItems: nav.subItems
            ?.filter((sub) =>
              sub?.canAccess ? sub.canAccess(platformPermissions) : true,
            )
            .map((sub) => ({ name: sub.name, path: sub.path })),
        });
      }
      return items;
    }

    if (isCabinetWorkspace) {
      for (const nav of CABINET_NAV_CONFIG) {
        if (!nav || !nav.canAccess || !nav.canAccess(cabinetPermissions)) continue;
        items.push({
          name: nav.name,
          icon: NAV_ICONS[nav.iconKey],
          path: nav.path,
          badge: nav.badge,
          subItems: nav.subItems
            ?.filter((sub) =>
              sub?.canAccess ? sub.canAccess(cabinetPermissions) : true,
            )
            .map((sub) => ({ name: sub.name, path: sub.path })),
        });
      }
      return items;
    }

    for (const nav of MAIN_NAV_CONFIG) {
      if (!nav || !nav.canAccess || !nav.canAccess(permissions)) continue;
      items.push({
        name: nav.name,
        icon: NAV_ICONS[nav.iconKey],
        path: nav.path,
        badge: nav.badge,
        subItems: nav.subItems
          ?.filter((sub) =>
            sub.canAccess ? sub.canAccess(permissions) : true,
          )
          .map((sub) => ({ name: sub.name, path: sub.path })),
      });
    }

    return items;
  }, [
    cabinetPermissions,
    isCabinetWorkspace,
    isPlatformWorkspace,
    permissions,
    platformPermissions,
  ]);

  return { mainItems, permissions, isCabinetWorkspace, isPlatformWorkspace };
}
