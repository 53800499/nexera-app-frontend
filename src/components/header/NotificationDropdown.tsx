"use client";

import { Bell, ChevronDown } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { useNotificationContext } from "@/layout/navigation/useNotificationContext";
import type { ContextualNotificationTone } from "@/layout/navigation/contextualNotifications";

const TONE_STYLES: Record<
  ContextualNotificationTone,
  { dot: string; icon: string }
> = {
  info: {
    dot: "bg-brand-500",
    icon: "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400",
  },
  warning: {
    dot: "bg-amber-500",
    icon: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  },
  success: {
    dot: "bg-success-500",
    icon: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400",
  },
};

export default function NotificationDropdown() {
  const panel = useNotificationContext();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);

  useEffect(() => {
    setHasUnread(true);
    setIsOpen(false);
  }, [pathname]);

  if (!panel) return null;

  const hasItems = panel.items.length > 0;

  function toggleDropdown() {
    setIsOpen((prev) => !prev);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  function handleOpen() {
    toggleDropdown();
    setHasUnread(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`${panel.title} — ${panel.moduleLabel}`}
        className="dropdown-toggle relative flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        onClick={handleOpen}
      >
        {hasItems && hasUnread ? (
          <span className="absolute top-0.5 right-0 z-10 flex h-2 w-2 rounded-full bg-orange-400">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
          </span>
        ) : null}
        <Bell className="fill-current" size={20} aria-hidden="true" />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute -right-[240px] mt-[17px] flex h-auto max-h-[480px] w-[350px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark sm:w-[361px] lg:right-0"
      >
        <div className="mb-3 flex items-start justify-between border-b border-gray-100 pb-3 dark:border-gray-700">
          <div>
            <h5 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {panel.title}
            </h5>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Contexte : {panel.moduleLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleDropdown}
            aria-label="Fermer"
            className="dropdown-toggle text-gray-500 transition hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <ChevronDown className="fill-current" size={24} aria-hidden="true" />
          </button>
        </div>

        {hasItems ? (
          <ul className="custom-scrollbar flex max-h-[340px] flex-col overflow-y-auto">
            {panel.items.map((notification) => {
              const tone = notification.tone ?? "info";
              const styles = TONE_STYLES[tone];

              return (
                <li key={notification.id}>
                  <DropdownItem
                    onItemClick={closeDropdown}
                    href={notification.href}
                    className="flex gap-3 rounded-lg border-b border-gray-100 px-4.5 py-3 hover:bg-gray-100 dark:border-gray-800 dark:hover:bg-white/5"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${styles.icon}`}
                    >
                      {(notification.tag ?? "•").slice(0, 2).toUpperCase()}
                    </span>
                    <span className="block min-w-0">
                      <span className="mb-1 block text-theme-sm font-medium text-gray-800 dark:text-white/90">
                        {notification.title}
                      </span>
                      <span className="block text-theme-sm text-gray-500 dark:text-gray-400">
                        {notification.message}
                      </span>
                      {notification.tag ? (
                        <span className="mt-1.5 flex items-center gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${styles.dot}`}
                          />
                          <span>{notification.tag}</span>
                        </span>
                      ) : null}
                    </span>
                  </DropdownItem>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Aucune alerte
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Rien à signaler pour {panel.moduleLabel.toLowerCase()}.
            </p>
          </div>
        )}

        {panel.viewAllHref ? (
          <Link
            href={panel.viewAllHref}
            onClick={closeDropdown}
            className="mt-3 block rounded-lg border border-gray-300 bg-white px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
          >
            {panel.viewAllLabel ?? "Voir tout"}
          </Link>
        ) : null}
      </Dropdown>
    </div>
  );
}
