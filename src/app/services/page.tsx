'use client';

import { useEffect, useState } from 'react';
import {
  Settings,
  Plus,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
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
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Skeleton,
  useToast,
} from '@/components/ui';
import {
  getServices,
  createService,
  updateService,
  toggleService,
  deleteService,
} from '@/lib/db/operations';
import { formatCurrency } from '@/lib/utils/format';
import type { Service, ServiceType, ServiceSpeed } from '@/types';

const SERVICE_TYPES: { value: ServiceType; label: string }[] = [
  { value: 'kiloan', label: 'Laundry Kiloan' },
  { value: 'satuan', label: 'Laundry Satuan' },
  { value: 'dry_cleaning', label: 'Dry Cleaning' },
  { value: 'ironing_only', label: 'Setrika Saja' },
  { value: 'shoes_bags', label: 'Sepatu & Tas' },
];

const SPEED_LABELS: Record<ServiceSpeed, string> = {
  economy: 'Ekonomi',
  regular: 'Reguler',
  express: 'Express',
};

const SPEED_COLORS: Record<ServiceSpeed, 'secondary' | 'default' | 'warning'> = {
  economy: 'secondary',
  regular: 'default',
  express: 'warning',
};

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ServiceType>('kiloan');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: '',
    name_en: '',
    type: 'kiloan' as ServiceType,
    speed: 'regular' as ServiceSpeed,
    price: 0,
    unit: 'kg',
    estimated_days: 3,
    is_active: true,
  });

  const loadServices = async () => {
    setLoading(true);
    try {
      const data = await getServices(true);
      setServices(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const filteredServices = services.filter((s) => s.type === activeTab);

  const openAddDialog = () => {
    setEditingService(null);
    setForm({
      name: '',
      name_en: '',
      type: activeTab,
      speed: 'regular',
      price: 0,
      unit: activeTab === 'kiloan' || activeTab === 'ironing_only' ? 'kg' : activeTab === 'shoes_bags' ? 'pair' : 'pcs',
      estimated_days: 3,
      is_active: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (service: Service) => {
    setEditingService(service);
    setForm({
      name: service.name,
      name_en: service.name_en,
      type: service.type,
      speed: service.speed,
      price: service.price,
      unit: service.unit,
      estimated_days: service.estimated_days,
      is_active: service.is_active,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Nama layanan wajib diisi', variant: 'error' });
      return;
    }

    try {
      if (editingService) {
        await updateService(editingService.id, form);
        toast({ title: 'Layanan berhasil diperbarui', variant: 'success' });
      } else {
        await createService(form);
        toast({ title: 'Layanan berhasil ditambahkan', variant: 'success' });
      }
      setDialogOpen(false);
      loadServices();
    } catch {
      toast({ title: 'Gagal menyimpan layanan', variant: 'error' });
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await toggleService(id);
      loadServices();
    } catch {
      toast({ title: 'Gagal mengubah status', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus layanan ini?')) return;
    try {
      await deleteService(id);
      toast({ title: 'Layanan berhasil dihapus', variant: 'success' });
      loadServices();
    } catch {
      toast({ title: 'Gagal menghapus layanan', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Kelola Layanan</h2>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Layanan
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ServiceType)}>
        <TabsList className="w-full overflow-x-auto flex">
          {SERVICE_TYPES.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="flex-shrink-0">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {SERVICE_TYPES.map((t) => (
          <TabsContent key={t.value} value={t.value}>
            <Card>
              <CardContent className="p-0">
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama</TableHead>
                        <TableHead>Nama (EN)</TableHead>
                        <TableHead>Kecepatan</TableHead>
                        <TableHead className="text-right">Harga</TableHead>
                        <TableHead>Satuan</TableHead>
                        <TableHead className="text-center">Est. Hari</TableHead>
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
                      ) : filteredServices.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                            <Settings className="mx-auto mb-2 h-8 w-8 opacity-50" />
                            Belum ada layanan untuk kategori ini
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredServices.map((s) => (
                          <TableRow key={s.id} className={!s.is_active ? 'opacity-50' : ''}>
                            <TableCell className="font-medium">{s.name}</TableCell>
                            <TableCell className="text-muted-foreground">{s.name_en}</TableCell>
                            <TableCell>
                              <Badge variant={SPEED_COLORS[s.speed]}>
                                {SPEED_LABELS[s.speed]}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(s.price)}
                            </TableCell>
                            <TableCell>{s.unit}</TableCell>
                            <TableCell className="text-center">{s.estimated_days}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant={s.is_active ? 'success' : 'secondary'}>
                                {s.is_active ? 'Aktif' : 'Nonaktif'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleToggle(s.id)}
                                  title={s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                >
                                  {s.is_active ? (
                                    <ToggleRight className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditDialog(s)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDelete(s.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Cards */}
                <div className="space-y-2 p-4 md:hidden">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full" />
                    ))
                  ) : filteredServices.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Settings className="mx-auto mb-2 h-8 w-8 opacity-50" />
                      Belum ada layanan
                    </div>
                  ) : (
                    filteredServices.map((s) => (
                      <div
                        key={s.id}
                        className={`rounded-lg border p-3 space-y-2 ${!s.is_active ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold">{s.name}</p>
                            <p className="text-xs text-muted-foreground">{s.name_en}</p>
                          </div>
                          <Badge variant={SPEED_COLORS[s.speed]}>
                            {SPEED_LABELS[s.speed]}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-primary">{formatCurrency(s.price)}/{s.unit}</span>
                          <span className="text-sm text-muted-foreground">{s.estimated_days} hari</span>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditDialog(s)}>
                            <Edit className="mr-1 h-3 w-3" />
                            Edit
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleToggle(s.id)}>
                            {s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent onClose={() => setDialogOpen(false)} className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingService ? 'Edit Layanan' : 'Tambah Layanan'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="svc-name">Nama Layanan *</Label>
              <Input
                id="svc-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama layanan"
              />
            </div>
            <div>
              <Label htmlFor="svc-name-en">Nama (English)</Label>
              <Input
                id="svc-name-en"
                value={form.name_en}
                onChange={(e) => setForm({ ...form, name_en: e.target.value })}
                placeholder="Service name in English"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="svc-type">Tipe</Label>
                <Select
                  id="svc-type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as ServiceType })}
                >
                  {SERVICE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="svc-speed">Kecepatan</Label>
                <Select
                  id="svc-speed"
                  value={form.speed}
                  onChange={(e) => setForm({ ...form, speed: e.target.value as ServiceSpeed })}
                >
                  <option value="economy">Ekonomi</option>
                  <option value="regular">Reguler</option>
                  <option value="express">Express</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="svc-price">Harga</Label>
                <Input
                  id="svc-price"
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label htmlFor="svc-unit">Satuan</Label>
                <Select
                  id="svc-unit"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                >
                  <option value="kg">kg</option>
                  <option value="pcs">pcs</option>
                  <option value="pair">pasang</option>
                  <option value="item">item</option>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="svc-days">Estimasi Hari</Label>
              <Input
                id="svc-days"
                type="number"
                min={1}
                value={form.estimated_days}
                onChange={(e) => setForm({ ...form, estimated_days: Number(e.target.value) })}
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
