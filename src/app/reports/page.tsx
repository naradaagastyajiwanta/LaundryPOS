'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Users,
  DollarSign,
  Download,
  Calendar,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Select,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Skeleton,
  Badge,
  useToast,
} from '@/components/ui';
import {
  getRevenueByDateRange,
  getOrdersByDateRange,
  getServiceBreakdown,
  getExpenseSummary,
  getCustomers,
} from '@/lib/db/operations';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import type { RevenueChart, ServiceBreakdown, Order, Customer } from '@/types';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

const STATUS_LABELS: Record<string, string> = {
  received: 'Diterima',
  washing: 'Dicuci',
  drying: 'Dikeringkan',
  ironing: 'Disetrika',
  ready: 'Siap Diambil',
  delivered: 'Diantar',
  completed: 'Selesai',
};

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Tunai',
  transfer: 'Transfer',
  qris: 'QRIS',
  ewallet: 'E-Wallet',
  deposit: 'Deposit',
};

const SERVICE_TYPE_LABELS: Record<string, string> = {
  kiloan: 'Kiloan',
  satuan: 'Satuan',
  dry_cleaning: 'Dry Cleaning',
  ironing_only: 'Setrika Saja',
  shoes_bags: 'Sepatu & Tas',
};

type DateRange = 'today' | 'week' | 'month' | 'custom';

