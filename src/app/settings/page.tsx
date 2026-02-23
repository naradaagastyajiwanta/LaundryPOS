'use client';

import { useEffect, useState } from 'react';
import {
  Store,
  Receipt,
  Bell,
  Globe,
  Palette,
  Database,
  Save,
  Trash2,
  Download,
  Users,
  AlertTriangle,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Input,
  Label,
  Textarea,
  Switch,
  Select,
  Separator,
  Skeleton,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  useToast,
} from '@/components/ui';
import { getSettings, updateSettings } from '@/lib/db/operations';
import { db, seedDefaultServices, seedDefaultSettings } from '@/lib/db/offline';
import { useAppStore } from '@/lib/store';
import type { AppSettings } from '@/types';

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const { toast } = useToast();

  const { locale, setLocale, theme, setTheme } = useAppStore();

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await getSettings();
      if (data) setSettings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await updateSettings(settings);
      toast({ title: 'Pengaturan berhasil disimpan', variant: 'success' });
    } catch {
      toast({ title: 'Gagal menyimpan pengaturan', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedData = async () => {
    try {
      // Create sample customers
      const { v4: uuid } = await import('uuid');
      const now = new Date().toISOString();

      const sampleCustomers = [
        { id: uuid(), name: 'Budi Santoso', phone: '08123456789', is_member: true, member_discount: 10, deposit_balance: 100000, total_orders: 15, total_spent: 750000, created_at: now, updated_at: now },
        { id: uuid(), name: 'Siti Nurhaliza', phone: '08234567890', email: 'siti@email.com', is_member: true, member_discount: 10, deposit_balance: 50000, total_orders: 8, total_spent: 320000, created_at: now, updated_at: now },
        { id: uuid(), name: 'Ahmad Rizky', phone: '08345678901', is_member: false, member_discount: 0, deposit_balance: 0, total_orders: 3, total_spent: 120000, created_at: now, updated_at: now },
        { id: uuid(), name: 'Dewi Lestari', phone: '08456789012', email: 'dewi@email.com', address: 'Jl. Merdeka No. 10', is_member: true, member_discount: 15, deposit_balance: 200000, total_orders: 22, total_spent: 1500000, created_at: now, updated_at: now },
        { id: uuid(), name: 'Rudi Hermawan', phone: '08567890123', is_member: false, member_discount: 0, deposit_balance: 0, total_orders: 1, total_spent: 45000, created_at: now, updated_at: now },
      ];

      const sampleUsers = [
        { id: uuid(), name: 'Pemilik Toko', email: 'owner@laundry.com', phone: '08111111111', role: 'owner' as const, is_active: true, created_at: now, updated_at: now },
        { id: uuid(), name: 'Kasir Andi', email: 'andi@laundry.com', phone: '08222222222', role: 'cashier' as const, is_active: true, created_at: now, updated_at: now },
        { id: uuid(), name: 'Pekerja Beni', email: 'beni@laundry.com', phone: '08333333333', role: 'worker' as const, is_active: true, created_at: now, updated_at: now },
      ];

      const sampleExpenses = [
        { id: uuid(), category: 'detergent' as const, description: 'Beli deterjen 5 kg', amount: 75000, date: now.slice(0, 10), created_by: 'owner', created_at: now, updated_at: now },
        { id: uuid(), category: 'electricity' as const, description: 'Listrik bulan ini', amount: 500000, date: now.slice(0, 10), created_by: 'owner', created_at: now, updated_at: now },
        { id: uuid(), category: 'water' as const, description: 'Air bulan ini', amount: 200000, date: now.slice(0, 10), created_by: 'owner', created_at: now, updated_at: now },
        { id: uuid(), category: 'salary' as const, description: 'Gaji karyawan', amount: 3000000, date: now.slice(0, 10), created_by: 'owner', created_at: now, updated_at: now },
      ];

      const samplePromos = [
        { id: uuid(), code: 'WELCOME10', name: 'Diskon Pelanggan Baru', type: 'percentage' as const, value: 10, min_order: 50000, max_discount: 20000, start_date: now, end_date: new Date(Date.now() + 90 * 86400000).toISOString(), is_active: true, usage_count: 5, max_usage: 100, created_at: now, updated_at: now },
        { id: uuid(), code: 'HEMAT20K', name: 'Potongan 20 Ribu', type: 'fixed_amount' as const, value: 20000, min_order: 100000, start_date: now, end_date: new Date(Date.now() + 30 * 86400000).toISOString(), is_active: true, usage_count: 2, max_usage: 50, created_at: now, updated_at: now },
      ];

      await seedDefaultServices();
      await seedDefaultSettings();
      await db.customers.bulkPut(sampleCustomers);
      await db.users.bulkPut(sampleUsers);
      await db.expenses.bulkPut(sampleExpenses);
      await db.promos.bulkPut(samplePromos);

      toast({ title: 'Data contoh berhasil ditambahkan', variant: 'success' });
    } catch {
      toast({ title: 'Gagal menambahkan data contoh', variant: 'error' });
    }
  };

  const handleClearData = async () => {
    try {
      await db.transaction('rw',
        [db.orders, db.orderItems, db.orderStatusHistory, db.payments, db.customers, db.services, db.expenses, db.promos, db.depositTransactions, db.users, db.syncQueue],
        async () => {
          await db.orders.clear();
          await db.orderItems.clear();
          await db.orderStatusHistory.clear();
          await db.payments.clear();
          await db.customers.clear();
          await db.services.clear();
          await db.expenses.clear();
          await db.promos.clear();
          await db.depositTransactions.clear();
          await db.users.clear();
          await db.syncQueue.clear();
        }
      );
      setClearDialogOpen(false);
      toast({ title: 'Semua data berhasil dihapus', variant: 'success' });
    } catch {
      toast({ title: 'Gagal menghapus data', variant: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Pengaturan</h2>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </Button>
      </div>

      {/* Store Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Informasi Toko</CardTitle>
          </div>
          <CardDescription>Informasi dasar tentang toko laundry Anda</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="store-name">Nama Toko</Label>
            <Input
              id="store-name"
              value={settings?.store_name || ''}
              onChange={(e) => setSettings(settings ? { ...settings, store_name: e.target.value } : null)}
              placeholder="Nama toko"
            />
          </div>
          <div>
            <Label htmlFor="store-address">Alamat Toko</Label>
            <Textarea
              id="store-address"
              value={settings?.store_address || ''}
              onChange={(e) => setSettings(settings ? { ...settings, store_address: e.target.value } : null)}
              placeholder="Alamat toko"
            />
          </div>
          <div>
            <Label htmlFor="store-phone">Telepon Toko</Label>
            <Input
              id="store-phone"
              value={settings?.store_phone || ''}
              onChange={(e) => setSettings(settings ? { ...settings, store_phone: e.target.value } : null)}
              placeholder="08xxxxxxxxxx"
            />
          </div>
          <div>
            <Label htmlFor="store-logo">URL Logo</Label>
            <Input
              id="store-logo"
              value={settings?.store_logo || ''}
              onChange={(e) => setSettings(settings ? { ...settings, store_logo: e.target.value } : null)}
              placeholder="https://example.com/logo.png"
            />
          </div>
        </CardContent>
      </Card>

      {/* Receipt Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Pengaturan Struk</CardTitle>
          </div>
          <CardDescription>Kustomisasi tampilan struk</CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="receipt-footer">Footer Struk</Label>
            <Textarea
              id="receipt-footer"
              value={settings?.receipt_footer || ''}
              onChange={(e) => setSettings(settings ? { ...settings, receipt_footer: e.target.value } : null)}
              placeholder="Teks footer struk"
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Notifikasi</CardTitle>
          </div>
          <CardDescription>Pengaturan notifikasi ke pelanggan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <Label>Notifikasi WhatsApp</Label>
              <p className="text-sm text-muted-foreground">
                Kirim notifikasi otomatis via WhatsApp
              </p>
            </div>
            <Switch
              checked={settings?.whatsapp_notifications || false}
              onCheckedChange={(checked) =>
                setSettings(settings ? { ...settings, whatsapp_notifications: checked } : null)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Member Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Pengaturan Member</CardTitle>
          </div>
          <CardDescription>Atur diskon default untuk member baru</CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="default-discount">Diskon Member Default (%)</Label>
            <Input
              id="default-discount"
              type="number"
              min={0}
              max={100}
              value={settings?.default_member_discount || 0}
              onChange={(e) =>
                setSettings(settings ? { ...settings, default_member_discount: Number(e.target.value) } : null)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Language */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Bahasa</CardTitle>
          </div>
          <CardDescription>Pilih bahasa tampilan aplikasi</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={locale}
            onChange={(e) => setLocale(e.target.value as 'id' | 'en')}
          >
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </Select>
        </CardContent>
      </Card>

      {/* Theme */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Tema</CardTitle>
          </div>
          <CardDescription>Pilih tema tampilan</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={theme}
            onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}
          >
            <option value="light">Mode Terang</option>
            <option value="dark">Mode Gelap</option>
            <option value="system">Ikuti Sistem</option>
          </Select>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Manajemen Data</CardTitle>
          </div>
          <CardDescription>Kelola data aplikasi</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="outline" onClick={handleSeedData}>
              <Download className="mr-2 h-4 w-4" />
              Tambah Data Contoh
            </Button>
            <Button variant="destructive" onClick={() => setClearDialogOpen(true)}>
              <Trash2 className="mr-2 h-4 w-4" />
              Hapus Semua Data
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Data contoh akan menambah pelanggan, karyawan, pengeluaran, dan promo contoh.
            Menghapus semua data tidak bisa dibatalkan.
          </p>
        </CardContent>
      </Card>

      {/* Clear Data Confirmation Dialog */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent onClose={() => setClearDialogOpen(false)}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Hapus Semua Data
            </DialogTitle>
            <DialogDescription>
              Tindakan ini akan menghapus semua data termasuk pesanan, pelanggan,
              layanan, pengeluaran, promo, dan karyawan. Tindakan ini tidak dapat
              dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleClearData}>
              Ya, Hapus Semua
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
