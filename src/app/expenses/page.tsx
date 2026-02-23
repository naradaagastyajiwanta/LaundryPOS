'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Edit,
  Trash2,
  TrendingDown,
  Calendar,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Badge,
  Label,
  Select,
  Textarea,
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
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
} from '@/lib/db/operations';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import type { Expense, ExpenseCategory } from '@/types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const CATEGORIES: { value: ExpenseCategory; label: string; color: string }[] = [
  { value: 'detergent', label: 'Deterjen', color: '#3b82f6' },
  { value: 'electricity', label: 'Listrik', color: '#f59e0b' },
  { value: 'water', label: 'Air', color: '#06b6d4' },
  { value: 'rent', label: 'Sewa', color: '#8b5cf6' },
  { value: 'salary', label: 'Gaji', color: '#10b981' },
  { value: 'equipment', label: 'Peralatan', color: '#f97316' },
  { value: 'other', label: 'Lainnya', color: '#6b7280' },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [summary, setSummary] = useState<{ category: ExpenseCategory; total: number }[]>([]);
  const { toast } = useToast();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    category: 'detergent' as ExpenseCategory,
    description: '',
    amount: 0,
    date: new Date().toISOString().slice(0, 10),
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [expData, sumData] = await Promise.all([
        getExpenses({
          category: categoryFilter !== 'all' ? (categoryFilter as ExpenseCategory) : undefined,
          search: search || undefined,
        }),
        getExpenseSummary(monthStart, monthEnd),
      ]);
      setExpenses(expData);
      setSummary(sumData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, search]);

  const monthlyTotal = useMemo(() => summary.reduce((sum, s) => sum + s.total, 0), [summary]);

  const chartData = useMemo(
    () =>
      summary.map((s) => ({
        name: CATEGORY_MAP[s.category]?.label || s.category,
        total: s.total,
        color: CATEGORY_MAP[s.category]?.color || '#6b7280',
      })),
    [summary]
  );

  const openAddDialog = () => {
    setEditingExpense(null);
    setForm({
      category: 'detergent',
      description: '',
      amount: 0,
      date: new Date().toISOString().slice(0, 10),
    });
    setDialogOpen(true);
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setForm({
      category: expense.category,
      description: expense.description,
      amount: expense.amount,
      date: expense.date.slice(0, 10),
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.description.trim() || !form.amount) {
      toast({ title: 'Keterangan dan jumlah wajib diisi', variant: 'error' });
      return;
    }

    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, {
          category: form.category,
          description: form.description,
          amount: form.amount,
          date: form.date,
        });
        toast({ title: 'Pengeluaran berhasil diperbarui', variant: 'success' });
      } else {
        await createExpense({
          category: form.category,
          description: form.description,
          amount: form.amount,
          date: form.date,
          created_by: 'owner',
        });
        toast({ title: 'Pengeluaran berhasil ditambahkan', variant: 'success' });
      }
      setDialogOpen(false);
      loadData();
    } catch {
      toast({ title: 'Gagal menyimpan pengeluaran', variant: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus pengeluaran ini?')) return;
    try {
      await deleteExpense(id);
      toast({ title: 'Pengeluaran berhasil dihapus', variant: 'success' });
      loadData();
    } catch {
      toast({ title: 'Gagal menghapus pengeluaran', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Pengeluaran</h2>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Pengeluaran
        </Button>
      </div>

      {/* Monthly Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Bulan Ini
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-red-50 p-2">
                <TrendingDown className="h-5 w-5 text-red-600" />
              </div>
              <p className="text-2xl font-bold">{formatCurrency(monthlyTotal)}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Per Kategori Bulan Ini
            </CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                Belum ada data pengeluaran bulan ini
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari keterangan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full sm:w-44"
        >
          <option value="all">Semua Kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </Select>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Keterangan</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead className="w-24">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-5 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : expenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                      <Receipt className="mx-auto mb-2 h-8 w-8 opacity-50" />
                      Belum ada pengeluaran
                    </TableCell>
                  </TableRow>
                ) : (
                  expenses.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{formatDate(e.date)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {CATEGORY_MAP[e.category]?.label || e.category}
                        </Badge>
                      </TableCell>
                      <TableCell>{e.description}</TableCell>
                      <TableCell className="text-right font-medium text-red-600">
                        {formatCurrency(e.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(e)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(e.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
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
            <Skeleton key={i} className="h-20 w-full" />
          ))
        ) : expenses.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-12 text-muted-foreground">
              <Receipt className="mb-2 h-8 w-8 opacity-50" />
              Belum ada pengeluaran
            </CardContent>
          </Card>
        ) : (
          expenses.map((e) => (
            <Card key={e.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="font-semibold">{e.description}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {CATEGORY_MAP[e.category]?.label || e.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(e.date)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-600">{formatCurrency(e.amount)}</p>
                    <div className="flex gap-1 mt-1">
                      <Button variant="ghost" size="sm" onClick={() => openEditDialog(e)}>
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(e.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent onClose={() => setDialogOpen(false)}>
          <DialogHeader>
            <DialogTitle>
              {editingExpense ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="exp-category">Kategori</Label>
              <Select
                id="exp-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="exp-desc">Keterangan *</Label>
              <Textarea
                id="exp-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Detail pengeluaran"
              />
            </div>
            <div>
              <Label htmlFor="exp-amount">Jumlah *</Label>
              <Input
                id="exp-amount"
                type="number"
                min={0}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="exp-date">Tanggal</Label>
              <Input
                id="exp-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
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