function getDateRange(range: DateRange, customStart?: string, customEnd?: string) {
  const now = new Date();
  let start: string;
  let end: string = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).toISOString();

  switch (range) {
    case 'today':
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      break;
    case 'week': {
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      start = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate()).toISOString();
      break;
    }
    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      break;
    case 'custom':
      start = customStart ? new Date(customStart).toISOString() : new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      end = customEnd ? new Date(customEnd + 'T23:59:59').toISOString() : end;
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  }

  return { start, end };
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState<DateRange>('month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [revenueData, setRevenueData] = useState<RevenueChart[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [serviceBreakdown, setServiceBreakdown] = useState<ServiceBreakdown[]>([]);
  const [expenseSummary, setExpenseSummary] = useState<{ category: string; total: number }[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const { start, end } = getDateRange(dateRange, customStart, customEnd);
      const [rev, ord, svc, exp, cust] = await Promise.all([
        getRevenueByDateRange(start, end),
        getOrdersByDateRange(start, end),
        getServiceBreakdown(),
        getExpenseSummary(start.slice(0, 10), end.slice(0, 10)),
        getCustomers(),
      ]);
      setRevenueData(rev);
      setOrders(ord);
      setServiceBreakdown(svc);
      setExpenseSummary(exp);
      setCustomers(cust);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dateRange, customStart, customEnd]);

  const totalRevenue = useMemo(() => revenueData.reduce((sum, r) => sum + r.revenue, 0), [revenueData]);
  const totalOrders = useMemo(() => revenueData.reduce((sum, r) => sum + r.orders, 0), [revenueData]);
  const avgOrderValue = useMemo(() => (totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0), [totalRevenue, totalOrders]);
  const totalExpenses = useMemo(() => expenseSummary.reduce((sum, e) => sum + e.total, 0), [expenseSummary]);

  const ordersByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({
      name: STATUS_LABELS[status] || status,
      value: count,
    }));
  }, [orders]);

  const ordersByPayment = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      if (o.payment_method) {
        counts[o.payment_method] = (counts[o.payment_method] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([method, count]) => ({
      name: PAYMENT_LABELS[method] || method,
      value: count,
    }));
  }, [orders]);

  const topCustomers = useMemo(() => {
    return [...customers].sort((a, b) => b.total_spent - a.total_spent).slice(0, 10);
  }, [customers]);

  const newCustomersCount = useMemo(() => {
    const { start } = getDateRange(dateRange, customStart, customEnd);
    return customers.filter((c) => c.created_at >= start).length;
  }, [customers, dateRange, customStart, customEnd]);

  const handleExport = () => {
    const csvRows = [
      ['Tanggal', 'Pendapatan', 'Pesanan'],
      ...revenueData.map((r) => [r.date, String(r.revenue), String(r.orders)]),
    ];
    const csv = csvRows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Laporan berhasil diunduh', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold">Laporan</h2>
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Ekspor CSV
        </Button>
      </div>

      {/* Date Range Selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <Label>Periode</Label>
              <Select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRange)}
                className="w-full sm:w-40"
              >
                <option value="today">Hari Ini</option>
                <option value="week">Minggu Ini</option>
                <option value="month">Bulan Ini</option>
                <option value="custom">Kustom</option>
              </Select>
            </div>
            {dateRange === 'custom' && (
              <>
                <div>
                  <Label>Dari</Label>
                  <Input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Sampai</Label>
                  <Input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-50 p-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Pendapatan</p>
                {loading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className="text-lg font-bold">{formatCurrency(totalRevenue)}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2">
                <ShoppingBag className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Pesanan</p>
                {loading ? (
                  <Skeleton className="h-7 w-16" />
                ) : (
                  <p className="text-lg font-bold">{totalOrders}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-50 p-2">
                <DollarSign className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Rata-rata Pesanan</p>
                {loading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  <p className="text-lg font-bold">{formatCurrency(avgOrderValue)}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-50 p-2">
                <BarChart3 className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Laba Bersih</p>
                {loading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className={`text-lg font-bold ${totalRevenue - totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(totalRevenue - totalExpenses)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for different reports */}
      <Tabs defaultValue="revenue">
        <TabsList className="w-full overflow-x-auto flex">
          <TabsTrigger value="revenue" className="flex-shrink-0">Pendapatan</TabsTrigger>
          <TabsTrigger value="orders" className="flex-shrink-0">Pesanan</TabsTrigger>
          <TabsTrigger value="customers" className="flex-shrink-0">Pelanggan</TabsTrigger>
          <TabsTrigger value="financial" className="flex-shrink-0">Keuangan</TabsTrigger>
        </TabsList>

        {/* Revenue Tab */}
        <TabsContent value="revenue">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tren Pendapatan</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-64 w-full" />
                ) : revenueData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" fontSize={11} tickFormatter={(v) => v.slice(5)} />
                      <YAxis fontSize={11} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} labelFormatter={(l) => formatDate(String(l))} />
                      <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} dot={false} name="Pendapatan" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    Belum ada data pendapatan
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Per Metode Pembayaran</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-64 w-full" />
                ) : ordersByPayment.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={ordersByPayment}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      >
                        {ordersByPayment.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    Belum ada data pembayaran
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Orders Tab */}
        <TabsContent value="orders">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Per Status Pesanan</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-64 w-full" />
                ) : ordersByStatus.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={ordersByStatus}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Pesanan">
                        {ordersByStatus.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    Belum ada data pesanan
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Per Jenis Layanan</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-64 w-full" />
                ) : serviceBreakdown.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart
                      data={serviceBreakdown.map((s) => ({
                        name: SERVICE_TYPE_LABELS[s.service_type] || s.service_type,
                        count: s.count,
                        revenue: s.revenue,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip formatter={(value, name) =>
                        name === 'revenue' ? formatCurrency(Number(value)) : value
                      } />
                      <Legend />
                      <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Jumlah" />
                      <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="Pendapatan" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    Belum ada data layanan
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Customers Tab */}
        <TabsContent value="customers">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-50 p-2">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Pelanggan</p>
                    <p className="text-lg font-bold">{customers.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-green-50 p-2">
                    <Users className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Pelanggan Baru</p>
                    <p className="text-lg font-bold">{newCustomersCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-purple-50 p-2">
                    <Users className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Pelanggan Member</p>
                    <p className="text-lg font-bold">
                      {customers.filter((c) => c.is_member).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base">Top 10 Pelanggan</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total Pesanan</TableHead>
                    <TableHead className="text-right">Total Belanja</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topCustomers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Belum ada data pelanggan
                      </TableCell>
                    </TableRow>
                  ) : (
                    topCustomers.map((c, i) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{i + 1}</TableCell>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>
                          <Badge variant={c.is_member ? 'default' : 'secondary'}>
                            {c.is_member ? 'Member' : 'Non-Member'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{c.total_orders}</TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(c.total_spent)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financial Summary Tab */}
        <TabsContent value="financial">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Ringkasan Keuangan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">Total Pendapatan</span>
                    <span className="font-bold text-green-600">{formatCurrency(totalRevenue)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">Total Pengeluaran</span>
                    <span className="font-bold text-red-600">{formatCurrency(totalExpenses)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="font-semibold">Laba Bersih</span>
                    <span className={`text-xl font-bold ${totalRevenue - totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(totalRevenue - totalExpenses)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pengeluaran per Kategori</CardTitle>
              </CardHeader>
              <CardContent>
                {expenseSummary.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={expenseSummary.map((e) => ({
                          name: e.category,
                          value: e.total,
                        }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      >
                        {expenseSummary.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    Belum ada data pengeluaran
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
