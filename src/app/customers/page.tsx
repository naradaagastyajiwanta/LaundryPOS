'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Plus,
  Search,
  Phone,
  Crown,
  Wallet,
  ShoppingBag,
  MoreVertical,
  Eye,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Badge,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  Label,
  Textarea,
  Select,
  Switch,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Skeleton,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  useToast,
} from '@/components/ui';
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '@/lib/db/operations';
import { formatCurrency, formatPhone } from '@/lib/utils/format';
import type { Customer } from '@/types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'member' | 'non-member'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    is_member: false,
    member_discount: 10,
    deposit_balance: 0,
  });

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await getCustomers({
        search: search || undefined,
        is_member: filter === 'member' ? true : filter === 'non-member' ? false : undefined,
      });
      setCustomers(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [search, filter]);

  const openAddDialog = () => {
    setEditingCustomer(null);
    setForm({
      name: '',
      phone: '',
      email: '',
      address: '',
      notes: '',
      is_member: false,
      member_discount: 10,
      deposit_balance: 0,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address || '',
      notes: customer.notes || '',
      is_member: customer.is_member,
      member_discount: customer.member_discount,
      deposit_balance: customer.deposit_balance,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast({ title: 'Nama dan telepon wajib diisi', variant: 'error' });
      return;
    }

    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, {
          name: form.name,
          phone: form.phone,
          email: form.email || undefined,
          address: form.address || undefined,
          notes: form.notes || undefined,
          is_member: form.is_member,
          member_discount: form.is_member ? form.member_discount : 0,
        });
        toast({ title: 'Pelanggan berhasil diperbarui', variant: 'success' });
      } else {
        await createCustomer({
          name: form.name,
          phone: form.phone,
          email: form.email || undefined,
          address: form.address || undefined,
          notes: form.notes || undefined,
          is_member: form.is_member,
          member_discount: form.is_member ? form.member_discount : 0,
          deposit_balance: 0,
        });
        toast({ title: 'Pelanggan berhasil ditambahkan', variant: 'success' });
      }
      setDialogOpen(false);
      loadCustomers();
    } catch {
      toast({ title: 'Gagal menyimpan pelanggan', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus pelanggan ini?')) return;
    try {
      await deleteCustomer(id);
      toast({ title: 'Pelanggan berhasil dihapus', variant: 'success' });
      loadCustomers();
    } catch {
      toast({ title: 'Gagal menghapus pelanggan', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Daftar Pelanggan</h2>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Pelanggan
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama, telepon, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className="w-full sm:w-40"
        >
          <option value="all">Semua</option>
          <option value="member">Member</option>
          <option value="non-member">Non-Member</option>
        </Select>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Telepon</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Saldo Deposit</TableHead>
                  <TableHead className="text-right">Total Pesanan</TableHead>
                  <TableHead className="text-right">Total Belanja</TableHead>
                  <TableHead className="w-12">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-5 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : customers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                      <Users className="mx-auto mb-2 h-8 w-8 opacity-50" />
                      Belum ada pelanggan
                    </TableCell>
                  </TableRow>
                ) : (
                  customers.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{formatPhone(c.phone)}</TableCell>
                      <TableCell>
                        {c.is_member ? (
                          <Badge variant="default">
                            <Crown className="mr-1 h-3 w-3" />
                            Member
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Non-Member</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(c.deposit_balance)}</TableCell>
                      <TableCell className="text-right">{c.total_orders}</TableCell>
                      <TableCell className="text-right">{formatCurrency(c.total_spent)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger className="rounded-md p-2 hover:bg-accent">
                            <MoreVertical className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Link href={`/customers/${c.id}`} className="flex items-center w-full">
                                <Eye className="mr-2 h-4 w-4" />
                                Detail
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEditDialog(c)}>
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDelete(c.id)}
                            >
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Cards */}
      <div className="grid gap-3 md:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="mb-2 h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))
        ) : customers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-12 text-muted-foreground">
              <Users className="mb-2 h-8 w-8 opacity-50" />
              Belum ada pelanggan
            </CardContent>
          </Card>
        ) : (
          customers.map((c) => (
            <Link key={c.id} href={`/customers/${c.id}`}>
              <Card className="transition-colors hover:bg-accent/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{c.name}</p>
                        {c.is_member && (
                          <Badge variant="default" className="text-[10px] px-1.5 py-0">
                            <Crown className="mr-0.5 h-2.5 w-2.5" />
                            Member
                          </Badge>
                        )}
                      </div>
                      <p className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {formatPhone(c.phone)}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="flex items-center justify-end gap-1 font-medium">
                        <Wallet className="h-3 w-3" />
                        {formatCurrency(c.deposit_balance)}
                      </p>
                      <p className="flex items-center justify-end gap-1 text-muted-foreground">
                        <ShoppingBag className="h-3 w-3" />
                        {c.total_orders} pesanan
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent onClose={() => setDialogOpen(false)} className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCustomer ? 'Edit Pelanggan' : 'Tambah Pelanggan'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Nama *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama pelanggan"
              />
            </div>
            <div>
              <Label htmlFor="phone">Telepon *</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="08xxxxxxxxxx"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@contoh.com"
              />
            </div>
            <div>
              <Label htmlFor="address">Alamat</Label>
              <Textarea
                id="address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Alamat pelanggan"
              />
            </div>
            <div>
              <Label htmlFor="notes">Catatan</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Catatan tambahan"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Member</Label>
              <Switch
                checked={form.is_member}
                onCheckedChange={(checked) => setForm({ ...form, is_member: checked })}
              />
            </div>
            {form.is_member && (
              <div>
                <Label htmlFor="discount">Diskon Member (%)</Label>
                <Input
                  id="discount"
                  type="number"
                  min={0}
                  max={100}
                  value={form.member_discount}
                  onChange={(e) =>
                    setForm({ ...form, member_discount: Number(e.target.value) })
                  }
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleSave}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
