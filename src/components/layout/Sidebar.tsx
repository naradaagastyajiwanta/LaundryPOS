'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Users,
  Shirt,
  UserCog,
  BarChart3,
  Wallet,
  Tag,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  WashingMachine,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store';
import { Separator } from '@/components/ui/separator';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Pesanan Baru', href: '/orders/new', icon: PlusCircle },
  { label: 'Daftar Pesanan', href: '/orders', icon: ClipboardList },
  { label: 'Pelanggan', href: '/customers', icon: Users },
  { label: 'Layanan', href: '/services', icon: Shirt },
  { label: 'Karyawan', href: '/employees', icon: UserCog },
  { label: 'Laporan', href: '/reports', icon: BarChart3 },
  { label: 'Pengeluaran', href: '/expenses', icon: Wallet },
  { label: 'Promo', href: '/promos', icon: Tag },
  { label: 'Pengaturan', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setCurrentUser } = useAppStore();

  const handleLogout = () => {
    setCurrentUser(null);
    window.location.href = '/login';
  };

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 hidden flex-col border-r bg-card transition-all duration-300 lg:flex',
        sidebarOpen ? 'w-[260px]' : 'w-[68px]'
      )}
    >
      {/* Store name / Logo */}
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <WashingMachine className="h-6 w-6 shrink-0 text-primary" />
        {sidebarOpen && (
          <span className="text-lg font-bold text-primary">LaundryPOS</span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-2">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname?.startsWith(item.href));
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    !sidebarOpen && 'justify-center px-0'
                  )}
                  title={!sidebarOpen ? item.label : undefined}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {sidebarOpen && <span>{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom section */}
      <div className="border-t p-2">
        <button
          onClick={handleLogout}
          className={cn(
            'flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive',
            !sidebarOpen && 'justify-center px-0'
          )}
          title={!sidebarOpen ? 'Keluar' : undefined}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {sidebarOpen && <span>Keluar</span>}
        </button>

        <Separator className="my-2" />

        <button
          onClick={toggleSidebar}
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? (
            <ChevronLeft className="h-5 w-5" />
          ) : (
            <ChevronRight className="h-5 w-5" />
          )}
        </button>
      </div>
    </aside>
  );
}
