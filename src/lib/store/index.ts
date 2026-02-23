import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Locale, AppSettings } from '@/types';

interface AppStore {
  // Auth
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;

  // Locale
  locale: Locale;
  setLocale: (locale: Locale) => void;

  // Theme
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;

  // Online status
  isOnline: boolean;
  setIsOnline: (status: boolean) => void;

  // Sync
  isSyncing: boolean;
  setIsSyncing: (status: boolean) => void;
  pendingSyncCount: number;
  setPendingSyncCount: (count: number) => void;

  // Settings
  settings: AppSettings | null;
  setSettings: (settings: AppSettings) => void;

  // Sidebar
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // Auth
      currentUser: null,
      setCurrentUser: (user) => set({ currentUser: user }),

      // Locale
      locale: 'id',
      setLocale: (locale) => set({ locale }),

      // Theme
      theme: 'light',
      setTheme: (theme) => set({ theme }),

      // Online
      isOnline: true,
      setIsOnline: (isOnline) => set({ isOnline }),

      // Sync
      isSyncing: false,
      setIsSyncing: (isSyncing) => set({ isSyncing }),
      pendingSyncCount: 0,
      setPendingSyncCount: (pendingSyncCount) => set({ pendingSyncCount }),

      // Settings
      settings: null,
      setSettings: (settings) => set({ settings }),

      // Sidebar
      sidebarOpen: false,
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    }),
    {
      name: 'laundry-pos-store',
      partialize: (state) => ({
        locale: state.locale,
        theme: state.theme,
        currentUser: state.currentUser,
      }),
    }
  )
);
