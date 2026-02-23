import Dexie, { type EntityTable } from 'dexie';
import type {
  Customer,
  Order,
  OrderItem,
  OrderStatusHistory,
  Payment,
  Service,
  Expense,
  Promo,
  DepositTransaction,
  User,
  SyncQueue,
  AppSettings,
} from '@/types';

class LaundryPOSDatabase extends Dexie {
  users!: EntityTable<User, 'id'>;
  customers!: EntityTable<Customer, 'id'>;
  services!: EntityTable<Service, 'id'>;
  orders!: EntityTable<Order, 'id'>;
  orderItems!: EntityTable<OrderItem, 'id'>;
  orderStatusHistory!: EntityTable<OrderStatusHistory, 'id'>;
  payments!: EntityTable<Payment, 'id'>;
  expenses!: EntityTable<Expense, 'id'>;
  promos!: EntityTable<Promo, 'id'>;
  depositTransactions!: EntityTable<DepositTransaction, 'id'>;
  syncQueue!: EntityTable<SyncQueue, 'id'>;
  settings!: EntityTable<AppSettings & { id: string }, 'id'>;

  constructor() {
    super('LaundryPOS');

    this.version(3).stores({
      users: 'id, email, role',
      customers: 'id, name, phone, created_at',
      services: 'id, name, type, speed',
      orders: 'id, order_number, customer_id, status, payment_status, created_at, created_by, assigned_to',
      orderItems: 'id, order_id, service_id',
      orderStatusHistory: 'id, order_id, status, created_at',
      payments: 'id, order_id, method, created_at',
      expenses: 'id, category, date, created_at',
      promos: 'id, code, start_date, end_date',
      depositTransactions: 'id, customer_id, type, created_at',
      syncQueue: '++id, table_name, record_id, created_at',
      settings: 'id',
    });
  }
}

export const db = new LaundryPOSDatabase();

// Helper to add to sync queue when offline
export async function addToSyncQueue(
  tableName: string,
  recordId: string,
  action: 'create' | 'update' | 'delete',
  data: Record<string, unknown>
) {
  await db.syncQueue.add({
    table_name: tableName,
    record_id: recordId,
    action,
    data,
    created_at: new Date().toISOString(),
    synced: false,
  });
}

// Get all unsynced items
export async function getUnsyncedItems() {
  return db.syncQueue.filter(item => !item.synced).toArray();
}

// Mark items as synced
export async function markAsSynced(ids: number[]) {
  await db.syncQueue.where('id').anyOf(ids).modify({ synced: true });
}

// Clear synced items
export async function clearSyncedItems() {
  await db.syncQueue.filter(item => item.synced === true).delete();
}

// Seed default services
export async function seedDefaultServices() {
  const count = await db.services.count();
  if (count > 0) return;

  const defaultServices: Service[] = [
    { id: 'svc-1', name: 'Cuci Kiloan Reguler', name_en: 'Regular Wash by Weight', type: 'kiloan', speed: 'regular', price: 8000, unit: 'kg', estimated_days: 3, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-2', name: 'Cuci Kiloan Express', name_en: 'Express Wash by Weight', type: 'kiloan', speed: 'express', price: 15000, unit: 'kg', estimated_days: 1, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-3', name: 'Cuci Kiloan Ekonomi', name_en: 'Economy Wash by Weight', type: 'kiloan', speed: 'economy', price: 5000, unit: 'kg', estimated_days: 5, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-4', name: 'Kemeja', name_en: 'Shirt', type: 'satuan', speed: 'regular', price: 10000, unit: 'pcs', estimated_days: 3, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-5', name: 'Celana', name_en: 'Pants', type: 'satuan', speed: 'regular', price: 10000, unit: 'pcs', estimated_days: 3, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-6', name: 'Jas / Blazer', name_en: 'Suit / Blazer', type: 'satuan', speed: 'regular', price: 25000, unit: 'pcs', estimated_days: 3, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-7', name: 'Gaun / Dress', name_en: 'Gown / Dress', type: 'satuan', speed: 'regular', price: 30000, unit: 'pcs', estimated_days: 3, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-8', name: 'Bed Cover', name_en: 'Bed Cover', type: 'satuan', speed: 'regular', price: 35000, unit: 'pcs', estimated_days: 4, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-9', name: 'Selimut', name_en: 'Blanket', type: 'satuan', speed: 'regular', price: 25000, unit: 'pcs', estimated_days: 4, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-10', name: 'Dry Cleaning Reguler', name_en: 'Regular Dry Cleaning', type: 'dry_cleaning', speed: 'regular', price: 35000, unit: 'pcs', estimated_days: 4, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-11', name: 'Dry Cleaning Express', name_en: 'Express Dry Cleaning', type: 'dry_cleaning', speed: 'express', price: 55000, unit: 'pcs', estimated_days: 2, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-12', name: 'Setrika Saja', name_en: 'Ironing Only', type: 'ironing_only', speed: 'regular', price: 5000, unit: 'kg', estimated_days: 2, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-13', name: 'Cuci Sepatu', name_en: 'Shoe Cleaning', type: 'shoes_bags', speed: 'regular', price: 40000, unit: 'pair', estimated_days: 3, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 'svc-14', name: 'Cuci Tas', name_en: 'Bag Cleaning', type: 'shoes_bags', speed: 'regular', price: 50000, unit: 'pcs', estimated_days: 4, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  ];

  await db.services.bulkAdd(defaultServices);
}

// Seed default settings
export async function seedDefaultSettings() {
  const existing = await db.settings.get('default');
  if (existing) return;

  await db.settings.add({
    id: 'default',
    store_name: 'LaundryPOS',
    store_address: '',
    store_phone: '',
    receipt_footer: 'Terima kasih atas kepercayaan Anda!',
    whatsapp_notifications: true,
    default_member_discount: 10,
    currency: 'IDR',
    timezone: 'Asia/Jakarta',
  });
}

// Initialize database with defaults
export async function initializeDatabase() {
  await seedDefaultServices();
  await seedDefaultSettings();
}
