'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSidebar } from '@/context/SidebarContext';
import AppHeader from '@/layout/AppHeader';
import AppSidebar from '@/layout/AppSidebar';
import Backdrop from '@/layout/Backdrop';
import {
  ErrorBoundary,
  LoadingBlock,
  useActionFeedbackStore,
} from '@/shared/components/feedback';
import { HelpDrawerProvider, ContextualHelpDrawer } from '@/modules/help-center';
import { useAuthStore } from '@/modules/auth/store/authStore';
import { tokenStorage } from '@/modules/auth/services/tokenStorage.service';
import { useAuthUser } from '@/modules/auth/hooks/useAuthUser';

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname?.startsWith('/platform/login');
  const user = useAuthUser();
  const isSessionReady = useAuthStore((s) => s.isSessionReady);
  const isRedirecting = useActionFeedbackStore((s) => s.isRedirecting);
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  const isSuperAdmin = Boolean(
    user?.isSuperAdmin ||
      (user?.role && ['SUPER_ADMIN', 'SUPERADMIN', 'PLATFORM_ADMIN'].includes(user.role))
  );

  useEffect(() => {
    if (!isSessionReady) return;
    if (isLoginPage) {
      if (user && isSuperAdmin && !isRedirecting) {
        router.replace('/platform/dashboard');
      }
      return;
    }
    if (!user) {
      tokenStorage.clearTokens();
      window.location.replace('/platform/login');
      return;
    }
    if (!isSuperAdmin) {
      router.push('/');
    }
  }, [isSessionReady, user, isSuperAdmin, isLoginPage, isRedirecting, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!isSessionReady) {
    return <LoadingBlock fullScreen label="Vérification des droits d'accès Super Admin..." />;
  }

  if (!user || !isSuperAdmin) {
    return <LoadingBlock fullScreen label="Redirection vers l'espace autorisé..." />;
  }

  const mainContentMargin = isMobileOpen
    ? 'ml-0'
    : isExpanded || isHovered
      ? 'lg:ml-[248px]'
      : 'lg:ml-[74px]';

  return (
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
  );
}
