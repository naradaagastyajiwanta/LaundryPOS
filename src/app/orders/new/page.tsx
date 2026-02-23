'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Trash2,
  Search,
  User,
  Package,
  FileText,
  CreditCard,
  Check,
  Star,
  Printer,
  MessageCircle,
  Weight,
} from 'lucide-react';
import type {
  Customer,
  Service,
  ServiceType,
  ServiceSpeed,
  PaymentMethod,
  OrderItem,
} from '@/types';
import {
  getCustomers,
  createCustomer,
  getServices,
  createOrder,
  validatePromo,
  createPayment,
  deductDeposit,
} from '@/lib/db/operations';
import { seedMockData } from '@/lib/mock-data';
import { formatCurrency, formatWeight } from '@/lib/utils/format';
import { generateOrderQR } from '@/lib/utils/qrcode-utils';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store';

const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  kiloan: 'Kiloan',
  satuan: 'Satuan',
  dry_cleaning: 'Dry Cleaning',
  ironing_only: 'Setrika',
  shoes_bags: 'Sepatu & Tas',
};

const SPEED_LABELS: Record<ServiceSpeed, string> = {
  economy: 'Ekonomi',
  regular: 'Reguler',
  express: 'Express',
};

const SPEED_MULTIPLIER: Record<ServiceSpeed, number> = {
  economy: 0.8,
  regular: 1,
  express: 1.5,
};

const SPEED_DAYS: Record<ServiceSpeed, number> = {
  economy: 5,
  regular: 3,
  express: 1,
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  transfer: 'Transfer Bank',
  qris: 'QRIS',
  ewallet: 'E-Wallet',
  deposit: 'Saldo Deposit',
};

interface CartItem {
  tempId: string;
  service: Service;
  quantity: number;
  weight: number;
  notes: string;
}

const STEPS = [
  { label: 'Pelanggan', icon: User },
  { label: 'Item', icon: Package },
  { label: 'Detail', icon: FileText },
  { label: 'Bayar', icon: CreditCard },
];

