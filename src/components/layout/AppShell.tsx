'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

const publicRoutes = ['/login'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, sidebarOpen, setIsOnline } = useAppStore();

  const isPublicRoute =
    pathname === '/' ||
    publicRoutes.some((route) => pathname?.startsWith(route));

  // Monitor online/offline status
  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    setIsOnline(navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline]);

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!currentUser && !isPublicRoute) {
      router.push('/login');
    }
  }, [currentUser, isPublicRoute, router]);

  // Public routes render without shell
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Show nothing while redirecting to login
  if (!currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <Header />
      <main
        className={cn(
          'pt-14 pb-20 transition-all duration-300 lg:pb-0',
          'lg:pl-[68px]',
          sidebarOpen && 'lg:pl-[260px]'
        )}
      >
        <div className="p-4 lg:p-6">{children}</div>
      </main>
      <MobileNav />
    </div>
  );
}
