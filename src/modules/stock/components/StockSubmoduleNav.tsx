"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Building2,
  ClipboardCheck,
  Package,
  Repeat,
} from "lucide-react";

const STOCK_NAV_ITEMS = [
  { href: "/stock/articles", label: "Articles", icon: Package },
  { href: "/stock/entrepots", label: "Entrepôts", icon: Building2 },
  { href: "/stock/mouvements", label: "Mouvements", icon: ArrowLeftRight },
  { href: "/stock/transferts", label: "Transferts", icon: Repeat },
  { href: "/stock/inventaires", label: "Inventaires", icon: ClipboardCheck },
  { href: "/stock/alertes", label: "Alertes", icon: AlertTriangle },
  { href: "/stock/valorisation", label: "Valorisation", icon: BarChart3 },
] as const;

export function StockSubmoduleNav() {
  const pathname = usePathname() || "";

  return (
    <nav
      aria-label="Navigation des sous-modules Stocks"
      className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-1.5 shadow-theme-xs dark:border-gray-800 dark:bg-gray-900"
    >
      {STOCK_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              isActive
                ? "bg-brand-500 text-white shadow-theme-xs"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