export default function NewOrderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { currentUser } = useAppStore();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);

  // Step 1: Customer
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  // Step 2: Items
  const [services, setServices] = useState<Service[]>([]);
  const [serviceTab, setServiceTab] = useState<ServiceType>('kiloan');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Step 3: Details
  const [speed, setSpeed] = useState<ServiceSpeed>('regular');
  const [pickupDelivery, setPickupDelivery] = useState(false);
  const [pickupAddress, setPickupAddress] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoId, setPromoId] = useState<string | undefined>();
  const [promoMessage, setPromoMessage] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  // Step 4: Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [payNow, setPayNow] = useState(true);

  // After creation
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      await seedMockData();
      const [customerList, serviceList] = await Promise.all([
        getCustomers(),
        getServices(),
      ]);
      setCustomers(customerList);
      setServices(serviceList);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers.slice(0, 10);
    const s = customerSearch.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(s) ||
        c.phone.includes(s)
    ).slice(0, 10);
  }, [customers, customerSearch]);

  // Services grouped by type
  const servicesByType = useMemo(() => {
    const map = new Map<ServiceType, Service[]>();
    for (const s of services) {
      if (!s.is_active) continue;
      const list = map.get(s.type) || [];
      list.push(s);
      map.set(s.type, list);
    }
    return map;
  }, [services]);

  const availableTypes = useMemo(
    () => Array.from(servicesByType.keys()),
    [servicesByType]
  );

  // Calculations
  const rawSubtotal = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const isWeight = item.service.type === 'kiloan' || item.service.type === 'ironing_only';
      return sum + (isWeight ? item.service.price * item.weight : item.service.price * item.quantity);
    }, 0);
  }, [cartItems]);

  const adjustedSubtotal = Math.round(rawSubtotal * SPEED_MULTIPLIER[speed]);

  const memberDiscount = useMemo(() => {
    if (!selectedCustomer?.is_member) return 0;
    return Math.round(adjustedSubtotal * (selectedCustomer.member_discount / 100));
  }, [selectedCustomer, adjustedSubtotal]);

  const totalDiscount = memberDiscount + promoDiscount;
  const total = Math.max(0, adjustedSubtotal - totalDiscount);

  const totalWeight = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.weight || 0), 0);
  }, [cartItems]);

  const estimatedCompletion = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + SPEED_DAYS[speed]);
    return date;
  }, [speed]);

  // Handlers
  const handleCreateCustomer = async () => {
    if (!newCustomerForm.name || !newCustomerForm.phone) {
      toast({ title: 'Nama dan telepon wajib diisi', variant: 'warning' });
      return;
    }
    try {
      const customer = await createCustomer({
        name: newCustomerForm.name,
        phone: newCustomerForm.phone,
        email: newCustomerForm.email || undefined,
        address: newCustomerForm.address || undefined,
        is_member: false,
        member_discount: 0,
        deposit_balance: 0,
      });
      setCustomers((prev) => [customer, ...prev]);
      setSelectedCustomer(customer);
      setShowNewCustomer(false);
      setNewCustomerForm({ name: '', phone: '', email: '', address: '' });
      toast({ title: 'Pelanggan berhasil ditambah', variant: 'success' });
    } catch (error) {
      console.error(error);
      toast({ title: 'Gagal menambah pelanggan', variant: 'error' });
    }
  };

  const addToCart = (service: Service) => {
    const isWeight = service.type === 'kiloan' || service.type === 'ironing_only';
    setCartItems((prev) => [
      ...prev,
      {
        tempId: `${Date.now()}-${Math.random()}`,
        service,
        quantity: isWeight ? 1 : 1,
        weight: isWeight ? 1 : 0,
        notes: '',
      },
    ]);
  };

  const updateCartItem = (tempId: string, updates: Partial<CartItem>) => {
    setCartItems((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, ...updates } : item))
    );
  };

  const removeCartItem = (tempId: string) => {
    setCartItems((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const handleValidatePromo = async () => {
    if (!promoCode.trim()) return;
    const result = await validatePromo(promoCode.trim(), adjustedSubtotal);
    if (result.valid) {
      setPromoDiscount(result.discount);
      setPromoId(result.promo?.id);
      setPromoMessage(`Diskon ${formatCurrency(result.discount)} diterapkan!`);
      toast({ title: 'Promo berhasil diterapkan!', variant: 'success' });
    } else {
      setPromoDiscount(0);
      setPromoId(undefined);
      setPromoMessage(result.message || 'Promo tidak valid');
      toast({ title: result.message || 'Promo tidak valid', variant: 'error' });
    }
  };

  const handleSubmitOrder = async () => {
    if (!selectedCustomer || cartItems.length === 0) return;
    setSubmitting(true);

    try {
      const userId = currentUser?.id || 'user-owner-1';

      const items: Omit<OrderItem, 'id' | 'order_id'>[] = cartItems.map((ci) => {
        const isWeight = ci.service.type === 'kiloan' || ci.service.type === 'ironing_only';
        const unitPrice = Math.round(ci.service.price * SPEED_MULTIPLIER[speed]);
        return {
          service_id: ci.service.id,
          quantity: ci.quantity,
          weight: isWeight ? ci.weight : undefined,
          unit_price: unitPrice,
          subtotal: isWeight ? Math.round(unitPrice * ci.weight) : unitPrice * ci.quantity,
          notes: ci.notes || undefined,
        };
      });

      const order = await createOrder(
        {
          customer_id: selectedCustomer.id,
          items: [],
          status: 'received',
          service_speed: speed,
          total_weight: totalWeight > 0 ? parseFloat(totalWeight.toFixed(1)) : undefined,
          subtotal: adjustedSubtotal,
          discount_amount: totalDiscount,
          promo_id: promoId,
          total,
          payment_method: payNow ? paymentMethod : undefined,
          payment_status: payNow ? 'paid' : 'unpaid',
          paid_amount: payNow ? total : 0,
          notes: orderNotes || undefined,
          pickup_delivery: pickupDelivery,
          pickup_address: pickupDelivery ? pickupAddress : undefined,
          estimated_completion: estimatedCompletion.toISOString(),
          created_by: userId,
        },
        items
      );

      // Process payment
      if (payNow && total > 0) {
        if (paymentMethod === 'deposit') {
          await deductDeposit(selectedCustomer.id, total, order.id, userId);
        } else {
          await createPayment({
            order_id: order.id,
            amount: total,
            method: paymentMethod,
            received_by: userId,
          });
        }
      }

      // Generate QR
      const qr = await generateOrderQR(order.id, order.order_number);
      setQrDataUrl(qr);
      setCreatedOrderId(order.id);
      setCreatedOrderNumber(order.order_number);
      setStep(4); // Success step
    } catch (error) {
      console.error('Failed to create order:', error);
      toast({
        title: 'Gagal membuat pesanan',
        description: String(error),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 0: return !!selectedCustomer;
      case 1: return cartItems.length > 0;
      case 2: return true;
      case 3: return true;
      default: return false;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-2xl font-bold">Pesanan Baru</h2>
        </div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><div className="h-32 animate-pulse rounded bg-muted" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  // ===== SUCCESS SCREEN =====
  if (step === 4 && createdOrderId) {
    return (
      <div className="mx-auto max-w-md space-y-6 py-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <Check className="h-8 w-8 text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Pesanan Berhasil!</h2>
          <p className="mt-1 text-muted-foreground">
            No. Pesanan: <span className="font-semibold">{createdOrderNumber}</span>
          </p>
        </div>

        {qrDataUrl && (
          <div className="flex justify-center">
            <img src={qrDataUrl} alt="Order QR Code" className="h-40 w-40 rounded-lg border p-2" />
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          Scan QR code ini untuk tracking pesanan
        </p>

        <div className="flex flex-col gap-2">
          <Button variant="outline" onClick={() => router.push(`/orders/${createdOrderId}`)}>
            <Printer className="mr-2 h-4 w-4" />
            Lihat Detail & Cetak Struk
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (selectedCustomer?.phone) {
                const message = encodeURIComponent(
                  `Halo ${selectedCustomer.name}, pesanan Anda *${createdOrderNumber}* telah kami terima. Total: ${formatCurrency(total)}. Estimasi selesai: ${estimatedCompletion.toLocaleDateString('id-ID')}. Terima kasih!`
                );
                window.open(`https://wa.me/62${selectedCustomer.phone.replace(/^0/, '')}?text=${message}`, '_blank');
              }
            }}
          >
            <MessageCircle className="mr-2 h-4 w-4" />
            Kirim Notifikasi WhatsApp
          </Button>
          <Separator />
          <Button onClick={() => {
            setStep(0);
            setSelectedCustomer(null);
            setCartItems([]);
            setPromoCode('');
            setPromoDiscount(0);
            setPromoId(undefined);
            setOrderNotes('');
            setCreatedOrderId(null);
          }}>
            <Plus className="mr-2 h-4 w-4" />
            Buat Pesanan Lagi
          </Button>
          <Button variant="ghost" onClick={() => router.push('/orders')}>
            Kembali ke Daftar Pesanan
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => step > 0 ? setStep(step - 1) : router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-xl font-bold">Pesanan Baru</h2>
          <p className="text-sm text-muted-foreground">
            Langkah {step + 1} dari 4
          </p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => (
          <div key={i} className="flex flex-1 items-center">
            <button
              onClick={() => i < step && setStep(i)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors w-full justify-center',
                i === step && 'bg-primary text-primary-foreground',
                i < step && 'bg-primary/10 text-primary cursor-pointer hover:bg-primary/20',
                i > step && 'bg-muted text-muted-foreground'
              )}
            >
              <s.icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < STEPS.length - 1 && (
              <div className={cn('mx-1 h-0.5 w-4 shrink-0', i < step ? 'bg-primary' : 'bg-muted')} />
            )}
          </div>
        ))}
      </div>

      {/* ===== STEP 1: CUSTOMER ===== */}
      {step === 0 && (
        <div className="space-y-4">
          {selectedCustomer ? (
            <Card className="border-primary">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold">{selectedCustomer.name}</p>
                      {selectedCustomer.is_member && (
                        <Badge variant="default" className="gap-1">
                          <Star className="h-3 w-3" /> Member
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                    {selectedCustomer.is_member && (
                      <p className="mt-1 text-sm">
                        Deposit: <span className="font-semibold">{formatCurrency(selectedCustomer.deposit_balance)}</span>
                        {' | '}
                        Diskon: <span className="font-semibold">{selectedCustomer.member_discount}%</span>
                      </p>
                    )}
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setSelectedCustomer(null)}>
                    Ganti
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari nama atau nomor telepon..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="space-y-2">
                {filteredCustomers.map((c) => (
                  <Card
                    key={c.id}
                    className="cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => setSelectedCustomer(c)}
                  >
                    <CardContent className="flex items-center justify-between p-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{c.name}</p>
                          {c.is_member && (
                            <Badge variant="default" className="gap-1 text-[10px] px-1.5 py-0">
                              <Star className="h-2.5 w-2.5" /> Member
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{c.phone}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{c.total_orders} pesanan</p>
                    </CardContent>
                  </Card>
                ))}

                {filteredCustomers.length === 0 && customerSearch && (
                  <p className="text-center text-sm text-muted-foreground py-4">
                    Pelanggan tidak ditemukan
                  </p>
                )}
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowNewCustomer(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Tambah Pelanggan Baru
              </Button>
            </>
          )}

          {/* New Customer Dialog */}
          <Dialog open={showNewCustomer} onOpenChange={setShowNewCustomer}>
            <DialogContent onClose={() => setShowNewCustomer(false)}>
              <DialogHeader>
                <DialogTitle>Pelanggan Baru</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Nama *</Label>
                  <Input
                    value={newCustomerForm.name}
                    onChange={(e) => setNewCustomerForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Nama pelanggan"
                  />
                </div>
                <div>
                  <Label>Telepon *</Label>
                  <Input
                    value={newCustomerForm.phone}
                    onChange={(e) => setNewCustomerForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="08xxxxxxxxxx"
                    type="tel"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    value={newCustomerForm.email}
                    onChange={(e) => setNewCustomerForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="email@contoh.com"
                    type="email"
                  />
                </div>
                <div>
                  <Label>Alamat</Label>
                  <Textarea
                    value={newCustomerForm.address}
                    onChange={(e) => setNewCustomerForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="Alamat lengkap"
                    rows={2}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowNewCustomer(false)}>
                  Batal
                </Button>
                <Button onClick={handleCreateCustomer}>Simpan</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* ===== STEP 2: ITEMS ===== */}
      {step === 1 && (
        <div className="space-y-4">
          {/* Service type tabs */}
          <Tabs value={serviceTab} onValueChange={(v) => setServiceTab(v as ServiceType)}>
            <TabsList className="w-full flex-wrap h-auto gap-1">
              {availableTypes.map((type) => (
                <TabsTrigger key={type} value={type} className="min-h-[36px] text-xs">
                  {SERVICE_TYPE_LABELS[type]}
                </TabsTrigger>
              ))}
            </TabsList>

            {availableTypes.map((type) => (
              <TabsContent key={type} value={type}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(servicesByType.get(type) || []).map((service) => {
                    const isWeight = type === 'kiloan' || type === 'ironing_only';
                    return (
                      <Card
                        key={service.id}
                        className="cursor-pointer hover:border-primary/50 transition-colors"
                        onClick={() => addToCart(service)}
                      >
                        <CardContent className="flex items-center justify-between p-3">
                          <div>
                            <p className="font-medium text-sm">{service.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(service.price)}/{isWeight ? 'kg' : service.unit}
                              {' | '}
                              {SPEED_LABELS[service.speed]}
                            </p>
                          </div>
                          <Button size="sm" variant="ghost">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {/* Cart */}
          {cartItems.length > 0 && (
            <>
              <Separator />
              <div>
                <h3 className="mb-2 font-semibold">
                  Keranjang ({cartItems.length} item)
                </h3>
                <div className="space-y-2">
                  {cartItems.map((item) => {
                    const isWeight = item.service.type === 'kiloan' || item.service.type === 'ironing_only';
                    const itemTotal = isWeight
                      ? item.service.price * item.weight
                      : item.service.price * item.quantity;

                    return (
                      <Card key={item.tempId}>
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm">{item.service.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(item.service.price)}/{isWeight ? 'kg' : item.service.unit}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {isWeight ? (
                                <div className="flex items-center gap-1">
                                  <Weight className="h-3 w-3 text-muted-foreground" />
                                  <Input
                                    type="number"
                                    min="0.1"
                                    step="0.1"
                                    value={item.weight}
                                    onChange={(e) =>
                                      updateCartItem(item.tempId, {
                                        weight: Math.max(0.1, parseFloat(e.target.value) || 0.1),
                                      })
                                    }
                                    className="h-8 w-20 text-center text-sm"
                                  />
                                  <span className="text-xs text-muted-foreground">kg</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 w-8 p-0"
                                    onClick={() =>
                                      updateCartItem(item.tempId, {
                                        quantity: Math.max(1, item.quantity - 1),
                                      })
                                    }
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <span className="w-8 text-center text-sm font-medium">
                                    {item.quantity}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 w-8 p-0"
                                    onClick={() =>
                                      updateCartItem(item.tempId, {
                                        quantity: item.quantity + 1,
                                      })
                                    }
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-destructive"
                                onClick={() => removeCartItem(item.tempId)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                          <div className="mt-1 flex items-center justify-between">
                            <Input
                              placeholder="Catatan item..."
                              value={item.notes}
                              onChange={(e) =>
                                updateCartItem(item.tempId, { notes: e.target.value })
                              }
                              className="h-7 text-xs"
                            />
                            <span className="ml-3 whitespace-nowrap text-sm font-semibold">
                              {formatCurrency(itemTotal)}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Running total */}
          <Card className="bg-muted/50">
            <CardContent className="flex items-center justify-between p-3">
              <span className="text-sm font-medium">Subtotal</span>
              <span className="text-lg font-bold">{formatCurrency(rawSubtotal)}</span>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ===== STEP 3: DETAILS ===== */}
      {step === 2 && (
        <div className="space-y-4">
          {/* Speed Selection */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Kecepatan Layanan</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2">
              {(['economy', 'regular', 'express'] as ServiceSpeed[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={cn(
                    'rounded-lg border p-3 text-center transition-colors',
                    speed === s ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                  )}
                >
                  <p className="text-sm font-medium">{SPEED_LABELS[s]}</p>
                  <p className="text-xs text-muted-foreground">
                    {SPEED_DAYS[s]} hari
                  </p>
                  <p className="text-xs font-semibold mt-1">
                    {s === 'economy' ? '-20%' : s === 'express' ? '+50%' : 'Normal'}
                  </p>
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Pickup & Delivery */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-medium">Antar Jemput</Label>
                <Switch checked={pickupDelivery} onCheckedChange={setPickupDelivery} />
              </div>
              {pickupDelivery && (
                <Textarea
                  placeholder="Alamat antar/jemput..."
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  rows={2}
                />
              )}
            </CardContent>
          </Card>

          {/* Promo Code */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <Label className="font-medium">Kode Promo</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Masukkan kode promo"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                />
                <Button variant="outline" onClick={handleValidatePromo}>
                  Terapkan
                </Button>
              </div>
              {promoMessage && (
                <p className={cn(
                  'text-xs',
                  promoDiscount > 0 ? 'text-green-600' : 'text-red-500'
                )}>
                  {promoMessage}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardContent className="p-4">
              <Label className="font-medium">Catatan Pesanan</Label>
              <Textarea
                className="mt-2"
                placeholder="Catatan tambahan untuk pesanan ini..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                rows={2}
              />
            </CardContent>
          </Card>

          {/* Estimated completion */}
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Estimasi Selesai</span>
                <span className="font-medium">
                  {estimatedCompletion.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ===== STEP 4: PAYMENT ===== */}
      {step === 3 && (
        <div className="space-y-4">
          {/* Order Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Ringkasan Pesanan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {cartItems.map((item) => {
                const isWeight = item.service.type === 'kiloan' || item.service.type === 'ironing_only';
                const itemTotal = isWeight
                  ? Math.round(item.service.price * SPEED_MULTIPLIER[speed] * item.weight)
                  : Math.round(item.service.price * SPEED_MULTIPLIER[speed] * item.quantity);

                return (
                  <div key={item.tempId} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {item.service.name}
                      {isWeight ? ` (${formatWeight(item.weight)})` : ` x${item.quantity}`}
                    </span>
                    <span>{formatCurrency(itemTotal)}</span>
                  </div>
                );
              })}
              <Separator />
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>{formatCurrency(adjustedSubtotal)}</span>
              </div>
              {memberDiscount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Diskon Member ({selectedCustomer?.member_discount}%)</span>
                  <span>-{formatCurrency(memberDiscount)}</span>
                </div>
              )}
              {promoDiscount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Diskon Promo</span>
                  <span>-{formatCurrency(promoDiscount)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Pay now / later */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Label className="font-medium">Bayar Sekarang</Label>
                <Switch checked={payNow} onCheckedChange={setPayNow} />
              </div>
              {!payNow && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Pembayaran akan dilakukan saat pengambilan
                </p>
              )}
            </CardContent>
          </Card>

          {/* Payment method */}
          {payNow && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Metode Pembayaran</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][]).map(
                  ([method, label]) => {
                    const isDeposit = method === 'deposit';
                    const insufficientDeposit =
                      isDeposit && (selectedCustomer?.deposit_balance || 0) < total;

                    return (
                      <button
                        key={method}
                        disabled={insufficientDeposit}
                        onClick={() => setPaymentMethod(method)}
                        className={cn(
                          'rounded-lg border p-3 text-center text-sm transition-colors',
                          paymentMethod === method
                            ? 'border-primary bg-primary/5 font-medium'
                            : 'hover:bg-muted/50',
                          insufficientDeposit && 'opacity-50 cursor-not-allowed'
                        )}
                      >
                        {label}
                        {isDeposit && selectedCustomer?.is_member && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Saldo: {formatCurrency(selectedCustomer.deposit_balance)}
                          </p>
                        )}
                      </button>
                    );
                  }
                )}
              </CardContent>
            </Card>
          )}

          {/* Submit */}
          <Button
            className="w-full h-12 text-base"
            onClick={handleSubmitOrder}
            disabled={submitting}
          >
            {submitting ? 'Memproses...' : `Buat Pesanan - ${formatCurrency(total)}`}
          </Button>
        </div>
      )}

      {/* Bottom navigation (steps 0-3) */}
      {step < 4 && step !== 3 && (
        <div className="sticky bottom-20 lg:bottom-4 bg-background/95 backdrop-blur border-t pt-3 -mx-4 px-4 lg:-mx-6 lg:px-6">
          <div className="flex items-center justify-between">
            {cartItems.length > 0 && step > 0 && (
              <div>
                <p className="text-xs text-muted-foreground">Total Sementara</p>
                <p className="text-lg font-bold">{formatCurrency(total)}</p>
              </div>
            )}
            <div className="ml-auto flex gap-2">
              {step > 0 && (
                <Button variant="outline" onClick={() => setStep(step - 1)}>
                  Kembali
                </Button>
              )}
              <Button
                onClick={() => setStep(step + 1)}
                disabled={!canProceed()}
              >
                Selanjutnya
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
