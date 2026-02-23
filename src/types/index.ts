// ==================== ENUMS ====================

export type UserRole = 'owner' | 'cashier' | 'worker';

export type OrderStatus =
  | 'received'      // Diterima
  | 'washing'       // Dicuci
  | 'drying'        // Dikeringkan
  | 'ironing'       // Disetrika
  | 'ready'         // Siap Diambil
  | 'delivered'     // Diantar
  | 'completed';    // Selesai

export type ServiceType = 'kiloan' | 'satuan' | 'dry_cleaning' | 'ironing_only' | 'shoes_bags';

export type ServiceSpeed = 'regular' | 'express' | 'economy';

export type PaymentMethod = 'cash' | 'transfer' | 'qris' | 'ewallet' | 'deposit';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export type ExpenseCategory = 'detergent' | 'electricity' | 'water' | 'rent' | 'salary' | 'equipment' | 'other';

export type PromoType = 'percentage' | 'fixed_amount';

export type Locale = 'id' | 'en';

// ==================== MODELS ====================

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  is_member: boolean;
  member_discount: number; // percentage, e.g. 10 = 10%
  deposit_balance: number;
  total_orders: number;
  total_spent: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  name: string;
  name_en: string;
  type: ServiceType;
  speed: ServiceSpeed;
  price: number;
  unit: string; // 'kg', 'pcs', 'pair', 'item'
  estimated_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_number: string; // e.g. ORD-20260223-001
  customer_id: string;
  customer?: Customer;
  items: OrderItem[];
  status: OrderStatus;
  service_speed: ServiceSpeed;
  total_weight?: number; // for kiloan
  subtotal: number;
  discount_amount: number;
  promo_id?: string;
  promo?: Promo;
  total: number;
  payment_method?: PaymentMethod;
  payment_status: PaymentStatus;
  paid_amount: number;
  notes?: string;
  pickup_delivery: boolean;
  pickup_address?: string;
  estimated_completion: string;
  completed_at?: string;
  created_by: string; // user id
  assigned_to?: string; // worker user id
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  service_id: string;
  service?: Service;
  quantity: number;
  weight?: number; // for kiloan
  unit_price: number;
  subtotal: number;
  notes?: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: OrderStatus;
  changed_by: string; // user id
  notes?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  method: PaymentMethod;
  reference?: string; // transfer ref, etc.
  received_by: string; // user id
  created_at: string;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  receipt_url?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Promo {
  id: string;
  code: string;
  name: string;
  type: PromoType;
  value: number; // percentage or fixed amount
  min_order?: number;
  max_discount?: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  usage_count: number;
  max_usage?: number;
  created_at: string;
  updated_at: string;
}

export interface DepositTransaction {
  id: string;
  customer_id: string;
  amount: number; // positive = top up, negative = usage
  type: 'topup' | 'usage';
  order_id?: string;
  description: string;
  balance_after: number;
  created_by: string;
  created_at: string;
}

// ==================== DASHBOARD ====================

export interface DashboardStats {
  today_revenue: number;
  today_orders: number;
  pending_orders: number;
  ready_orders: number;
  total_customers: number;
  total_members: number;
  monthly_revenue: number;
  monthly_expenses: number;
}

export interface RevenueChart {
  date: string;
  revenue: number;
  orders: number;
}

export interface ServiceBreakdown {
  service_type: ServiceType;
  count: number;
  revenue: number;
}

// ==================== SYNC ====================

export interface SyncQueue {
  id?: number;
  table_name: string;
  record_id: string;
  action: 'create' | 'update' | 'delete';
  data: Record<string, unknown>;
  created_at: string;
  synced: boolean;
}

// ==================== SETTINGS ====================

export interface AppSettings {
  store_name: string;
  store_address: string;
  store_phone: string;
  store_logo?: string;
  receipt_footer?: string;
  whatsapp_notifications: boolean;
  default_member_discount: number;
  currency: string;
  timezone: string;
}
