'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Users,
  MoreHorizontal,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  Shirt,
  UserCog,
  BarChart3,
  Wallet,
  Tag,
  Settings,
  LogOut,
  WashingMachine,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Separator } from '@/components/ui/separator';

interface MobileNavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const mainNavItems: MobileNavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Baru', href: '/orders/new', icon: PlusCircle },
  { label: 'Pesanan', href: '/orders', icon: ClipboardList },
  { label: 'Pelanggan', href: '/customers', icon: Users },
];

const moreNavItems: MobileNavItem[] = [
  { label: 'Layanan', href: '/services', icon: Shirt },
  { label: 'Karyawan', href: '/employees', icon: UserCog },
  { label: 'Laporan', href: '/reports', icon: BarChart3 },
  { label: 'Pengeluaran', href: '/expenses', icon: Wallet },
  { label: 'Promo', href: '/promos', icon: Tag },
  { label: 'Pengaturan', href: '/settings', icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { setCurrentUser } = useAppStore();

  const handleLogout = () => {
    setCurrentUser(null);
    window.location.href = '/login';
  };

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t bg-card lg:hidden">
        {mainNavItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && item.href !== '/orders/new' && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-xs transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          onClick={() => setMenuOpen(true)}
          className={cn(
            'flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-xs transition-colors',
            menuOpen
              ? 'text-primary'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Full menu sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" onClose={() => setMenuOpen(false)} className="rounded-t-2xl pb-8">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <WashingMachine className="h-5 w-5 text-primary" />
              LaundryPOS
            </SheetTitle>
          </SheetHeader>
          <nav className="mt-4">
            <ul className="space-y-1">
              {moreNavItems.map((item) => {
                const isActive = pathname?.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        'flex min-h-[48px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-foreground hover:bg-accent'
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Separator className="my-3" />
            <button
              onClick={handleLogout}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5" />
              <span>Keluar</span>
            </button>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
