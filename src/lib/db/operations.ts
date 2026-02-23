import { db, addToSyncQueue } from '@/lib/db/offline';
import type {
  Order,
  OrderItem,
  OrderStatusHistory,
  Customer,
  Service,
  ServiceType,
  Expense,
  ExpenseCategory,
  Promo,
  Payment,
  DepositTransaction,
  AppSettings,
  DashboardStats,
  RevenueChart,
  ServiceBreakdown,
  OrderStatus,
  PaymentStatus,
} from '@/types';
import { v4 as uuid } from 'uuid';
import { generateOrderNumber } from '@/lib/utils/format';

// ==================== ORDERS ====================

export async function createOrder(
  data: Omit<Order, 'id' | 'order_number' | 'created_at' | 'updated_at'>,
  items: Omit<OrderItem, 'id' | 'order_id'>[]
): Promise<Order> {
  const now = new Date().toISOString();
  const orderId = uuid();
  const orderNumber = generateOrderNumber();

  const order: Order = {
    ...data,
    id: orderId,
    order_number: orderNumber,
    created_at: now,
    updated_at: now,
  };

  const orderItems: OrderItem[] = items.map((item) => ({
    ...item,
    id: uuid(),
    order_id: orderId,
  }));

  await db.transaction('rw', [db.orders, db.orderItems, db.orderStatusHistory, db.customers, db.syncQueue], async () => {
    await db.orders.add(order);
    await db.orderItems.bulkAdd(orderItems);

    // Add initial status history
    await db.orderStatusHistory.add({
      id: uuid(),
      order_id: orderId,
      status: order.status,
      changed_by: order.created_by,
      created_at: now,
    });

    // Update customer total_orders and total_spent
    const customer = await db.customers.get(order.customer_id);
    if (customer) {
      await db.customers.update(order.customer_id, {
        total_orders: customer.total_orders + 1,
        total_spent: customer.total_spent + order.total,
        updated_at: now,
      });
    }

    await addToSyncQueue('orders', orderId, 'create', order as unknown as Record<string, unknown>);
    for (const item of orderItems) {
      await addToSyncQueue('orderItems', item.id, 'create', item as unknown as Record<string, unknown>);
    }
  });

  return { ...order, items: orderItems };
}

