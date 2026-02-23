'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { processSyncQueue } from '@/lib/db/sync';

export function useOnlineStatus() {
  const { isOnline, setIsOnline } = useAppStore();

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Trigger sync when coming back online
      processSyncQueue();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Set initial state
    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline]);

  return isOnline;
}
