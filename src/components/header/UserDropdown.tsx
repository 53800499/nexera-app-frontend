"use client";

import { ChevronDown, CircleUser, Info, LogOut, Settings, ShieldAlert } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import React, { useState } from "react";
import { getUserDisplayName, useAuth } from "@/modules/auth";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const isPlatform = pathname ? pathname.startsWith("/platform") : false;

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

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dark:text-gray-400 dropdown-toggle"
      >
        <span className="mr-3 overflow-hidden rounded-full h-11 w-11">
          <Image
            width={44}
            height={44}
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
        </div>

        <ul className="flex flex-col gap-1 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
          {isSuperAdminUser && (
            <li>
              <DropdownItem
                onItemClick={closeDropdown}
                tag="a"
                href={isPlatform ? "/" : "/platform/dashboard"}
                className="flex items-center gap-3 px-3 py-2 font-medium text-emerald-700 bg-emerald-50/70 rounded-lg group text-theme-sm hover:bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50"
              >
                <ShieldAlert className="text-emerald-600 dark:text-emerald-400" size={20} aria-hidden="true" />
                {isPlatform ? "Retour à l'Espace ERP" : "Console Super Admin"}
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
          <li>Cockpit de Pilotage Général NEXERA
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              href="/aide"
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