export async function getOrders(filters?: {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  customer_id?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<Order[]> {
  let collection = db.orders.orderBy('created_at');

  let orders = await collection.reverse().toArray();

  if (filters?.status) {
    orders = orders.filter((o) => o.status === filters.status);
  }
  if (filters?.payment_status) {
    orders = orders.filter((o) => o.payment_status === filters.payment_status);
  }
  if (filters?.customer_id) {
    orders = orders.filter((o) => o.customer_id === filters.customer_id);
  }
  if (filters?.search) {
    const s = filters.search.toLowerCase();
    orders = orders.filter(
      (o) =>
        o.order_number.toLowerCase().includes(s) ||
        o.notes?.toLowerCase().includes(s)
    );
  }

  const offset = filters?.offset ?? 0;
  const limit = filters?.limit ?? 50;
  orders = orders.slice(offset, offset + limit);

  // Attach customer and items
  for (const order of orders) {
    order.customer = await db.customers.get(order.customer_id);
    order.items = await db.orderItems.where('order_id').equals(order.id).toArray();
  }

  return orders;
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const order = await db.orders.get(id);
  if (!order) return undefined;

  order.customer = await db.customers.get(order.customer_id);
  order.items = await db.orderItems.where('order_id').equals(order.id).toArray();

  // Attach service info to items
  for (const item of order.items) {
    item.service = await db.services.get(item.service_id);
  }

  if (order.promo_id) {
    order.promo = await db.promos.get(order.promo_id);
  }

  return order;
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
  const order = await db.orders.where('order_number').equals(orderNumber).first();
  if (!order) return undefined;
  return getOrderById(order.id);
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  changedBy: string,
  notes?: string
): Promise<void> {
  const now = new Date().toISOString();

  await db.transaction('rw', [db.orders, db.orderStatusHistory, db.syncQueue], async () => {
    await db.orders.update(orderId, {
      status,
      updated_at: now,
      ...(status === 'completed' ? { completed_at: now } : {}),
    });

    await db.orderStatusHistory.add({
      id: uuid(),
      order_id: orderId,
      status,
      changed_by: changedBy,
      notes,
      created_at: now,
    });

    await addToSyncQueue('orders', orderId, 'update', { status, updated_at: now });
  });
}

export async function updateOrder(
  orderId: string,
  data: Partial<Order>
): Promise<void> {
  const now = new Date().toISOString();
  await db.orders.update(orderId, { ...data, updated_at: now });
  await addToSyncQueue('orders', orderId, 'update', { ...data, updated_at: now } as unknown as Record<string, unknown>);
}

export async function deleteOrder(orderId: string): Promise<void> {
  await db.transaction('rw', [db.orders, db.orderItems, db.orderStatusHistory, db.payments, db.syncQueue], async () => {
    await db.orderItems.where('order_id').equals(orderId).delete();
    await db.orderStatusHistory.where('order_id').equals(orderId).delete();
    await db.payments.where('order_id').equals(orderId).delete();
    await db.orders.delete(orderId);
    await addToSyncQueue('orders', orderId, 'delete', {});
  });
}

export async function getOrdersByCustomer(customerId: string): Promise<Order[]> {
  return getOrders({ customer_id: customerId });
}

export async function getOrdersByDateRange(startDate: string, endDate: string): Promise<Order[]> {
  const orders = await db.orders
    .where('created_at')
    .between(startDate, endDate, true, true)
    .toArray();

  for (const order of orders) {
    order.customer = await db.customers.get(order.customer_id);
    order.items = await db.orderItems.where('order_id').equals(order.id).toArray();
  }

  return orders;
}

export async function getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]> {
  return db.orderStatusHistory.where('order_id').equals(orderId).sortBy('created_at');
}

// ==================== CUSTOMERS ====================

export async function createCustomer(
  data: Omit<Customer, 'id' | 'total_orders' | 'total_spent' | 'created_at' | 'updated_at'>
): Promise<Customer> {
  const now = new Date().toISOString();
  const customer: Customer = {
    ...data,
    id: uuid(),
    total_orders: 0,
    total_spent: 0,
    created_at: now,
    updated_at: now,
  };

  await db.customers.add(customer);
  await addToSyncQueue('customers', customer.id, 'create', customer as unknown as Record<string, unknown>);
  return customer;
}

export async function getCustomers(filters?: {
  search?: string;
  is_member?: boolean;
  limit?: number;
  offset?: number;
}): Promise<Customer[]> {
  let customers = await db.customers.orderBy('name').toArray();

  if (filters?.is_member !== undefined) {
    customers = customers.filter((c) => c.is_member === filters.is_member);
  }
  if (filters?.search) {
    const s = filters.search.toLowerCase();
    customers = customers.filter(
      (c) =>
        c.name.toLowerCase().includes(s) ||
        c.phone.includes(s) ||
        c.email?.toLowerCase().includes(s)
    );
  }

  const offset = filters?.offset ?? 0;
  const limit = filters?.limit ?? 50;
  return customers.slice(offset, offset + limit);
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
  return db.customers.get(id);
}

export async function updateCustomer(
  id: string,
  data: Partial<Customer>
): Promise<void> {
  const now = new Date().toISOString();
  await db.customers.update(id, { ...data, updated_at: now });
  await addToSyncQueue('customers', id, 'update', { ...data, updated_at: now } as unknown as Record<string, unknown>);
}

export async function deleteCustomer(id: string): Promise<void> {
  await db.customers.delete(id);
  await addToSyncQueue('customers', id, 'delete', {});
}

export async function topUpDeposit(
  customerId: string,
  amount: number,
  createdBy: string,
  description?: string
): Promise<DepositTransaction> {
  const now = new Date().toISOString();
  const customer = await db.customers.get(customerId);
  if (!customer) throw new Error('Customer not found');

  const newBalance = customer.deposit_balance + amount;
  const txn: DepositTransaction = {
    id: uuid(),
    customer_id: customerId,
    amount,
    type: 'topup',
    description: description || 'Deposit top up',
    balance_after: newBalance,
    created_by: createdBy,
    created_at: now,
  };

  await db.transaction('rw', [db.customers, db.depositTransactions, db.syncQueue], async () => {
    await db.customers.update(customerId, {
      deposit_balance: newBalance,
      updated_at: now,
    });
    await db.depositTransactions.add(txn);
    await addToSyncQueue('depositTransactions', txn.id, 'create', txn as unknown as Record<string, unknown>);
  });

  return txn;
}

export async function deductDeposit(
  customerId: string,
  amount: number,
  orderId: string,
  createdBy: string
): Promise<DepositTransaction> {
  const now = new Date().toISOString();
  const customer = await db.customers.get(customerId);
  if (!customer) throw new Error('Customer not found');
  if (customer.deposit_balance < amount) throw new Error('Insufficient deposit balance');

  const newBalance = customer.deposit_balance - amount;
  const txn: DepositTransaction = {
    id: uuid(),
    customer_id: customerId,
    amount: -amount,
    type: 'usage',
    order_id: orderId,
    description: `Payment for order`,
    balance_after: newBalance,
    created_by: createdBy,
    created_at: now,
  };

  await db.transaction('rw', [db.customers, db.depositTransactions, db.syncQueue], async () => {
    await db.customers.update(customerId, {
      deposit_balance: newBalance,
      updated_at: now,
    });
    await db.depositTransactions.add(txn);
    await addToSyncQueue('depositTransactions', txn.id, 'create', txn as unknown as Record<string, unknown>);
  });

  return txn;
}

export async function getDepositTransactions(customerId: string): Promise<DepositTransaction[]> {
  return db.depositTransactions
    .where('customer_id')
    .equals(customerId)
    .reverse()
    .sortBy('created_at');
}

// ==================== SERVICES ====================

export async function getServices(includeInactive = false): Promise<Service[]> {
  if (includeInactive) {
    return db.services.orderBy('name').toArray();
  }
  return db.services.filter(s => s.is_active).toArray();
}

export async function getServicesByType(type: ServiceType): Promise<Service[]> {
  return db.services.where('type').equals(type).toArray();
}

export async function getServiceById(id: string): Promise<Service | undefined> {
  return db.services.get(id);
}

export async function createService(
  data: Omit<Service, 'id' | 'created_at' | 'updated_at'>
): Promise<Service> {
  const now = new Date().toISOString();
  const service: Service = {
    ...data,
    id: uuid(),
    created_at: now,
    updated_at: now,
  };

  await db.services.add(service);
  await addToSyncQueue('services', service.id, 'create', service as unknown as Record<string, unknown>);
  return service;
}

export async function updateService(
  id: string,
  data: Partial<Service>
): Promise<void> {
  const now = new Date().toISOString();
  await db.services.update(id, { ...data, updated_at: now });
  await addToSyncQueue('services', id, 'update', { ...data, updated_at: now } as unknown as Record<string, unknown>);
}

export async function toggleService(id: string): Promise<void> {
  const service = await db.services.get(id);
  if (!service) throw new Error('Service not found');
  await updateService(id, { is_active: !service.is_active });
}

export async function deleteService(id: string): Promise<void> {
  await db.services.delete(id);
  await addToSyncQueue('services', id, 'delete', {});
}

// ==================== EXPENSES ====================

export async function createExpense(
  data: Omit<Expense, 'id' | 'created_at' | 'updated_at'>
): Promise<Expense> {
  const now = new Date().toISOString();
  const expense: Expense = {
    ...data,
    id: uuid(),
    created_at: now,
    updated_at: now,
  };

  await db.expenses.add(expense);
  await addToSyncQueue('expenses', expense.id, 'create', expense as unknown as Record<string, unknown>);
  return expense;
}

export async function getExpenses(filters?: {
  category?: ExpenseCategory;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<Expense[]> {
  let expenses = await db.expenses.orderBy('date').reverse().toArray();

  if (filters?.category) {
    expenses = expenses.filter((e) => e.category === filters.category);
  }
  if (filters?.search) {
    const s = filters.search.toLowerCase();
    expenses = expenses.filter((e) => e.description.toLowerCase().includes(s));
  }

  const offset = filters?.offset ?? 0;
  const limit = filters?.limit ?? 50;
  return expenses.slice(offset, offset + limit);
}

export async function getExpensesByDateRange(
  startDate: string,
  endDate: string
): Promise<Expense[]> {
  return db.expenses
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();
}

export async function getExpensesByCategory(category: ExpenseCategory): Promise<Expense[]> {
  return db.expenses.where('category').equals(category).toArray();
}

export async function updateExpense(
  id: string,
  data: Partial<Expense>
): Promise<void> {
  const now = new Date().toISOString();
  await db.expenses.update(id, { ...data, updated_at: now });
  await addToSyncQueue('expenses', id, 'update', { ...data, updated_at: now } as unknown as Record<string, unknown>);
}

export async function deleteExpense(id: string): Promise<void> {
  await db.expenses.delete(id);
  await addToSyncQueue('expenses', id, 'delete', {});
}

// ==================== PROMOS ====================

export async function createPromo(
  data: Omit<Promo, 'id' | 'usage_count' | 'created_at' | 'updated_at'>
): Promise<Promo> {
  const now = new Date().toISOString();
  const promo: Promo = {
    ...data,
    id: uuid(),
    usage_count: 0,
    created_at: now,
    updated_at: now,
  };

  await db.promos.add(promo);
  await addToSyncQueue('promos', promo.id, 'create', promo as unknown as Record<string, unknown>);
  return promo;
}

export async function getPromos(activeOnly = false): Promise<Promo[]> {
  if (activeOnly) {
    return db.promos.filter(p => p.is_active).toArray();
  }
  return db.promos.toArray();
}

export async function getPromoById(id: string): Promise<Promo | undefined> {
  return db.promos.get(id);
}

export async function getPromoByCode(code: string): Promise<Promo | undefined> {
  return db.promos.where('code').equalsIgnoreCase(code).first();
}

export async function validatePromo(
  code: string,
  orderTotal: number
): Promise<{ valid: boolean; promo?: Promo; discount: number; message?: string }> {
  const promo = await getPromoByCode(code);

  if (!promo) {
    return { valid: false, discount: 0, message: 'Kode promo tidak ditemukan' };
  }
  if (!promo.is_active) {
    return { valid: false, discount: 0, message: 'Promo tidak aktif' };
  }

  const now = new Date().toISOString();
  if (now < promo.start_date) {
    return { valid: false, discount: 0, message: 'Promo belum dimulai' };
  }
  if (now > promo.end_date) {
    return { valid: false, discount: 0, message: 'Promo sudah berakhir' };
  }
  if (promo.max_usage && promo.usage_count >= promo.max_usage) {
    return { valid: false, discount: 0, message: 'Kuota promo sudah habis' };
  }
  if (promo.min_order && orderTotal < promo.min_order) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order Rp ${promo.min_order.toLocaleString()}`,
    };
  }

  let discount = 0;
  if (promo.type === 'percentage') {
    discount = Math.round((orderTotal * promo.value) / 100);
    if (promo.max_discount && discount > promo.max_discount) {
      discount = promo.max_discount;
    }
  } else {
    discount = promo.value;
  }

  return { valid: true, promo, discount };
}

export async function updatePromo(
  id: string,
  data: Partial<Promo>
): Promise<void> {
  const now = new Date().toISOString();
  await db.promos.update(id, { ...data, updated_at: now });
  await addToSyncQueue('promos', id, 'update', { ...data, updated_at: now } as unknown as Record<string, unknown>);
}

export async function incrementPromoUsage(id: string): Promise<void> {
  const promo = await db.promos.get(id);
  if (!promo) return;
  await db.promos.update(id, { usage_count: promo.usage_count + 1 });
}

export async function deletePromo(id: string): Promise<void> {
  await db.promos.delete(id);
  await addToSyncQueue('promos', id, 'delete', {});
}

// ==================== PAYMENTS ====================

export async function createPayment(
  data: Omit<Payment, 'id' | 'created_at'>
): Promise<Payment> {
  const now = new Date().toISOString();
  const payment: Payment = {
    ...data,
    id: uuid(),
    created_at: now,
  };

  await db.transaction('rw', [db.payments, db.orders, db.syncQueue], async () => {
    await db.payments.add(payment);

    // Update order payment status
    const order = await db.orders.get(data.order_id);
    if (order) {
      const allPayments = await db.payments.where('order_id').equals(data.order_id).toArray();
      const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);

      let paymentStatus: PaymentStatus = 'unpaid';
      if (totalPaid >= order.total) {
        paymentStatus = 'paid';
      } else if (totalPaid > 0) {
        paymentStatus = 'partial';
      }

      await db.orders.update(data.order_id, {
        payment_status: paymentStatus,
        paid_amount: totalPaid,
        payment_method: data.method,
        updated_at: now,
      });
    }

    await addToSyncQueue('payments', payment.id, 'create', payment as unknown as Record<string, unknown>);
  });

  return payment;
}

export async function getPaymentsByOrder(orderId: string): Promise<Payment[]> {
  return db.payments.where('order_id').equals(orderId).toArray();
}

// ==================== USERS ====================

export async function getUsers(): Promise<import('@/types').User[]> {
  return db.users.toArray();
}

export async function getUserById(id: string): Promise<import('@/types').User | undefined> {
  return db.users.get(id);
}

export async function createUser(
  data: Omit<import('@/types').User, 'id' | 'created_at' | 'updated_at'>
): Promise<import('@/types').User> {
  const now = new Date().toISOString();
  const user: import('@/types').User = {
    ...data,
    id: uuid(),
    created_at: now,
    updated_at: now,
  };

  await db.users.add(user);
  await addToSyncQueue('users', user.id, 'create', user as unknown as Record<string, unknown>);
  return user;
}

export async function updateUser(
  id: string,
  data: Partial<import('@/types').User>
): Promise<void> {
  const now = new Date().toISOString();
  await db.users.update(id, { ...data, updated_at: now });
  await addToSyncQueue('users', id, 'update', { ...data, updated_at: now } as unknown as Record<string, unknown>);
}

export async function deleteUser(id: string): Promise<void> {
  await db.users.delete(id);
  await addToSyncQueue('users', id, 'delete', {});
}

// ==================== REPORTS / STATS ====================

export async function getDashboardStats(): Promise<DashboardStats> {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).toISOString();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

  // Today's orders
  const todayOrders = await db.orders
    .where('created_at')
    .between(todayStart, todayEnd, true, true)
    .toArray();

  const todayRevenue = todayOrders
    .filter((o) => o.payment_status === 'paid')
    .reduce((sum, o) => sum + o.total, 0);

  // Pending and ready orders
  const allOrders = await db.orders.toArray();
  const pendingOrders = allOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'delivered'
  ).length;
  const readyOrders = allOrders.filter((o) => o.status === 'ready').length;

  // Monthly
  const monthlyOrders = await db.orders
    .where('created_at')
    .between(monthStart, monthEnd, true, true)
    .toArray();

  const monthlyRevenue = monthlyOrders
    .filter((o) => o.payment_status === 'paid')
    .reduce((sum, o) => sum + o.total, 0);

  const monthlyExpenses = await db.expenses
    .where('date')
    .between(monthStart.slice(0, 10), monthEnd.slice(0, 10), true, true)
    .toArray();

  const monthlyExpenseTotal = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Customers
  const totalCustomers = await db.customers.count();
  const totalMembers = await db.customers.filter(c => c.is_member).count();

  return {
    today_revenue: todayRevenue,
    today_orders: todayOrders.length,
    pending_orders: pendingOrders,
    ready_orders: readyOrders,
    total_customers: totalCustomers,
    total_members: totalMembers,
    monthly_revenue: monthlyRevenue,
    monthly_expenses: monthlyExpenseTotal,
  };
}

export async function getRevenueByDateRange(
  startDate: string,
  endDate: string
): Promise<RevenueChart[]> {
  const orders = await db.orders
    .where('created_at')
    .between(startDate, endDate, true, true)
    .toArray();

  // Group by date
  const byDate = new Map<string, { revenue: number; orders: number }>();

  for (const order of orders) {
    const date = order.created_at.slice(0, 10);
    const existing = byDate.get(date) || { revenue: 0, orders: 0 };
    existing.orders += 1;
    if (order.payment_status === 'paid') {
      existing.revenue += order.total;
    }
    byDate.set(date, existing);
  }

  // Fill in missing dates
  const result: RevenueChart[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    const data = byDate.get(dateStr) || { revenue: 0, orders: 0 };
    result.push({ date: dateStr, ...data });
  }

  return result;
}

export async function getServiceBreakdown(): Promise<ServiceBreakdown[]> {
  const items = await db.orderItems.toArray();
  const services = await db.services.toArray();

  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const breakdown = new Map<string, { count: number; revenue: number }>();

  for (const item of items) {
    const service = serviceMap.get(item.service_id);
    if (!service) continue;

    const existing = breakdown.get(service.type) || { count: 0, revenue: 0 };
    existing.count += item.quantity;
    existing.revenue += item.subtotal;
    breakdown.set(service.type, existing);
  }

  return Array.from(breakdown.entries()).map(([type, data]) => ({
    service_type: type as ServiceType,
    ...data,
  }));
}

export async function getExpenseSummary(
  startDate: string,
  endDate: string
): Promise<{ category: ExpenseCategory; total: number }[]> {
  const expenses = await getExpensesByDateRange(startDate, endDate);

  const byCategory = new Map<ExpenseCategory, number>();
  for (const expense of expenses) {
    byCategory.set(
      expense.category,
      (byCategory.get(expense.category) || 0) + expense.amount
    );
  }

  return Array.from(byCategory.entries()).map(([category, total]) => ({
    category,
    total,
  }));
}

// ==================== SETTINGS ====================

export async function getSettings(): Promise<AppSettings | undefined> {
  const record = await db.settings.get('default');
  if (!record) return undefined;
  const { id: _id, ...settings } = record;
  return settings as AppSettings;
}

export async function updateSettings(data: Partial<AppSettings>): Promise<void> {
  await db.settings.update('default', data);
  await addToSyncQueue('settings', 'default', 'update', data as unknown as Record<string, unknown>);
}
