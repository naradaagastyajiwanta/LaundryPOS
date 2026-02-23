'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Crown,
  Wallet,
  ShoppingBag,
  DollarSign,
  Calendar,
  Plus,
  Edit,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
  Input,
  Label,
  Select,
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
  Separator,
  useToast,
} from '@/components/ui';
import {
  getCustomerById,
  updateCustomer,
  topUpDeposit,
  getDepositTransactions,
  getOrdersByCustomer,
} from '@/lib/db/operations';
import { formatCurrency, formatDateTime, formatDate } from '@/lib/utils/format';
import type { Customer, DepositTransaction, Order } from '@/types';

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const customerId = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [deposits, setDeposits] = useState<DepositTransaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpMethod, setTopUpMethod] = useState('cash');

  const loadData = async () => {
    setLoading(true);
    try {
      const [c, d, o] = await Promise.all([
        getCustomerById(customerId),
        getDepositTransactions(customerId),
        getOrdersByCustomer(customerId),
      ]);
      setCustomer(c || null);
      setDeposits(d);
      setOrders(o);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [customerId]);

  const handleTopUp = async () => {
    const amount = Number(topUpAmount);
    if (!amount || amount <= 0) {
      toast({ title: 'Masukkan jumlah yang valid', variant: 'error' });
      return;
    }
    try {
      await topUpDeposit(customerId, amount, 'owner', `Top up via ${topUpMethod}`);
      toast({ title: `Deposit berhasil ditambah ${formatCurrency(amount)}`, variant: 'success' });
      setTopUpOpen(false);
      setTopUpAmount('');
      loadData();
    } catch {
      toast({ title: 'Gagal top up deposit', variant: 'error' });
    }
  };

  const handleMakeMember = async () => {
    if (!customer) return;
    try {
      await updateCustomer(customer.id, { is_member: true, member_discount: 10 });
      toast({ title: 'Pelanggan berhasil dijadikan member', variant: 'success' });
      loadData();
    } catch {
      toast({ title: 'Gagal mengubah status member', variant: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground mb-4">Pelanggan tidak ditemukan</p>
        <Button variant="outline" onClick={() => router.push('/customers')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  const statusBadges: Record<string, string> = {
    received: 'received',
    washing: 'washing',
    drying: 'drying',
    ironing: 'ironing',
    ready: 'ready',
    delivered: 'delivered',
    completed: 'completed',
  };

  const statusLabels: Record<string, string> = {
    received: 'Diterima',
    washing: 'Dicuci',
    drying: 'Dikeringkan',
    ironing: 'Disetrika',
    ready: 'Siap Diambil',
    delivered: 'Diantar',
    completed: 'Selesai',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push('/customers')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-2xl font-bold">Detail Pelanggan</h2>
      </div>

      {/* Customer Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold">{customer.name}</h3>
                {customer.is_member ? (
                  <Badge variant="default">
                    <Crown className="mr-1 h-3 w-3" />
                    Member ({customer.member_discount}%)
                  </Badge>
                ) : (
                  <Badge variant="secondary">Non-Member</Badge>
                )}
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5" />
                  {customer.phone}
                </p>
                {customer.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5" />
                    {customer.email}
                  </p>
                )}
                {customer.address && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5" />
                    {customer.address}
                  </p>
                )}
              </div>
              {customer.notes && (
                <p className="text-sm italic text-muted-foreground">{customer.notes}</p>
              )}
            </div>
            <div className="flex gap-2">
              {!customer.is_member && (
                <Button variant="outline" size="sm" onClick={handleMakeMember}>
                  <Crown className="mr-1 h-4 w-4" />
                  Jadikan Member
                </Button>
              )}
              <Button size="sm" onClick={() => setTopUpOpen(true)}>
                <Plus className="mr-1 h-4 w-4" />
                Isi Saldo
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-50 p-2">
                <Wallet className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Saldo Deposit</p>
                <p className="text-lg font-bold">{formatCurrency(customer.deposit_balance)}</p>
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
                <p className="text-lg font-bold">{customer.total_orders}</p>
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
                <p className="text-xs text-muted-foreground">Total Belanja</p>
                <p className="text-lg font-bold">{formatCurrency(customer.total_spent)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-50 p-2">
                <Calendar className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pelanggan Sejak</p>
                <p className="text-lg font-bold">{formatDate(customer.created_at)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Order History & Deposit History */}
      <Tabs defaultValue="orders">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="orders">Riwayat Pesanan</TabsTrigger>
          <TabsTrigger value="deposits">Riwayat Deposit</TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <Card>
            <CardContent className="p-0">
              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. Pesanan</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Pembayaran</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Belum ada pesanan
                        </TableCell>
                      </TableRow>
                    ) : (
                      orders.map((o) => (
                        <TableRow key={o.id}>
                          <TableCell className="font-mono text-sm">{o.order_number}</TableCell>
                          <TableCell>{formatDateTime(o.created_at)}</TableCell>
                          <TableCell>
                            <Badge variant={statusBadges[o.status] as 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'delivered' | 'completed'}>
                              {statusLabels[o.status] || o.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={o.payment_status as 'unpaid' | 'partial' | 'paid'}>
                              {o.payment_status === 'paid' ? 'Lunas' : o.payment_status === 'partial' ? 'Sebagian' : 'Belum Bayar'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(o.total)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Cards */}
              <div className="space-y-2 p-4 md:hidden">
                {orders.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">Belum ada pesanan</p>
                ) : (
                  orders.map((o) => (
                    <div key={o.id} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm">{o.order_number}</span>
                        <Badge variant={statusBadges[o.status] as 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'delivered' | 'completed'}>
                          {statusLabels[o.status] || o.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{formatDateTime(o.created_at)}</span>
                        <span className="font-medium">{formatCurrency(o.total)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="deposits">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right">Jumlah</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deposits.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        Belum ada transaksi deposit
                      </TableCell>
                    </TableRow>
                  ) : (
                    deposits.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="text-sm">{formatDateTime(d.created_at)}</TableCell>
                        <TableCell>{d.description}</TableCell>
                        <TableCell className={`text-right font-medium ${d.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {d.amount >= 0 ? '+' : ''}{formatCurrency(Math.abs(d.amount))}
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(d.balance_after)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Top Up Dialog */}
      <Dialog open={topUpOpen} onOpenChange={setTopUpOpen}>
        <DialogContent onClose={() => setTopUpOpen(false)}>
          <DialogHeader>
            <DialogTitle>Isi Saldo Deposit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Saldo Saat Ini</Label>
              <p className="text-lg font-bold text-green-600">
                {formatCurrency(customer.deposit_balance)}
              </p>
            </div>
            <Separator />
            <div>
              <Label htmlFor="topup-amount">Jumlah Top Up</Label>
              <Input
                id="topup-amount"
                type="number"
                min={0}
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                placeholder="Masukkan jumlah"
              />
            </div>
            <div>
              <Label htmlFor="topup-method">Metode Pembayaran</Label>
              <Select
                id="topup-method"
                value={topUpMethod}
                onChange={(e) => setTopUpMethod(e.target.value)}
              >
                <option value="cash">Tunai</option>
                <option value="transfer">Transfer Bank</option>
                <option value="qris">QRIS</option>
                <option value="ewallet">E-Wallet</option>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTopUpOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleTopUp}>Isi Saldo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
