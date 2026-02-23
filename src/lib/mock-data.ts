import { db } from '@/lib/db/offline';
import type {
  Customer,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistory,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Expense,
  ExpenseCategory,
  Promo,
  DepositTransaction,
  ServiceSpeed,
} from '@/types';

const customerNames = [
  'Andi Pratama', 'Siti Nurhaliza', 'Budi Santoso', 'Dewi Lestari',
  'Rudi Hartono', 'Putri Ayu', 'Agus Setiawan', 'Maya Sari',
  'Hendra Wijaya', 'Rina Fitriani', 'Dika Prabowo', 'Lina Mariani',
  'Fajar Nugroho', 'Ani Susanti', 'Bambang Kusumo', 'Ratna Dewi',
  'Irfan Hakim', 'Sri Wahyuni', 'Joko Widodo', 'Tuti Handayani',
  'Arief Hidayat', 'Nisa Amelia', 'Wahyu Saputra', 'Desi Ratnasari',
  'Tommy Kurniawan',
];

const addresses = [
  'Jl. Sudirman No. 45, Jakarta',
  'Jl. Merdeka No. 12, Bandung',
  'Jl. Gatot Subroto No. 78, Surabaya',
  'Jl. Ahmad Yani No. 33, Semarang',
  'Jl. Diponegoro No. 56, Yogyakarta',
  'Jl. Pahlawan No. 21, Malang',
  'Jl. Veteran No. 89, Medan',
  'Jl. Kartini No. 67, Denpasar',
];

const orderNotes = [
  'Pisahkan warna gelap dan terang',
  'Gunakan pewangi extra',
  'Jangan gunakan pemutih',
  'Setrika lipat rapi',
  'Handle with care - bahan silk',
  'Pelanggan akan ambil sendiri',
  'Kirim via ojol jika sudah selesai',
  '',
  '',
  '',
];

function randomId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function randomDate(daysBack: number): string {
  const now = new Date();
  const past = new Date(now.getTime() - Math.random() * daysBack * 86400000);
  return past.toISOString();
}

