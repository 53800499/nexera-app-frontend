"use client";

import { ChevronDown, CircleUser, Info, LogOut, Settings, ShieldAlert } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getUserDisplayName, useAuth } from "@/modules/auth";
import { AUTH_QUERY_KEYS } from "@/modules/auth/constants/routes";
import { WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { tokenStorage } from "@/modules/auth/services/tokenStorage.service";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";

export default function UserDropdown() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const isPlatform = pathname ? pathname.startsWith("/platform") : false;
  const isCabinet =
    (pathname ? pathname.startsWith("/cabinet") : false) ||
    user?.workspace === WORKSPACE_TYPES.CABINET;
  const helpCenterHref = isPlatform
    ? "/platform/aide"
    : isCabinet
      ? "/cabinet/aide"
      : "/aide";

  function toggleDropdown(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  const displayName = user ? getUserDisplayName(user) : "Utilisateur";
  const isSuperAdminUser = Boolean(
    user?.isSuperAdmin || (user?.role && ["SUPER_ADMIN", "SUPERADMIN", "PLATFORM_ADMIN"].includes(user.role))
  );
  const hasRealTenant = Boolean(user?.tenantId && user.tenantId !== "platform");

  const handleSwitchWorkspace = (target: "platform" | "entreprise") => {
    closeDropdown();
    if (!user) return;

    if (target === "entreprise") {
      if (!hasRealTenant) {
        window.location.assign("/platform/assistance?from=entreprise");
        return;
      }
      const nextWorkspace =
        user.tenantType === "cabinet"
          ? WORKSPACE_TYPES.CABINET
          : WORKSPACE_TYPES.ENTREPRISE;
      const updatedUser = { ...user, workspace: nextWorkspace };
      tokenStorage.setStoredUser(updatedUser);
      useAuthStore.getState().setUser(updatedUser);
      queryClient.setQueryData(AUTH_QUERY_KEYS.currentUser, (prev: any) =>
        prev ? { ...prev, user: updatedUser } : prev,
      );
      // Navigation complète pour réinitialiser proprement les layouts/contexts et éviter React #185
      window.location.assign(nextWorkspace === WORKSPACE_TYPES.CABINET ? "/cabinet" : "/");
      return;
    }

    if (target === "platform") {
      const updatedUser = { ...user, workspace: WORKSPACE_TYPES.PLATFORM };
      tokenStorage.setStoredUser(updatedUser);
      useAuthStore.getState().setUser(updatedUser);
      queryClient.setQueryData(AUTH_QUERY_KEYS.currentUser, (prev: any) =>
        prev ? { ...prev, user: updatedUser } : prev,
      );
      window.location.assign("/platform/dashboard");
    }
  };

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dark:text-gray-400 dropdown-toggle"
      >
        <span className="mr-2 overflow-hidden rounded-full h-9 w-9">
          <Image
            width={36}
            height={36}
            src="/images/user/owner1.jpg"
            alt="User"
          />
        </span>

        <span className="block mr-1 font-medium text-theme-sm">{displayName}</span>

        <ChevronDown
          className={`stroke-gray-500 dark:stroke-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          size={18}
          aria-hidden="true"
        />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark"
      >
        <div>
          <span className="block font-medium text-gray-700 text-theme-sm dark:text-gray-400">
            {displayName}
          </span>
          <span className="mt-0.5 block text-theme-xs text-gray-500 dark:text-gray-400">
            {user?.email ?? ""}
          </span>
          {user?.lastLoginIp && (
            <span className="mt-1 inline-flex items-center gap-1 rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-600 dark:bg-gray-800 dark:text-gray-400">
              IP : {user.lastLoginIp}
            </span>
          )}
        </div>

        <ul className="flex flex-col gap-1 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
          {isSuperAdminUser && (
            <li>
              <DropdownItem
                tag="button"
                onClick={() => handleSwitchWorkspace(isPlatform ? "entreprise" : "platform")}
                className={`flex items-center gap-3 px-3 py-2 font-medium rounded-lg group text-theme-sm transition-colors ${
                  isPlatform
                    ? "text-brand-700 bg-brand-50/70 hover:bg-brand-100 dark:text-brand-300 dark:bg-brand-950/30 dark:hover:bg-brand-950/50"
                    : "text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950/30 dark:hover:bg-indigo-950/50"
                }`}
              >
                <ShieldAlert className={isPlatform ? "text-brand-600 dark:text-brand-400" : "text-indigo-600 dark:text-indigo-400"} size={20} aria-hidden="true" />
                {isPlatform
                  ? (hasRealTenant ? "Basculer vers l'Espace Entreprise" : "Accéder à une Entreprise (Support JIT)")
                  : "Console Super Administrateur"}
              </DropdownItem>
            </li>
          )}
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              href="/profile"
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <CircleUser className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300" size={24} aria-hidden="true" />
              Mon profil
            </DropdownItem>
          </li>
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              href="/parametres"
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <Settings className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300" size={24} aria-hidden="true" />
              Paramètres du compte
            </DropdownItem>
          </li>
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              href={helpCenterHref}
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <Info className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300" size={24} aria-hidden="true" />
              Centre d&apos;Aide &amp; Guides
            </DropdownItem>
          </li>
        </ul>
        <button
          type="button"
          onClick={() => {
            closeDropdown();
            void logout();
          }}
          className="flex items-center gap-3 px-3 py-2 mt-3 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300 w-full"
        >
          <LogOut className="fill-gray-500 group-hover:fill-gray-700 dark:group-hover:fill-gray-300" size={24} aria-hidden="true" />
          Déconnexion
        </button>
      </Dropdown>
    </div>
  );
}
