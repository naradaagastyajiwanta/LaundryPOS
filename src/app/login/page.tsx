'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { WashingMachine, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppStore } from '@/lib/store';
import type { User, UserRole } from '@/types';

const mockUsers: Array<{ email: string; password: string; user: User }> = [
  {
    email: 'owner@laundry.com',
    password: 'admin',
    user: {
      id: 'user-1',
      name: 'Budi Santoso',
      email: 'owner@laundry.com',
      phone: '081234567890',
      role: 'owner' as UserRole,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  },
  {
    email: 'kasir@laundry.com',
    password: 'kasir',
    user: {
      id: 'user-2',
      name: 'Siti Aminah',
      email: 'kasir@laundry.com',
      phone: '081234567891',
      role: 'cashier' as UserRole,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  },
  {
    email: 'pekerja@laundry.com',
    password: 'pekerja',
    user: {
      id: 'user-3',
      name: 'Ahmad Rizki',
      email: 'pekerja@laundry.com',
      phone: '081234567892',
      role: 'worker' as UserRole,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { setCurrentUser, currentUser } = useAppStore();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (currentUser) {
      router.push('/dashboard');
    }
  }, [currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const found = mockUsers.find(
      (u) => u.email === email && u.password === password
    );

    if (found) {
      setCurrentUser(found.user);
      router.push('/dashboard');
    } else {
      setError('Email atau kata sandi salah');
    }

    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <WashingMachine className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">LaundryPOS</CardTitle>
          <CardDescription>Masuk ke akun Anda</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="email@contoh.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Kata Sandi</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={loading}
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </Button>
          </form>

          <div className="mt-6 rounded-lg bg-muted p-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Demo login:
            </p>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>
                <span className="font-medium">Pemilik:</span> owner@laundry.com / admin
              </p>
              <p>
                <span className="font-medium">Kasir:</span> kasir@laundry.com / kasir
              </p>
              <p>
                <span className="font-medium">Pekerja:</span> pekerja@laundry.com / pekerja
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