function randomDateRange(startDaysBack: number, endDaysBack: number): string {
  const now = new Date();
  const min = now.getTime() - startDaysBack * 86400000;
  const max = now.getTime() - endDaysBack * 86400000;
  return new Date(min + Math.random() * (max - min)).toISOString();
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const allStatuses: OrderStatus[] = ['received', 'washing', 'drying', 'ironing', 'ready', 'delivered', 'completed'];
const paymentMethods: PaymentMethod[] = ['cash', 'transfer', 'qris', 'ewallet', 'deposit'];
const expenseCategories: ExpenseCategory[] = ['detergent', 'electricity', 'water', 'rent', 'salary', 'equipment', 'other'];

export async function seedMockData() {
  // Check if already seeded
  const orderCount = await db.orders.count();
  if (orderCount > 10) return;

  const userId = 'user-owner-1';

  // Create customers
  const customers: Customer[] = customerNames.map((name, i) => {
    const isMember = i < 12;
    return {
      id: `cust-${i + 1}`,
      name,
      phone: `08${randomInt(10, 99)}${randomInt(1000, 9999)}${randomInt(100, 999)}`,
      email: i % 3 === 0 ? `${name.toLowerCase().replace(/\s/g, '.')}@email.com` : undefined,
      address: i % 2 === 0 ? pick(addresses) : undefined,
      is_member: isMember,
      member_discount: isMember ? 10 : 0,
      deposit_balance: isMember ? randomInt(0, 500000) : 0,
      total_orders: 0,
      total_spent: 0,
      notes: i % 5 === 0 ? 'Pelanggan setia' : undefined,
      created_at: randomDate(90),
      updated_at: randomDate(30),
    };
  });

  // Get services from DB
  const services = await db.services.toArray();
  if (services.length === 0) return;

  const kiloanServices = services.filter(s => s.type === 'kiloan');
  const satuanServices = services.filter(s => s.type === 'satuan');
  const dryCleanServices = services.filter(s => s.type === 'dry_cleaning');
  const ironingServices = services.filter(s => s.type === 'ironing_only');
  const shoesBagsServices = services.filter(s => s.type === 'shoes_bags');
  const allServiceGroups = [kiloanServices, satuanServices, dryCleanServices, ironingServices, shoesBagsServices].filter(g => g.length > 0);

  // Create orders (60 orders over last 30 days)
  const orders: Order[] = [];
  const orderItems: OrderItem[] = [];
  const statusHistories: OrderStatusHistory[] = [];
  const payments: Payment[] = [];

  for (let i = 0; i < 60; i++) {
    const orderId = `order-${i + 1}`;
    const customer = pick(customers);
    const createdAt = randomDateRange(30, 0);
    const dateStr = createdAt.slice(0, 10).replace(/-/g, '');
    const orderNumber = `ORD-${dateStr}-${String(i + 1).padStart(3, '0')}`;

    // Determine status based on age
    const ageInDays = (Date.now() - new Date(createdAt).getTime()) / 86400000;
    let status: OrderStatus;
    if (ageInDays > 7) {
      status = pick(['completed', 'completed', 'completed', 'delivered']);
    } else if (ageInDays > 3) {
      status = pick(['ready', 'completed', 'ironing', 'delivered']);
    } else if (ageInDays > 1) {
      status = pick(['washing', 'drying', 'ironing', 'ready']);
    } else {
      status = pick(['received', 'washing', 'received']);
    }

    const serviceGroup = pick(allServiceGroups);
    const itemCount = randomInt(1, 3);
    let subtotal = 0;
    const items: OrderItem[] = [];

    for (let j = 0; j < itemCount; j++) {
      const service = pick(serviceGroup);
      const isKiloan = service.type === 'kiloan' || service.type === 'ironing_only';
      const weight = isKiloan ? parseFloat((Math.random() * 8 + 1).toFixed(1)) : undefined;
      const quantity = isKiloan ? 1 : randomInt(1, 5);
      const unitPrice = service.price;
      const itemSubtotal = isKiloan ? Math.round(unitPrice * (weight || 1)) : unitPrice * quantity;

      const item: OrderItem = {
        id: `item-${orderId}-${j + 1}`,
        order_id: orderId,
        service_id: service.id,
        quantity,
        weight,
        unit_price: unitPrice,
        subtotal: itemSubtotal,
        notes: j === 0 && Math.random() > 0.7 ? pick(orderNotes) : undefined,
      };
      items.push(item);
      subtotal += itemSubtotal;
    }

    const speed: ServiceSpeed = pick(['regular', 'regular', 'regular', 'express', 'economy']);
    const speedMultiplier = speed === 'express' ? 1.5 : speed === 'economy' ? 0.8 : 1;
    subtotal = Math.round(subtotal * speedMultiplier);

    const discountAmount = customer.is_member ? Math.round(subtotal * 0.1) : 0;
    const total = subtotal - discountAmount;

    const isPaid = status === 'completed' || status === 'delivered' || Math.random() > 0.4;
    const paymentStatus: PaymentStatus = isPaid ? 'paid' : Math.random() > 0.7 ? 'partial' : 'unpaid';
    const paidAmount = paymentStatus === 'paid' ? total : paymentStatus === 'partial' ? Math.round(total * 0.5) : 0;
    const paymentMethod: PaymentMethod | undefined = paidAmount > 0 ? pick(paymentMethods) : undefined;

    const estDays = speed === 'express' ? 1 : speed === 'economy' ? 5 : 3;
    const estimatedCompletion = new Date(new Date(createdAt).getTime() + estDays * 86400000).toISOString();

    const totalWeight = items.reduce((sum, it) => sum + (it.weight || 0), 0) || undefined;

    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      customer_id: customer.id,
      items: [],
      status,
      service_speed: speed,
      total_weight: totalWeight,
      subtotal,
      discount_amount: discountAmount,
      total,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      paid_amount: paidAmount,
      notes: Math.random() > 0.6 ? pick(orderNotes.filter(n => n)) : undefined,
      pickup_delivery: Math.random() > 0.7,
      pickup_address: Math.random() > 0.7 ? pick(addresses) : undefined,
      estimated_completion: estimatedCompletion,
      completed_at: status === 'completed' ? new Date(new Date(createdAt).getTime() + estDays * 86400000 + Math.random() * 86400000).toISOString() : undefined,
      created_by: userId,
      assigned_to: Math.random() > 0.5 ? 'user-worker-1' : undefined,
      created_at: createdAt,
      updated_at: createdAt,
    };

    orders.push(order);
    orderItems.push(...items);

    // Update customer stats
    customer.total_orders += 1;
    customer.total_spent += total;

    // Create status history
    const statusIdx = allStatuses.indexOf(status);
    for (let s = 0; s <= statusIdx; s++) {
      const historyTime = new Date(new Date(createdAt).getTime() + s * 3600000 * randomInt(4, 12)).toISOString();
      statusHistories.push({
        id: `history-${orderId}-${s}`,
        order_id: orderId,
        status: allStatuses[s],
        changed_by: userId,
        created_at: historyTime,
      });
    }

    // Create payment if paid
    if (paidAmount > 0 && paymentMethod) {
      payments.push({
        id: `pay-${orderId}`,
        order_id: orderId,
        amount: paidAmount,
        method: paymentMethod,
        received_by: userId,
        created_at: createdAt,
      });
    }
  }

  // Create expenses
  const expenses: Expense[] = [];
  for (let i = 0; i < 25; i++) {
    const category = pick(expenseCategories);
    const amounts: Record<ExpenseCategory, [number, number]> = {
      detergent: [50000, 300000],
      electricity: [500000, 2000000],
      water: [200000, 800000],
      rent: [3000000, 5000000],
      salary: [2000000, 4000000],
      equipment: [100000, 1500000],
      other: [20000, 500000],
    };
    const [min, max] = amounts[category];
    const date = randomDateRange(30, 0);

    expenses.push({
      id: `exp-${i + 1}`,
      category,
      description: `${category.charAt(0).toUpperCase() + category.slice(1)} - ${new Date(date).toLocaleDateString('id-ID')}`,
      amount: randomInt(min, max),
      date: date.slice(0, 10),
      created_by: userId,
      created_at: date,
      updated_at: date,
    });
  }

  // Create promos
  const promos: Promo[] = [
    {
      id: 'promo-1',
      code: 'HEMAT20',
      name: 'Diskon 20%',
      type: 'percentage',
      value: 20,
      min_order: 50000,
      max_discount: 30000,
      start_date: new Date(Date.now() - 15 * 86400000).toISOString(),
      end_date: new Date(Date.now() + 30 * 86400000).toISOString(),
      is_active: true,
      usage_count: 12,
      max_usage: 100,
      created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    },
    {
      id: 'promo-2',
      code: 'BARU10K',
      name: 'Potongan Rp10.000',
      type: 'fixed_amount',
      value: 10000,
      min_order: 30000,
      start_date: new Date(Date.now() - 7 * 86400000).toISOString(),
      end_date: new Date(Date.now() + 60 * 86400000).toISOString(),
      is_active: true,
      usage_count: 5,
      max_usage: 50,
      created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    },
    {
      id: 'promo-3',
      code: 'EXPRESS50',
      name: 'Diskon Express 50%',
      type: 'percentage',
      value: 50,
      min_order: 100000,
      max_discount: 75000,
      start_date: new Date(Date.now() - 30 * 86400000).toISOString(),
      end_date: new Date(Date.now() - 1 * 86400000).toISOString(),
      is_active: false,
      usage_count: 45,
      max_usage: 50,
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ];

  // Seed all data in a transaction
  await db.transaction('rw', [
    db.customers,
    db.orders,
    db.orderItems,
    db.orderStatusHistory,
    db.payments,
    db.expenses,
    db.promos,
  ], async () => {
    await db.customers.bulkPut(customers);
    await db.orders.bulkPut(orders);
    await db.orderItems.bulkPut(orderItems);
    await db.orderStatusHistory.bulkPut(statusHistories);
    await db.payments.bulkPut(payments);
    await db.expenses.bulkPut(expenses);
    await db.promos.bulkPut(promos);
  });
}
