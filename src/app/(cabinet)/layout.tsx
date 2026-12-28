"use client";

import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { RequireCabinetWorkspace } from "@/modules/cabinet";
import { ErrorBoundary } from "@/shared/components/feedback";
import { HelpDrawerProvider, ContextualHelpDrawer } from "@/modules/help-center";
import React from "react";

export default function CabinetLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
      ? "lg:ml-[248px]"
      : "lg:ml-[74px]";

  return (
    <RequireCabinetWorkspace>
      <HelpDrawerProvider>
        <div className="flex h-screen w-full overflow-hidden bg-gray-50/40 dark:bg-gray-950">
          <AppSidebar />
          <Backdrop />
          <div
            className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300 ease-in-out ${mainContentMargin}`}
          >
            <AppHeader />
            <main className="nexera-workspace-main flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
              <div className="mx-auto w-full max-w-[1680px] p-3 md:p-4">
                <ErrorBoundary>{children}</ErrorBoundary>
              </div>
            </main>
          </div>
        </div>
        <ContextualHelpDrawer />
      </HelpDrawerProvider>
    </RequireCabinetWorkspace>
  );
}
