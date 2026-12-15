export type BusinessCategory = 'grocery' | 'salon' | 'repair';

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked In'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'No Show';

export type RepairStatus =
  | 'Request Received'
  | 'Inspection'
  | 'Waiting for Parts'
  | 'In Progress'
  | 'Ready for Pickup'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Cash' | 'UPI' | 'Pending';
export type PaymentStatus = 'Paid' | 'Pending' | 'Partial';

export type SubscriptionPlan = 'freemium' | 'premium';

export interface SubscriptionPaymentRecord {
  id: string;
  plan: SubscriptionPlan;
  amount: number;
  method: 'Free' | 'UPI' | 'Cash';
  date: string;
  note?: string;
}

export interface SubscriptionInfo {
  plan: SubscriptionPlan;
  monthlyPrice: number; // 0 for freemium, 299 for premium
  billingCycle: 'monthly';
  status: 'active';
  startedAt: string; // YYYY-MM-DD
  renewsAt: string; // YYYY-MM-DD
  paymentMethod?: 'Free' | 'UPI' | 'Cash';
  history?: SubscriptionPaymentRecord[];
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  businessId?: string;
}

export interface StorefrontConfig {
  template: 'classic' | 'modern' | 'fresh';
  logoUrl: string;
  coverUrl: string;
  themeColor: string; // hex e.g. '#2563eb'
  accentColor: string;
  promoBanner: string;
  showPromoBanner: boolean;
  showCategoriesOrServices: boolean;
  showContactSection: boolean;
  whatsappUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  published: boolean;
}

export interface BusinessProfile {
  id: string;
  ownerId: string;
  slug: string;
  name: string;
  category: BusinessCategory;
  description: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  openingHours: string;
  upiId?: string;
  createdAt: string;
  subscription?: SubscriptionInfo;
  storefront: StorefrontConfig;
}

// --- Grocery Types ---
export interface GroceryCategory {
  id: string;
  name: string;
  itemCount?: number;
}

export interface GroceryProduct {
  id: string;
  name: string;
  image: string;
  category: string;
  sellingPrice: number;
  purchasePrice: number;
  stock: number;
  minStock: number;
  unit: string;
  barcode?: string;
}

export interface GroceryOrderItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Packed' | 'Completed' | 'Cancelled';

export interface GroceryOrder {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerCode?: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  fulfillment: 'Pickup' | 'Delivery';
  items: GroceryOrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
  stockDeducted?: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  category: string;
  lastSupplyDate: string;
  pendingBalance: number;
}

// --- Salon Types ---
export interface SalonService {
  id: string;
  name: string;
  image: string;
  price: number;
  durationMinutes: number;
  description: string;
}

export interface SalonStaff {
  id: string;
  name: string;
  role: string;
  phone: string;
  available: boolean;
  workingHours: string;
  offDays: string[];
}

export interface SalonAppointment {
  id: string;
  bookingCode: string;
  customerId?: string;
  customerCode?: string;
  customerName: string;
  customerPhone: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  staffId?: string;
  staffName: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm e.g. "10:30"
  status: AppointmentStatus;
  delayMinutes?: number;
  delayNote?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

// --- Repair Shop Types ---
export interface RepairService {
  id: string;
  name: string;
  estimatedPrice: string;
  estimatedTime: string;
  description: string;
}

export interface RepairJob {
  id: string;
  repairId: string; // e.g. REP-1024
  customerId?: string;
  customerCode?: string;
  customerName: string;
  customerPhone: string;
  deviceName: string;
  problemDescription: string;
  estimatedCost: number;
  finalCost?: number;
  technicianName: string;
  dateReceived: string; // YYYY-MM-DD
  expectedDeliveryDate: string; // YYYY-MM-DD
  status: RepairStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: string;
}

// --- Shared Customer & Billing Types ---
export interface Customer {
  id: string;
  customerCode: string; // Unique user ID e.g. USR-1001
  name: string;
  phone: string;
  email?: string;
  address?: string;
  totalSpent: number;
  visitsCount: number;
  lastVisit: string;
  historySummary: string[];
}

export interface PaymentTransaction {
  id: string;
  invoiceNumber: string;
  referenceId: string;
  customerName: string;
  customerPhone: string;
  description: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  date: string;
}

export interface BusinessWorkspaceData {
  profile: BusinessProfile;
  customers: Customer[];
  payments: PaymentTransaction[];
  // Grocery
  groceryCategories: GroceryCategory[];
  products: GroceryProduct[];
  orders: GroceryOrder[];
  suppliers: Supplier[];
  // Salon
  salonServices: SalonService[];
  staff: SalonStaff[];
  appointments: SalonAppointment[];
  salonWorkingHours: { start: string; end: string; holidays: string[] };
  // Repair
  repairServices: RepairService[];
  repairs: RepairJob[];
}
