'use client';

import { usePathname } from 'next/navigation';
import { Wifi, WifiOff, RefreshCw, Globe, User, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/orders': 'Daftar Pesanan',
  '/orders/new': 'Pesanan Baru',
  '/customers': 'Pelanggan',
  '/services': 'Layanan',
  '/employees': 'Karyawan',
  '/reports': 'Laporan',
  '/expenses': 'Pengeluaran',
  '/promos': 'Promo & Voucher',
  '/settings': 'Pengaturan',
};

export function Header() {
  const {
    currentUser,
    isOnline,
    isSyncing,
    pendingSyncCount,
    locale,
    setLocale,
    sidebarOpen,
    setCurrentUser,
  } = useAppStore();

  const pathname = usePathname();

  const pageTitle = pageTitles[pathname] || 'LaundryPOS';

  const toggleLocale = () => {
    setLocale(locale === 'id' ? 'en' : 'id');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    window.location.href = '/login';
  };

  const roleLabels: Record<string, string> = {
    owner: 'Pemilik',
    cashier: 'Kasir',
    worker: 'Pekerja',
  };

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 flex h-14 items-center gap-3 border-b bg-card px-4 transition-all duration-300',
        'left-0 lg:left-[68px]',
        sidebarOpen && 'lg:left-[260px]'
      )}
    >
      {/* Page title */}
      <h1 className="text-lg font-semibold">{pageTitle}</h1>

      <div className="flex-1" />

      {/* Status indicators */}
      <div className="flex items-center gap-2">
        {/* Sync status */}
        {isSyncing && (
          <RefreshCw className="h-4 w-4 animate-spin text-primary" />
        )}
        {pendingSyncCount > 0 && !isSyncing && (
          <Badge variant="warning" className="text-xs">
            {pendingSyncCount}
          </Badge>
        )}

        {/* Online/Offline */}
        <Badge
          variant={isOnline ? 'success' : 'destructive'}
          className="hidden sm:inline-flex"
        >
          {isOnline ? (
            <>
              <Wifi className="mr-1 h-3 w-3" />
              Online
            </>
          ) : (
            <>
              <WifiOff className="mr-1 h-3 w-3" />
              Offline
            </>
          )}
        </Badge>

        {/* Mobile online indicator */}
        <span className="sm:hidden">
          {isOnline ? (
            <Wifi className="h-4 w-4 text-green-500" />
          ) : (
            <WifiOff className="h-4 w-4 text-red-500" />
          )}
        </span>

        {/* Language toggle */}
        <button
          onClick={toggleLocale}
          className="flex h-9 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors hover:bg-accent"
          title="Toggle language"
        >
          <Globe className="h-3.5 w-3.5" />
          {locale.toUpperCase()}
        </button>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-9 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-accent">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium leading-tight">
                {currentUser?.name || 'User'}
              </p>
              <p className="text-xs text-muted-foreground">
                {currentUser?.role
                  ? roleLabels[currentUser.role] || currentUser.role
                  : ''}
              </p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <div>
                <p className="font-medium">{currentUser?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {currentUser?.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => (window.location.href = '/settings')}>
              <User className="mr-2 h-4 w-4" />
              Pengaturan
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
