"use client";

import { ChevronDown, CircleHelp, Menu, MoreHorizontal, Search } from "lucide-react";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { CrmSyncStatusBadge } from "@/modules/crm/offline";
import NotificationDropdown from "@/components/header/NotificationDropdown";
import UserDropdown from "@/components/header/UserDropdown";
import { QuotationsSyncStatusBadge } from "@/modules/devis/offline/components/QuotationsSyncStatusBadge";
import { OrdersSyncStatusBadge } from "@/modules/commandes/offline/components/OrdersSyncStatusBadge";
import { InvoicesSyncStatusBadge } from "@/modules/factures/offline/components/InvoicesSyncStatusBadge";
import { useSidebar } from "@/context/SidebarContext";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { WORKSPACE_TYPES } from "@/modules/auth/types/user.types";
import { NexeraLogo } from "@/components/brand/NexeraLogo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { WorkspaceContextBanners } from "./WorkspaceContextBanners";
import { GlobalSearchModal } from "@/modules/search";
import { useHelpDrawer } from "@/modules/help-center";

const AppHeader: React.FC = () => {
  const [isApplicationMenuOpen, setApplicationMenuOpen] = useState(false);
  const [isSearchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const isPlatformWorkspace =
    (pathname ? pathname.startsWith("/platform") : false) ||
    user?.workspace === WORKSPACE_TYPES.PLATFORM;
  const isCabinetWorkspace = user?.workspace === WORKSPACE_TYPES.CABINET;
  const homeHref = isPlatformWorkspace
    ? "/platform/dashboard"
    : isCabinetWorkspace
      ? "/cabinet"
      : "/";
  const { toggleHelp, isOpen: isHelpOpen } = useHelpDrawer();

  const { isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();

  const handleToggle = () => {
    if (window.innerWidth >= 1024) {
      toggleSidebar();
    } else {
      toggleMobileSidebar();
    }
  };

  const toggleApplicationMenu = () => {
    setApplicationMenuOpen(!isApplicationMenuOpen);
  };
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        setSearchModalOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 flex w-full flex-col border-gray-200 bg-white lg:border-b dark:border-gray-800 dark:bg-gray-900">
      <WorkspaceContextBanners />
      <div className="flex grow flex-col items-center justify-between lg:flex-row lg:px-4">
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-3 py-2 sm:gap-3 lg:border-b-0 lg:px-0 lg:py-2 dark:border-gray-800">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 lg:flex lg:h-9 lg:w-9 dark:border-gray-800 dark:text-gray-400"
              onClick={handleToggle}
              aria-label="Basculer le menu"
            >
              {isMobileOpen ? (
                <ChevronDown size={24} aria-hidden="true" />
              ) : (
                <Menu size={16} aria-hidden="true" />
              )}
            </button>

            <Link href={homeHref} className="shrink-0 lg:hidden">
              <NexeraLogo
                workspace={isPlatformWorkspace ? "platform" : undefined}
                showContext
              />
            </Link>

          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Rechercher dans tout le système"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleApplicationMenu}
              aria-label="Ouvrir le menu d'applications"
              className="z-99999 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <MoreHorizontal size={24} aria-hidden="true" />
            </button>
          </div>

          <div className="hidden lg:block">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="shadow-theme-xs group relative flex h-9 w-full items-center justify-between rounded-lg border border-gray-200 bg-transparent py-1.5 pr-2.5 pl-9 text-left text-xs text-gray-400 transition-colors hover:border-brand-300 hover:text-gray-600 xl:w-[320px] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-brand-800 dark:hover:text-gray-200"
            >
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400 group-hover:text-brand-500 dark:text-gray-500 dark:group-hover:text-brand-400">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate pr-2">Rechercher dans tout le système...</span>
              <kbd className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] text-gray-500 shadow-xs dark:border-gray-800 dark:bg-white/[0.05] dark:text-gray-400">
                <span>⌘</span>
                <span>K</span>
              </kbd>
            </button>
          </div>
        </div>

        <div
          className={`${isApplicationMenuOpen ? "flex" : "hidden"
            } w-full items-center justify-between gap-3 px-4 py-2.5 shadow-theme-md lg:flex lg:justify-end lg:px-0 lg:py-0 lg:shadow-none`}
        >

          <div className="flex items-center gap-2 2xsm:gap-3">
            {!isCabinetWorkspace && !isPlatformWorkspace ? (
              <>
                <CrmSyncStatusBadge />
                <QuotationsSyncStatusBadge />
                <OrdersSyncStatusBadge />
                <InvoicesSyncStatusBadge />
              </>
            ) : null}
            <ThemeToggleButton />
            <NotificationDropdown />
            <button
              type="button"
              onClick={toggleHelp}
              title="Centre d'aide et assistance contextuelle (Écran actuel)"
              aria-label="Centre d'aide et assistance contextuelle"
              aria-expanded={isHelpOpen}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${isHelpOpen
                  ? "border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-300 shadow-sm"
                  : "border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                }`}
            >
              <CircleHelp className="h-5 w-5" strokeWidth="2" aria-hidden="true" />
            </button>
          </div>
          <UserDropdown />
        </div>
      </div>

      <GlobalSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => {
          setSearchModalOpen(false);
          setSearchQuery("");
        }}
        initialQuery={searchQuery}
      />
    </header>
  );
};

export default AppHeader;
