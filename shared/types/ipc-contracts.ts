export type VisitType = 'daily' | 'monthly' | 'daily_with_instructor' | 'monthly_with_instructor';
export type PaymentType = 'daily_fee' | 'monthly_fee' | 'instructor_fee' | 'other';
export type PaymentMethod = 'cash' | 'gcash' | 'bank';

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  birthdate?: string;
}

export interface Instructor {
  id: number;
  name: string;
  phone?: string;
  rateType?: 'per_session' | 'fixed';
}

export interface CheckInInput {
  customerId: number;
  checkinTimeIso: string;
  instructorId?: number;
  note?: string;
  forceVisitType?: VisitType;
}

export interface CheckInResult {
  attendanceId: number;
  visitType: VisitType;
  paymentRequired: boolean;
  amountDue: number;
  loyalty: {
    previousStamps: number;
    currentStamps: number;
    rewardConsumed: boolean;
    rewardGranted: boolean;
  };
}

export interface CreatePaymentInput {
  customerId: number;
  amount: number;
  paymentType: PaymentType;
  method: PaymentMethod;
  paidAtIso: string;
  membershipId?: number;
  attendanceId?: number;
}

export interface RenewMembershipInput {
  customerId: number;
  planId: number;
  startDate: string;
}

export interface RenewMembershipResult {
  membershipId: number;
  endDate: string;
  amountDue: number;
}

export interface DashboardSnapshot {
  todayCheckins: number;
  todayCustomers: number;
  todayDaily: number;
  todayMonthly: number;
  todayRevenue: number;
  activeMonthlyMembers: number;
  expiringIn7Days: number;
  productsSoldToday: number;
  freeLoyaltyClaimsToday: number;
}

export interface Product {
  id: number;
  name: string;
  category?: string;
  price: number;
  stockQty: number;
  lowStockThreshold: number;
}

export interface SaleItemInput {
  productId?: number;
  itemName: string;
  itemType: 'gym_session' | 'product' | 'other';
  quantity: number;
  unitPrice: number;
}

export interface CreateSaleInput {
  customerId?: number;
  attendanceId?: number;
  paidAtIso: string;
  items: SaleItemInput[];
}

export interface AttendanceListItem {
  id: number;
  attendance_date: string;
  checkin_time: string;
  visit_type: VisitType;
  customer_id?: number;
  first_name?: string;
  last_name?: string;
  instructor_name?: string | null;
  membership_id?: number | null;
  instructor_id?: number | null;
  notes?: string | null;
}

export interface ActiveMembershipView {
  id: number;
  customer_id: number;
  plan_id: number;
  start_date: string;
  end_date: string | null;
  plan_name: string;
  plan_type: string;
  price: number;
}

export interface ExpiringMembershipItem {
  id: number;
  customer_id: number;
  plan_id: number;
  end_date: string;
  first_name: string;
  last_name: string;
  plan_name: string;
}

export interface PaymentListItem {
  id: number;
  amount: number;
  payment_type: PaymentType;
  method: PaymentMethod;
  paid_at: string;
  first_name?: string;
  last_name?: string;
  membership_id?: number | null;
  attendance_id?: number | null;
}

export interface LoyaltyCardView {
  id: number;
  customer_id: number;
  current_stamps: number;
  total_stamps_earned: number;
  free_visit_count: number;
  updated_at: string;
}

export interface LoyaltyHistoryItem {
  id: number;
  attendance_id: number | null;
  type: string;
  stamps_change: number;
  remarks: string | null;
  created_at: string;
}

export interface SaleListItem {
  id: number;
  customer_id: number | null;
  attendance_id: number | null;
  subtotal: number;
  total: number;
  paid_at: string;
  first_name: string | null;
  last_name: string | null;
}

export interface SaleItemRow {
  id: number;
  sale_id: number;
  product_id: number | null;
  item_name: string;
  item_type: 'gym_session' | 'product' | 'other';
  quantity: number;
  unit_price: number;
  line_total: number;
  created_at: string;
}

export interface MonthlySalesTopProduct {
  item_name: string;
  qty: number;
  amount: number;
}

export interface MonthlySalesPeakHour {
  hour: string;
  count: number;
}

