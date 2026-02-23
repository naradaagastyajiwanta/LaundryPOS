'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Plus,
  Search,
  MoreVertical,
  Eye,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { Order, OrderStatus } from '@/types';
import { getOrders, updateOrderStatus } from '@/lib/db/operations';
import { seedMockData } from '@/lib/mock-data';
import { formatCurrency, formatRelativeTime } from '@/lib/utils/format';
import { useAppStore } from '@/lib/store';
import { useToast } from '@/components/ui/toast';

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

const NEXT_STATUS: Record<string, OrderStatus> = {
  received: 'washing',
  washing: 'drying',
  drying: 'ironing',
  ironing: 'ready',
  ready: 'delivered',
  delivered: 'completed',
};

const ITEMS_PER_PAGE = 15;

type StatusFilter = 'all' | OrderStatus;

export default function OrdersPage() {
  const router = useRouter();
  const { currentUser } = useAppStore();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalFiltered, setTotalFiltered] = useState(0);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      await seedMockData();

      const filters: Parameters<typeof getOrders>[0] = {
        limit: ITEMS_PER_PAGE,
        offset: page * ITEMS_PER_PAGE,
      };
      if (statusFilter !== 'all') {
        filters.status = statusFilter;
      }
      if (searchQuery.trim()) {
        filters.search = searchQuery.trim();
      }

      const result = await getOrders(filters);
      setOrders(result);

      // Get total count for pagination
      const allFiltered = await getOrders({
        ...filters,
        limit: 9999,
        offset: 0,
      });
      setTotalFiltered(allFiltered.length);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    setPage(0);
  }, [statusFilter, searchQuery]);

  const handleUpdateStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, nextStatus, currentUser?.id || 'user-owner-1');
      toast({
        title: 'Status diperbarui',
        description: `Status berubah ke ${STATUS_LABELS[nextStatus]}`,
        variant: 'success',
      });
      loadOrders();
    } catch (error) {
      console.error('Failed to update status:', error);
      toast({
        title: 'Gagal memperbarui status',
        variant: 'error',
      });
    }
  };

  const totalPages = Math.ceil(totalFiltered / ITEMS_PER_PAGE);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Daftar Pesanan</h2>
          <p className="text-sm text-muted-foreground">
            {totalFiltered} pesanan ditemukan
          </p>
        </div>
        <Button onClick={() => router.push('/orders/new')}>
          <Plus className="mr-2 h-4 w-4" />
          Pesanan Baru
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari no. pesanan atau nama pelanggan..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Status tabs */}
      <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
        <TabsList className="w-full flex-wrap h-auto gap-1">
          <TabsTrigger value="all" className="min-h-[36px]">Semua</TabsTrigger>
          <TabsTrigger value="received" className="min-h-[36px]">Diterima</TabsTrigger>
          <TabsTrigger value="washing" className="min-h-[36px]">Dicuci</TabsTrigger>
          <TabsTrigger value="drying" className="min-h-[36px]">Dikeringkan</TabsTrigger>
          <TabsTrigger value="ironing" className="min-h-[36px]">Disetrika</TabsTrigger>
          <TabsTrigger value="ready" className="min-h-[36px]">Siap Ambil</TabsTrigger>
          <TabsTrigger value="completed" className="min-h-[36px]">Selesai</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Loading */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">Tidak ada pesanan ditemukan</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setStatusFilter('all');
                setSearchQuery('');
              }}
            >
              Reset Filter
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Pesanan</TableHead>
                    <TableHead>Pelanggan</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Pembayaran</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Waktu</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow
                      key={order.id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/orders/${order.id}`)}
                    >
                      <TableCell className="font-medium">
                        {order.order_number}
                      </TableCell>
                      <TableCell>{order.customer?.name || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {order.items.length} item
                        {order.total_weight ? ` (${order.total_weight} kg)` : ''}
                      </TableCell>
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
                      <TableCell className="text-sm text-muted-foreground">
                        {formatRelativeTime(order.created_at)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            className="rounded-md p-1 hover:bg-muted"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/orders/${order.id}`);
                            }}>
                              <Eye className="mr-2 h-4 w-4" />
                              Lihat Detail
                            </DropdownMenuItem>
                            {NEXT_STATUS[order.status] && (
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateStatus(order.id, NEXT_STATUS[order.status]);
                              }}>
                                <ArrowUpRight className="mr-2 h-4 w-4" />
                                Update: {STATUS_LABELS[NEXT_STATUS[order.status]]}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <Card
                key={order.id}
                className="cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => router.push(`/orders/${order.id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold">{order.order_number}</span>
                        <Badge variant={order.status as 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'delivered' | 'completed'}>
                          {STATUS_LABELS[order.status]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {order.customer?.name || 'Tanpa nama'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.items.length} item
                        {order.total_weight ? ` - ${order.total_weight} kg` : ''}
                        {' | '}
                        {formatRelativeTime(order.created_at)}
                      </p>
                    </div>
                    <div className="text-right ml-3">
                      <p className="font-bold">{formatCurrency(order.total)}</p>
                      <Badge variant={order.payment_status as 'unpaid' | 'partial' | 'paid'} className="mt-1">
                        {PAYMENT_STATUS_LABELS[order.payment_status]}
                      </Badge>
                    </div>
                  </div>
                  {NEXT_STATUS[order.status] && (
                    <div className="mt-3 flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateStatus(order.id, NEXT_STATUS[order.status]);
                        }}
                      >
                        <ArrowUpRight className="mr-1 h-3 w-3" />
                        {STATUS_LABELS[NEXT_STATUS[order.status]]}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Halaman {page + 1} dari {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Selanjutnya
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
