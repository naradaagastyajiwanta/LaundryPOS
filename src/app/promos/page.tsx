'use client';

import { useEffect, useState } from 'react';
import {
  Tag,
  Plus,
  Search,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Percent,
  DollarSign,
  Calendar,
  Users,
} from 'lucide-react';
import {
  Card,
  CardContent,
  Button,
  Input,
  Badge,
  Label,
  Select,
  Switch,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Skeleton,
  useToast,
} from '@/components/ui';
import {
  getPromos,
  createPromo,
  updatePromo,
  deletePromo,
} from '@/lib/db/operations';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import type { Promo, PromoType } from '@/types';

function getPromoStatus(promo: Promo): { label: string; variant: 'success' | 'destructive' | 'secondary' | 'warning' } {
  if (!promo.is_active) return { label: 'Nonaktif', variant: 'secondary' };
  const now = new Date().toISOString();
  if (now < promo.start_date) return { label: 'Belum Mulai', variant: 'warning' };
  if (now > promo.end_date) return { label: 'Kedaluwarsa', variant: 'destructive' };
  if (promo.max_usage && promo.usage_count >= promo.max_usage) return { label: 'Kuota Habis', variant: 'destructive' };
  return { label: 'Aktif', variant: 'success' };
}

export default function PromosPage() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promo | null>(null);
  const { toast } = useToast();

  const [form, setForm] = useState({
    code: '',
    name: '',
    type: 'percentage' as PromoType,
    value: 0,
    min_order: 0,
    max_discount: 0,
    start_date: new Date().toISOString().slice(0, 10),
    end_date: '',
    max_usage: 0,
    is_active: true,
  });

  const loadPromos = async () => {
    setLoading(true);
    try {
      const data = await getPromos();
      setPromos(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPromos();
  }, []);

  const filteredPromos = promos.filter((p) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      p.code.toLowerCase().includes(s) ||
      p.name.toLowerCase().includes(s)
    );
  });

  const openAddDialog = () => {
    setEditingPromo(null);
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    setForm({
      code: '',
      name: '',
      type: 'percentage',
      value: 10,
      min_order: 0,
      max_discount: 0,
      start_date: new Date().toISOString().slice(0, 10),
      end_date: nextMonth.toISOString().slice(0, 10),
      max_usage: 0,
      is_active: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (promo: Promo) => {
    setEditingPromo(promo);
    setForm({
      code: promo.code,
      name: promo.name,
      type: promo.type,
      value: promo.value,
      min_order: promo.min_order || 0,
      max_discount: promo.max_discount || 0,
      start_date: promo.start_date.slice(0, 10),
      end_date: promo.end_date.slice(0, 10),
      max_usage: promo.max_usage || 0,
      is_active: promo.is_active,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      toast({ title: 'Kode dan nama promo wajib diisi', variant: 'error' });
      return;
    }
    if (!form.end_date) {
      toast({ title: 'Tanggal berakhir wajib diisi', variant: 'error' });
      return;
    }

    try {
      const payload = {
        code: form.code.toUpperCase(),
        name: form.name,
        type: form.type,
        value: form.value,
        min_order: form.min_order || undefined,
        max_discount: form.type === 'percentage' && form.max_discount ? form.max_discount : undefined,
        start_date: new Date(form.start_date).toISOString(),
        end_date: new Date(form.end_date).toISOString(),
        max_usage: form.max_usage || undefined,
        is_active: form.is_active,
      };

      if (editingPromo) {
        await updatePromo(editingPromo.id, payload);
        toast({ title: 'Promo berhasil diperbarui', variant: 'success' });
      } else {
        await createPromo(payload);
        toast({ title: 'Promo berhasil ditambahkan', variant: 'success' });
      }
      setDialogOpen(false);
      loadPromos();
    } catch {
      toast({ title: 'Gagal menyimpan promo', variant: 'error' });
    }
  };

  const handleToggle = async (promo: Promo) => {
    try {
      await updatePromo(promo.id, { is_active: !promo.is_active });
      loadPromos();
    } catch {
      toast({ title: 'Gagal mengubah status', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus promo ini?')) return;
    try {
      await deletePromo(id);
      toast({ title: 'Promo berhasil dihapus', variant: 'success' });
      loadPromos();
    } catch {
      toast({ title: 'Gagal menghapus promo', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Promo & Voucher</h2>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Promo
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari kode atau nama promo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead className="text-right">Nilai</TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead className="text-center">Penggunaan</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="w-24">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-5 w-16" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filteredPromos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                      <Tag className="mx-auto mb-2 h-8 w-8 opacity-50" />
                      Belum ada promo
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPromos.map((p) => {
                    const status = getPromoStatus(p);
                    return (
                      <TableRow key={p.id} className={!p.is_active ? 'opacity-50' : ''}>
                        <TableCell className="font-mono font-bold">{p.code}</TableCell>
                        <TableCell>{p.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {p.type === 'percentage' ? (
                              <><Percent className="mr-1 h-3 w-3" />Persentase</>
                            ) : (
                              <><DollarSign className="mr-1 h-3 w-3" />Potongan</>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {p.type === 'percentage' ? `${p.value}%` : formatCurrency(p.value)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(p.start_date)} - {formatDate(p.end_date)}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="font-medium">{p.usage_count}</span>
                          {p.max_usage ? <span className="text-muted-foreground">/{p.max_usage}</span> : null}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleToggle(p)}>
                              {p.is_active ? (
                                <ToggleRight className="h-4 w-4 text-green-600" />
                              ) : (
                                <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                              )}
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => openEditDialog(p)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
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
            <Skeleton key={i} className="h-28 w-full" />
          ))
        ) : filteredPromos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-12 text-muted-foreground">
              <Tag className="mb-2 h-8 w-8 opacity-50" />
              Belum ada promo
            </CardContent>
          </Card>
        ) : (
          filteredPromos.map((p) => {
            const status = getPromoStatus(p);
            return (
              <Card key={p.id} className={!p.is_active ? 'opacity-50' : ''}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-mono font-bold text-primary">{p.code}</p>
                      <p className="text-sm">{p.name}</p>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1">
                      {p.type === 'percentage' ? (
                        <><Percent className="h-3 w-3" />{p.value}%</>
                      ) : (
                        <>{formatCurrency(p.value)}</>
                      )}
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Users className="h-3 w-3" />
                      {p.usage_count}{p.max_usage ? `/${p.max_usage}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {formatDate(p.start_date)} - {formatDate(p.end_date)}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditDialog(p)}>
                      <Edit className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleToggle(p)}>
                      {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(p.id)}>
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent onClose={() => setDialogOpen(false)} className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPromo ? 'Edit Promo' : 'Tambah Promo'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="promo-code">Kode Promo *</Label>
                <Input
                  id="promo-code"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="DISKON10"
                />
              </div>
              <div>
                <Label htmlFor="promo-name">Nama Promo *</Label>
                <Input
                  id="promo-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Diskon 10%"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="promo-type">Tipe</Label>
                <Select
                  id="promo-type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as PromoType })}
                >
                  <option value="percentage">Persentase (%)</option>
                  <option value="fixed_amount">Potongan Tetap (Rp)</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="promo-value">
                  Nilai {form.type === 'percentage' ? '(%)' : '(Rp)'}
                </Label>
                <Input
                  id="promo-value"
                  type="number"
                  min={0}
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="promo-min">Min. Pesanan (Rp)</Label>
                <Input
                  id="promo-min"
                  type="number"
                  min={0}
                  value={form.min_order}
                  onChange={(e) => setForm({ ...form, min_order: Number(e.target.value) })}
                />
              </div>
              {form.type === 'percentage' && (
                <div>
                  <Label htmlFor="promo-max">Maks. Diskon (Rp)</Label>
                  <Input
                    id="promo-max"
                    type="number"
                    min={0}
                    value={form.max_discount}
                    onChange={(e) => setForm({ ...form, max_discount: Number(e.target.value) })}
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="promo-start">Mulai</Label>
                <Input
                  id="promo-start"
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="promo-end">Berakhir *</Label>
                <Input
                  id="promo-end"
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="promo-usage">Maks. Penggunaan (0 = tanpa batas)</Label>
              <Input
                id="promo-usage"
                type="number"
                min={0}
                value={form.max_usage}
                onChange={(e) => setForm({ ...form, max_usage: Number(e.target.value) })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Aktif</Label>
              <Switch
                checked={form.is_active}
                onCheckedChange={(checked) => setForm({ ...form, is_active: checked })}
              />
            </div>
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