export interface MonthlySalesTopCustomer {
  first_name: string;
  last_name: string;
  visits: number;
}

export interface MonthlySalesSummary {
  month: string;
  totalRevenue: number;
  topProducts: MonthlySalesTopProduct[];
  peakHours: MonthlySalesPeakHour[];
  topCustomers: MonthlySalesTopCustomer[];
}

export interface IpcContract {
  customers: {
    list: (query?: string) => Promise<Customer[]>;
    create: (payload: Omit<Customer, 'id'>) => Promise<Customer>;
    update: (payload: Customer) => Promise<Customer>;
    getById: (id: number) => Promise<Customer | null>;
  };
  instructors: {
    list: () => Promise<Instructor[]>;
    create: (payload: Omit<Instructor, 'id'>) => Promise<Instructor>;
    update: (payload: Instructor) => Promise<Instructor>;
  };
  settings: {
    getAll: () => Promise<Record<string, string>>;
    setMany: (payload: Record<string, string>) => Promise<{ updated: number }>;
  };
  attendance: {
    checkIn: (payload: CheckInInput) => Promise<CheckInResult>;
    listByDate: (date: string) => Promise<AttendanceListItem[]>;
    listByRange: (startDate: string, endDate: string) => Promise<AttendanceListItem[]>;
    listByCustomer: (customerId: number) => Promise<AttendanceListItem[]>;
  };
  memberships: {
    renew: (payload: RenewMembershipInput) => Promise<RenewMembershipResult>;
    getActiveByCustomer: (customerId: number) => Promise<ActiveMembershipView | null>;
    listExpiring: (days: number) => Promise<ExpiringMembershipItem[]>;
  };
  payments: {
    create: (payload: CreatePaymentInput) => Promise<{ paymentId: number }>;
    listByDate: (date: string) => Promise<PaymentListItem[]>;
    listByCustomer: (customerId: number) => Promise<PaymentListItem[]>;
  };
  loyalty: {
    getCard: (customerId: number) => Promise<LoyaltyCardView | null>;
    history: (customerId: number) => Promise<LoyaltyHistoryItem[]>;
  };
  dashboard: {
    snapshot: () => Promise<DashboardSnapshot>;
  };
  products: {
    list: () => Promise<Product[]>;
    create: (payload: Omit<Product, 'id'>) => Promise<Product>;
    update: (payload: Product) => Promise<Product>;
    lowStock: () => Promise<Product[]>;
  };
  sales: {
    create: (payload: CreateSaleInput) => Promise<{ saleId: number; total: number }>;
    listByDate: (date: string) => Promise<SaleListItem[]>;
    listItemsBySale: (saleId: number) => Promise<SaleItemRow[]>;
    monthlySummary: (month: string) => Promise<MonthlySalesSummary>;
  };
}

export const IPC_CHANNELS = {
  customers: {
    list: 'customers:list',
    create: 'customers:create',
    update: 'customers:update',
    getById: 'customers:getById'
  },
  instructors: {
    list: 'instructors:list',
    create: 'instructors:create',
    update: 'instructors:update'
  },
  settings: {
    getAll: 'settings:getAll',
    setMany: 'settings:setMany'
  },
  attendance: {
    checkIn: 'attendance:checkIn',
    listByDate: 'attendance:listByDate',
    listByRange: 'attendance:listByRange',
    listByCustomer: 'attendance:listByCustomer'
  },
  memberships: {
    renew: 'memberships:renew',
    getActiveByCustomer: 'memberships:getActiveByCustomer',
    listExpiring: 'memberships:listExpiring'
  },
  payments: {
    create: 'payments:create',
    listByDate: 'payments:listByDate',
    listByCustomer: 'payments:listByCustomer'
  },
  loyalty: {
    getCard: 'loyalty:getCard',
    history: 'loyalty:history'
  },
  dashboard: {
    snapshot: 'dashboard:snapshot'
  },
  products: {
    list: 'products:list',
    create: 'products:create',
    update: 'products:update',
    lowStock: 'products:lowStock'
  },
  sales: {
    create: 'sales:create',
    listByDate: 'sales:listByDate',
    listItemsBySale: 'sales:listItemsBySale',
    monthlySummary: 'sales:monthlySummary'
  }
} as const;
