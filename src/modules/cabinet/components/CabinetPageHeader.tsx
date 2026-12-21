"use client";

import React from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { useHelpDrawer } from "@/modules/help-center";
import { CircleHelp, Info } from "lucide-react";

interface CabinetPageHeaderProps {
  pageTitle: string;
  heading: string;
  description: string;
  guidance?: string;
  icon: React.ReactNode;
  actions?: React.ReactNode;
}

/**
 * En-tête homogène de l'Espace Cabinet d'Expertise Comptable.
 * Applique les critères ergonomiques de Guidage (incitation, orientation, aide en 1 clic)
 * et d'Homogénéité sur l'ensemble des écrans /cabinet/*.
 */
export function CabinetPageHeader({
  pageTitle,
  heading,
  description,
  guidance,
  icon,
  actions,
}: CabinetPageHeaderProps) {
  const { openHelp } = useHelpDrawer();

  return (
    <div className="space-y-4 print:hidden">
      <PageBreadcrumb pageTitle={pageTitle} />

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              {icon}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-snug">
                {heading}
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
            <Button
              size="sm"
              variant="outline"
              onClick={() => openHelp()}
              startIcon={<CircleHelp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
            >
              Guide
            </Button>
          </div>
        </div>

        {guidance && (
          <div className="flex items-start gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-3.5 py-2.5 text-xs text-indigo-900 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
            <span className="leading-relaxed">{guidance}</span>
          </div>
        )}
      </div>
    </div>
  );
}
