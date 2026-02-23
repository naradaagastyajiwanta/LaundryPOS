'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import {
  ArrowLeft,
  Printer,
  MessageCircle,
  ArrowUpRight,
  Clock,
  User,
  MapPin,
  Phone,
  Star,
  Check,
  QrCode,
} from 'lucide-react';
import type { Order, OrderStatus, OrderStatusHistory, Payment } from '@/types';
import {
  getOrderById,
  getOrderStatusHistory,
  getPaymentsByOrder,
  updateOrderStatus,
  getSettings,
} from '@/lib/db/operations';
import { seedMockData } from '@/lib/mock-data';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/utils/format';
import { generateOrderQR } from '@/lib/utils/qrcode-utils';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store';
import Receipt from '@/components/shared/Receipt';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string }> = {
  received: { label: 'Diterima', color: 'bg-blue-500' },
  washing: { label: 'Dicuci', color: 'bg-cyan-500' },
  drying: { label: 'Dikeringkan', color: 'bg-amber-500' },
  ironing: { label: 'Disetrika', color: 'bg-orange-500' },
  ready: { label: 'Siap Diambil', color: 'bg-green-500' },
  delivered: { label: 'Diantar', color: 'bg-purple-500' },
  completed: { label: 'Selesai', color: 'bg-gray-500' },
};

const ALL_STATUSES: OrderStatus[] = ['received', 'washing', 'drying', 'ironing', 'ready', 'delivered', 'completed'];

const NEXT_STATUS: Record<string, OrderStatus | undefined> = {
  received: 'washing',
  washing: 'drying',
  drying: 'ironing',
  ironing: 'ready',
  ready: 'delivered',
  delivered: 'completed',
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: 'Belum Bayar',
  partial: 'Bayar Sebagian',
  paid: 'Lunas',
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Tunai',
  transfer: 'Transfer Bank',
  qris: 'QRIS',
  ewallet: 'E-Wallet',
  deposit: 'Saldo Deposit',
};

const SPEED_LABELS: Record<string, string> = {
  economy: 'Ekonomi',
  regular: 'Reguler',
  express: 'Express',
};

