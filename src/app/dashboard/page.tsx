'use client';

import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DollarSign,
  ShoppingBag,
  Clock,
  CheckCircle,
  Plus,
  QrCode,
  TrendingUp,
  TrendingDown,
  ArrowRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import type { DashboardStats, RevenueChart, ServiceBreakdown, Order } from '@/types';
import {
  getDashboardStats,
  getRevenueByDateRange,
  getServiceBreakdown,
  getOrders,
} from '@/lib/db/operations';
import { seedMockData } from '@/lib/mock-data';
import { formatCurrency, formatRelativeTime } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

const QRScanner = lazy(() => import('@/components/shared/QRScanner'));

const SERVICE_TYPE_LABELS: Record<string, string> = {
  kiloan: 'Kiloan',
  satuan: 'Satuan',
  dry_cleaning: 'Dry Clean',
  ironing_only: 'Setrika',
  shoes_bags: 'Sepatu/Tas',
};

const PIE_COLORS = ['#6366f1', '#06b6d4', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6'];

const STATUS_LABELS: Record<string, string> = {
  received: 'Diterima',
  washing: 'Dicuci',
  drying: 'Dikeringkan',
  ironing: 'Disetrika',
  ready: 'Siap Diambil',
  delivered: 'Diantar',
  completed: 'Selesai',
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: 'Belum Bayar',
  partial: 'Sebagian',
  paid: 'Lunas',
};

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [showScanner, setShowScanner] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueChart[]>([]);
  const [serviceData, setServiceData] = useState<ServiceBreakdown[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  const loadDashboard = useCallback(async () => {
    try {
      await seedMockData();

      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 86400000);

      const [dashStats, revenue, breakdown, recent] = await Promise.all([
        getDashboardStats(),
        getRevenueByDateRange(weekAgo.toISOString(), now.toISOString()),
        getServiceBreakdown(),
        getOrders({ limit: 10 }),
      ]);

      setStats(dashStats);
      setRevenueData(revenue);
      setServiceData(breakdown);
      setRecentOrders(recent);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="mt-1 h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><Skeleton className="h-5 w-40" /></CardHeader>
            <CardContent><Skeleton className="h-64 w-full" /></CardContent>
          </Card>
          <Card>
            <CardHeader><Skeleton className="h-5 w-40" /></CardHeader>
            <CardContent>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="mb-3 h-12 w-full" />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Pendapatan Hari Ini',
      value: formatCurrency(stats?.today_revenue ?? 0),
      icon: DollarSign,
      trend: stats?.today_revenue && stats.today_revenue > 0,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Pesanan Hari Ini',
      value: String(stats?.today_orders ?? 0),
      icon: ShoppingBag,
      trend: (stats?.today_orders ?? 0) > 0,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Sedang Diproses',
      value: String(stats?.pending_orders ?? 0),
      icon: Clock,
      trend: null,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Siap Diambil',
      value: String(stats?.ready_orders ?? 0),
      icon: CheckCircle,
      trend: null,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
  ];

  const pieData = serviceData.map((s) => ({
    name: SERVICE_TYPE_LABELS[s.service_type] || s.service_type,
    value: s.count,
    revenue: s.revenue,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Dashboard</h2>
          <p className="text-sm text-muted-foreground">
            Ringkasan bisnis laundry Anda
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => router.push('/orders/new')}>
            <Plus className="mr-2 h-4 w-4" />
            Pesanan Baru
          </Button>
          <Button variant="outline" onClick={() => router.push('/orders')}>
            <QrCode className="mr-2 h-4 w-4" />
            Scan QR
          </Button>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={cn('rounded-lg p-2', card.bg)}>
                <card.icon className={cn('h-4 w-4', card.color)} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              {card.trend !== null && (
                <p className="mt-1 flex items-center text-xs text-muted-foreground">
                  {card.trend ? (
                    <TrendingUp className="mr-1 h-3 w-3 text-emerald-500" />
                  ) : (
                    <TrendingDown className="mr-1 h-3 w-3 text-red-500" />
                  )}
                  Hari ini
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Monthly Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pendapatan Bulanan
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats?.monthly_revenue ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pengeluaran Bulanan
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats?.monthly_expenses ?? 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Grafik Pendapatan (7 Hari)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d: string) => {
                      const date = new Date(d);
                      return `${date.getDate()}/${date.getMonth() + 1}`;
                    }}
                    className="text-xs"
                  />
                  <YAxis
                    tickFormatter={(v: number) =>
                      v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : v >= 1000 ? `${(v / 1000).toFixed(0)}rb` : String(v)
                    }
                    className="text-xs"
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(Number(value)), 'Pendapatan']}
                    labelFormatter={(label) => new Date(String(label)).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Service Breakdown Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Per Jenis Layanan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [Number(value), String(name)]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Pesanan Terbaru</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/orders')}
          >
            Lihat Semua
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          {/* Desktop table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Pesanan</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pembayaran</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow
                    key={order.id}
                    className="cursor-pointer"
                    onClick={() => router.push(`/orders/${order.id}`)}
                  >
                    <TableCell className="font-medium">
                      {order.order_number}
                    </TableCell>
                    <TableCell>{order.customer?.name || '-'}</TableCell>
                    <TableCell>
                      <Badge variant={order.status as 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'delivered' | 'completed'}>
                        {STATUS_LABELS[order.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={order.payment_status as 'unpaid' | 'partial' | 'paid'}>
                        {PAYMENT_STATUS_LABELS[order.payment_status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatRelativeTime(order.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
                {recentOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      Belum ada pesanan
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:bg-muted/50"
                onClick={() => router.push(`/orders/${order.id}`)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{order.order_number}</span>
                    <Badge variant={order.status as 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'delivered' | 'completed'}>
                      {STATUS_LABELS[order.status]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground truncate">
                    {order.customer?.name || '-'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatRelativeTime(order.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">{formatCurrency(order.total)}</p>
                  <Badge variant={order.payment_status as 'unpaid' | 'partial' | 'paid'} className="mt-1">
                    {PAYMENT_STATUS_LABELS[order.payment_status]}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
