'use client';

import { useEffect } from 'react';
import { ThemeProvider } from 'next-themes';
import { ToastProvider } from '@/components/ui/toast';
import { AppShell } from '@/components/layout/AppShell';
import { initializeDatabase } from '@/lib/db/offline';
import { getSettings } from '@/lib/db/operations';
import { useAppStore } from '@/lib/store';

function DatabaseInitializer({ children }: { children: React.ReactNode }) {
  const { setSettings } = useAppStore();

  useEffect(() => {
    async function init() {
      await initializeDatabase();

      const settings = await getSettings();
      if (settings) {
        setSettings(settings);
      }
    }

    init();
  }, [setSettings]);

  return <>{children}</>;
}

function ServiceWorkerRegistrar({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.error('SW registration failed:', err);
      });
    }
  }, []);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <ToastProvider>
        <DatabaseInitializer>
          <ServiceWorkerRegistrar>
            <AppShell>{children}</AppShell>
          </ServiceWorkerRegistrar>
        </DatabaseInitializer>
      </ToastProvider>
    </ThemeProvider>
  );
}
