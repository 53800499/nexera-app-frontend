"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NexeraLogo } from "@/components/brand/NexeraLogo";
import { useSidebar } from "../context/SidebarContext";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { useAppNavigation } from "./navigation/useAppNavigation";
import { ChevronDownIcon, HorizontaLDots } from "../icons/index";
import type { ResolvedNavItem } from "./navigation/types";

const AppSidebar: React.FC = () => {
  const {
    isExpanded,
    isMobileOpen,
    isHovered,
    setIsHovered,
    openSubmenu,
    toggleSubmenu,
    openSubmenuFor,
    closeSubmenu,
  } = useSidebar();
  const pathname = usePathname();
  const isSessionReady = useAuthStore((state) => state.isSessionReady);
  const { mainItems, isCabinetWorkspace, isPlatformWorkspace } = useAppNavigation();
  const navItems = isSessionReady ? mainItems : [];
  const homeHref = isPlatformWorkspace
    ? "/platform/dashboard"
    : isCabinetWorkspace
      ? "/cabinet"
      : "/";

  const isPathActive = (path: string) => {
    if (path === "/platform/dashboard") return pathname === "/platform/dashboard";
    if (path === "/cabinet") return pathname === "/cabinet";
    if (path === "/") return pathname === "/";
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const isItemActive = (nav: ResolvedNavItem) => {
    if (nav.subItems?.length) {
      return nav.subItems.some((sub) => isPathActive(sub.path));
    }
    return isPathActive(nav.path);
  };

  useEffect(() => {
    const match = navItems.find((nav) =>
      nav.subItems?.some((sub) => isPathActive(sub.path)),
    );
    if (match) openSubmenuFor(match.name);
    else closeSubmenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, navItems.length]);

  const showLabels = isExpanded || isHovered || isMobileOpen;

  return (
    <aside
      className={`fixed top-0 left-0 z-50 mt-14 flex h-[calc(100vh-3.5rem)] flex-col border-r border-gray-200 border-l-4 border-l-brand-500 bg-white px-3.5 text-gray-900 transition-all duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 lg:mt-0 lg:h-screen
        ${isExpanded || isMobileOpen
          ? "w-[248px]"
          : isHovered
            ? "w-[248px]"
            : "w-[74px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`flex flex-col py-3.5 ${!isExpanded && !isHovered ? "lg:items-center" : "items-start"
          }`}
      >
        <Link href={homeHref} className="block">
          {showLabels ? (
            <NexeraLogo
              workspace={isPlatformWorkspace ? "platform" : undefined}
              showContext={isSessionReady}
            />
          ) : (
            <NexeraLogo
              workspace={isPlatformWorkspace ? "platform" : undefined}
              variant="compact"
              showContext={false}
            />
          )}
        </Link>
      </div>
      <div className="custom-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto pr-1 duration-300 ease-linear">
        <nav className="mb-4">
          <div className="flex flex-col gap-2">
            <div>
              <h2
                className={`mb-2 flex text-[11px] leading-[18px] text-gray-400 uppercase ${!isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                  }`}
              >
                {showLabels ? (isPlatformWorkspace ? "Supervision Globale" : "Menu") : <HorizontaLDots />}
              </h2>
              <ul className="flex flex-col gap-0.5">
                {navItems.map((nav) => {
                  const active = isItemActive(nav);
                  const hasSub = Boolean(nav.subItems?.length);
                  const isOpen = openSubmenu === nav.name;

                  if (hasSub) {
                    return (
                      <li key={nav.name}>
                        <button
                          type="button"
                          onClick={() => toggleSubmenu(nav.name)}
                          className={`menu-item group w-full ${active
                              ? "menu-item-active"
                              : "menu-item-inactive"
                            }`}
                        >
                          <span
                            className={
                              active
                                ? "menu-item-icon-active"
                                : "menu-item-icon-inactive"
                            }
                          >
                            {nav.icon}
                          </span>
                          {showLabels ? (
                            <>
                              <span className="menu-item-text flex-1 text-left">
                                {nav.name}
                              </span>
                              <ChevronDownIcon
                                className={`ml-auto size-5 transition-transform duration-200 ${isOpen
                                    ? "menu-item-arrow-active"
                                    : "menu-item-arrow-inactive"
                                  }`}
                              />
                            </>
                          ) : null}
                        </button>
                        {showLabels && isOpen ? (
                          <ul className="mt-1 space-y-1 pl-9">
                            {nav.subItems!.map((sub) => {
                              const subActive = isPathActive(sub.path);
                              return (
                                <li key={sub.path}>
                                  <Link
                                    href={sub.path}
                                    className={`menu-dropdown-item ${subActive
                                        ? "menu-dropdown-item-active"
                                        : "menu-dropdown-item-inactive"
                                      }`}
                                  >
                                    {sub.name}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        ) : null}
                      </li>
                    );
                  }

                  return (
                    <li key={nav.name}>
                      <Link
                        href={nav.path}
                        onClick={closeSubmenu}
                        className={`menu-item group ${active
                            ? "menu-item-active"
                            : "menu-item-inactive"
                          }`}
                      >
                        <span
                          className={
                            active
                              ? "menu-item-icon-active"
                              : "menu-item-icon-inactive"
                          }
                        >
                          {nav.icon}
                        </span>
                        {showLabels ? (
                          <div className="flex flex-1 items-center justify-between">
                            <span className="menu-item-text">{nav.name}</span>
                            {nav.badge ? (
                              <span className="ml-2 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/80 px-1.5 py-0.5 text-[9px] font-mono font-medium text-indigo-600 dark:text-indigo-300">
                                {nav.badge}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            {isPlatformWorkspace && (
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
                <Link
                  href="/"
                  className="menu-item group text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                >
                  <span className="menu-item-icon-inactive">
                    <ArrowLeft className="size-5" />
                  </span>
                  {showLabels ? (
                    <span className="menu-item-text">Retour à l'Espace ERP</span>
                  ) : null}
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
