"use client";

import { useAuthStore } from "@/modules/auth/store/authStore";
import { WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Props = {
  children: React.ReactNode;
};

export function WorkspaceTheme({ children }: Props) {
  const user = useAuthStore((state) => state.user);
  const pathname = usePathname();

  useEffect(() => {
    if (pathname && pathname.startsWith("/platform")) {
      document.documentElement.setAttribute("data-workspace", "platform");
      return;
    }

    if (!user) {
      document.documentElement.removeAttribute("data-workspace");
      return;
    }

    const workspace =
      user.workspace === WORKSPACE_TYPES.PLATFORM
        ? "platform"
        : user.workspace === WORKSPACE_TYPES.CABINET
          ? "cabinet"
          : "entreprise";
    document.documentElement.setAttribute("data-workspace", workspace);
  }, [user, pathname]);

  return children;
}