export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;
  const { toast } = useToast();
  const { currentUser, settings: storeSettings } = useAppStore();
  const receiptRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [statusHistory, setStatusHistory] = useState<OrderStatusHistory[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [statusNotes, setStatusNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      await seedMockData();
      const [orderData, history, paymentList] = await Promise.all([
        getOrderById(orderId),
        getOrderStatusHistory(orderId),
        getPaymentsByOrder(orderId),
      ]);

      if (!orderData) {
        toast({ title: 'Pesanan tidak ditemukan', variant: 'error' });
        router.push('/orders');
        return;
      }

      setOrder(orderData);
      setStatusHistory(history);
      setPayments(paymentList);

      const qr = await generateOrderQR(orderData.id, orderData.order_number);
      setQrDataUrl(qr);
    } catch (error) {
      console.error('Failed to load order:', error);
    } finally {
      setLoading(false);
    }
  }, [orderId, router, toast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleUpdateStatus = async () => {
    if (!order) return;
    const nextStatus = NEXT_STATUS[order.status];
    if (!nextStatus) return;

    setUpdatingStatus(true);
    try {
      await updateOrderStatus(
        order.id,
        nextStatus,
        currentUser?.id || 'user-owner-1',
        statusNotes || undefined
      );
      toast({
        title: 'Status berhasil diperbarui',
        description: `Status berubah ke ${STATUS_CONFIG[nextStatus].label}`,
        variant: 'success',
      });
      setShowStatusDialog(false);
      setStatusNotes('');
      loadOrder();
    } catch (error) {
      console.error(error);
      toast({ title: 'Gagal memperbarui status', variant: 'error' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    if (!order?.customer?.phone) return;
    const status = STATUS_CONFIG[order.status].label;
    const message = encodeURIComponent(
      `Halo ${order.customer.name}, update pesanan Anda:\n\nNo: ${order.order_number}\nStatus: ${status}\nTotal: ${formatCurrency(order.total)}\n\nTerima kasih!`
    );
    const phone = order.customer.phone.replace(/^0/, '62');
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Skeleton className="h-8 w-48" />
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!order) return null;

  const currentStatusIndex = ALL_STATUSES.indexOf(order.status);
  const nextStatus = NEXT_STATUS[order.status];
  const settingsData = storeSettings || {
    store_name: 'LaundryPOS',
    store_address: '',
    store_phone: '',
    receipt_footer: 'Terima kasih!',
    whatsapp_notifications: true,
    default_member_discount: 10,
    currency: 'IDR',
    timezone: 'Asia/Jakarta',
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold">{order.order_number}</h2>
            <p className="text-sm text-muted-foreground">
              {formatDateTime(order.created_at)}
            </p>
          </div>
        </div>
        <Badge variant={order.status as 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'delivered' | 'completed'} className="text-sm">
          {STATUS_CONFIG[order.status].label}
        </Badge>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        {nextStatus && (
          <Button onClick={() => setShowStatusDialog(true)}>
            <ArrowUpRight className="mr-2 h-4 w-4" />
            Update: {STATUS_CONFIG[nextStatus].label}
          </Button>
        )}
        <Button variant="outline" onClick={handlePrint}>
          <Printer className="mr-2 h-4 w-4" />
          Cetak Struk
        </Button>
        {order.customer?.phone && (
          <Button variant="outline" onClick={handleWhatsApp}>
            <MessageCircle className="mr-2 h-4 w-4" />
            Kirim WA
          </Button>
        )}
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Status Pesanan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1 overflow-x-auto pb-2">
            {ALL_STATUSES.map((status, i) => {
              const isActive = i <= currentStatusIndex;
              const isCurrent = i === currentStatusIndex;
              const config = STATUS_CONFIG[status];

              return (
                <div key={status} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold',
                        isCurrent && `${config.color} text-white`,
                        isActive && !isCurrent && 'bg-green-100 text-green-700',
                        !isActive && 'bg-muted text-muted-foreground'
                      )}
                    >
                      {isActive && !isCurrent ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span className={cn(
                      'mt-1 text-[10px] whitespace-nowrap',
                      isCurrent ? 'font-semibold' : 'text-muted-foreground'
                    )}>
                      {config.label}
                    </span>
                  </div>
                  {i < ALL_STATUSES.length - 1 && (
                    <div
                      className={cn(
                        'mx-1 h-0.5 w-6 shrink-0',
                        i < currentStatusIndex ? 'bg-green-400' : 'bg-muted'
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* History details */}
          {statusHistory.length > 0 && (
            <div className="mt-4 space-y-2 border-t pt-3">
              {statusHistory.map((h) => (
                <div key={h.id} className="flex items-start gap-2 text-xs">
                  <div className={cn('mt-1 h-2 w-2 rounded-full shrink-0', STATUS_CONFIG[h.status]?.color || 'bg-gray-300')} />
                  <div>
                    <span className="font-medium">{STATUS_CONFIG[h.status]?.label || h.status}</span>
                    <span className="text-muted-foreground"> - {formatDateTime(h.created_at)}</span>
                    {h.notes && <p className="text-muted-foreground">{h.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer Info */}
      {order.customer && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="h-4 w-4" />
              Pelanggan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">{order.customer.name}</span>
              {order.customer.is_member && (
                <Badge variant="default" className="gap-1 text-[10px] px-1.5 py-0">
                  <Star className="h-2.5 w-2.5" /> Member
                </Badge>
              )}
            </div>
            {order.customer.phone && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <Phone className="h-3 w-3" /> {order.customer.phone}
              </p>
            )}
            {order.pickup_delivery && order.pickup_address && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3 w-3" /> {order.pickup_address}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Order Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Item Pesanan</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Desktop */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Layanan</TableHead>
                  <TableHead className="text-right">Qty/Berat</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.service?.name || 'Layanan'}</p>
                        {item.notes && (
                          <p className="text-xs text-muted-foreground">{item.notes}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {item.weight ? formatWeight(item.weight) : `${item.quantity} pcs`}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.unit_price)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile */}
          <div className="space-y-2 sm:hidden">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between rounded-lg border p-2.5">
                <div>
                  <p className="text-sm font-medium">{item.service?.name || 'Layanan'}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.weight ? formatWeight(item.weight) : `${item.quantity} pcs`}
                    {' x '}
                    {formatCurrency(item.unit_price)}
                  </p>
                  {item.notes && (
                    <p className="text-xs text-muted-foreground italic">{item.notes}</p>
                  )}
                </div>
                <span className="text-sm font-semibold">{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="mt-4 space-y-1.5 border-t pt-3">
            <div className="flex justify-between text-sm">
              <span>Kecepatan</span>
              <Badge variant="secondary">{SPEED_LABELS[order.service_speed] || order.service_speed}</Badge>
            </div>
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Diskon</span>
                <span>-{formatCurrency(order.discount_amount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Pembayaran</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm">Status</span>
            <Badge variant={order.payment_status as 'unpaid' | 'partial' | 'paid'}>
              {PAYMENT_STATUS_LABELS[order.payment_status]}
            </Badge>
          </div>
          {order.payment_method && (
            <div className="flex justify-between text-sm">
              <span>Metode</span>
              <span>{PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span>Dibayar</span>
            <span className="font-medium">{formatCurrency(order.paid_amount)}</span>
          </div>
          {order.paid_amount < order.total && (
            <div className="flex justify-between text-sm text-red-600">
              <span>Sisa</span>
              <span className="font-medium">{formatCurrency(order.total - order.paid_amount)}</span>
            </div>
          )}

          {payments.length > 0 && (
            <div className="mt-3 border-t pt-2 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Riwayat Pembayaran</p>
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">
                    {PAYMENT_METHOD_LABELS[p.method] || p.method} - {formatDateTime(p.created_at)}
                  </span>
                  <span>{formatCurrency(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* QR Code */}
      {qrDataUrl && (
        <Card>
          <CardContent className="flex flex-col items-center p-6">
            <QrCode className="mb-2 h-5 w-5 text-muted-foreground" />
            <img src={qrDataUrl} alt="QR Code" className="h-32 w-32 rounded-lg border p-1" />
            <p className="mt-2 text-xs text-muted-foreground">QR Code Tracking Pesanan</p>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      {order.notes && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Catatan</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{order.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Status Update Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent onClose={() => setShowStatusDialog(false)}>
          <DialogHeader>
            <DialogTitle>Update Status Pesanan</DialogTitle>
            <DialogDescription>
              Pesanan {order.order_number} akan diubah ke status{' '}
              <strong>{nextStatus ? STATUS_CONFIG[nextStatus].label : ''}</strong>
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label>Catatan (opsional)</Label>
            <Textarea
              className="mt-1"
              placeholder="Catatan perubahan status..."
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
              rows={2}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStatusDialog(false)}>
              Batal
            </Button>
            <Button onClick={handleUpdateStatus} disabled={updatingStatus}>
              {updatingStatus ? 'Memperbarui...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hidden receipt for printing */}
      <div className="hidden print:block">
        <Receipt ref={receiptRef} order={order} settings={settingsData} />
      </div>
    </div>
  );
}
