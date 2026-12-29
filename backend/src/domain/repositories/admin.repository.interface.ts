import { AccountType } from '../value-objects/account-type.enum';
import {
  DeliveryStatus,
  OrderStatus,
} from '../value-objects/delivery-status.enum';

/**
 * Valid forward transitions for CustomerOrder.Order_Status (SRS FR-11).
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  [OrderStatus.PENDING_REVIEW]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [
    OrderStatus.OUT_FOR_DELIVERY,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.OUT_FOR_DELIVERY]: [
    OrderStatus.DELIVERED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export interface AdminDashboardStats {
  users: {
    total: number;
    customers: number;
    merchants: number;
    deliveryPersonnel: number;
    admins: number;
  };
  products: {
    total: number;
    totalCategories: number;
  };
  orders: {
    total: number;
    totalRevenue: number;
    byStatus: Array<{ status: string; count: number }>;
  };
  deliveries: {
    total: number;
    completed: number;
    pending: number;
    assigned: number;
    outForDelivery: number;
    cancelled: number;
  };
  recentOrders: AdminOrderSummary[];
}

export interface AdminUserSummary {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountType;
  counts: {
    addresses: number;
    products: number;
    customerOrders: number;
    merchantOrders: number;
    deliveries: number;
  };
}

export interface AdminUserFilter {
  search?: string;
  accountType?: AccountType;
}

export interface UpdateAdminUserInput {
  name?: string;
  phone?: string;
  email?: string | null;
}

export interface AdminMerchantSummary {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  productCount: number;
  orderCount: number;
  totalSales: number;
}

export interface AdminMerchantDetails extends AdminMerchantSummary {
  products: AdminProductSummary[];
  orders: AdminOrderSummary[];
}

export interface AdminCategoryOption {
  categoryId: number;
  categoryName: string;
}

export interface AdminProductSummary {
  productId: number;
  merchantId: number;
  merchantName: string;
  categoryId: number;
  categoryName: string;
  productName: string;
  image: string | null;
  price: number;
  availableQuantity: number;
  orderItemsCount: number;
  cartItemsCount: number;
  isUsedInHistory: boolean;
}

export interface AdminProductFilter {
  search?: string;
  categoryId?: number;
  merchantId?: number;
}

export interface UpdateAdminProductInput {
  productName?: string;
  categoryId?: number;
  price?: number;
  availableQuantity?: number;
  image?: string | null;
}

export interface AdminOrderSummary {
  orderId: number;
  orderDate: string;
  orderStatus: string;
  orderTotal: number;
  rejectionReason: string | null;
  customerId: number;
  customerName: string;
  customerPhone: string;
  merchantId: number;
  merchantName: string;
  addressDetails: string;
  itemsCount: number;
  deliveryId: number | null;
  deliveryStatus: DeliveryStatus | null;
  deliveryPersonName: string | null;
}

export interface AdminOrderDetails extends AdminOrderSummary {
  merchantPhone: string;
  deliveryDate: string | null;
  deliveryPersonId: number | null;
  deliveryPersonPhone: string | null;
  items: Array<{
    orderDetailId: number;
    productId: number;
    productName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

export interface AdminOrderFilter {
  search?: string;
  status?: string;
}

export interface DateRangeFilter {
  from?: Date;
  to?: Date;
}

export interface AdminReportsData {
  range: { from: string | null; to: string | null };
  usersReport: Array<{ accountType: AccountType; count: number }>;
  merchantsReport: Array<{
    merchantId: number;
    merchantName: string;
    productsCount: number;
    ordersCount: number;
    deliveredOrdersCount: number;
    totalRevenue: number;
  }>;
  ordersReport: {
    totalOrders: number;
    totalRevenue: number;
    deliveredRevenue: number;
    byStatus: Array<{ status: string; count: number; totalAmount: number }>;
  };
  deliveryPerformanceReport: Array<{
    deliveryPersonId: number;
    deliveryPersonName: string;
    phone: string;
    totalAssigned: number;
    assigned: number;
    outForDelivery: number;
    delivered: number;
    cancelled: number;
    completionRate: number;
  }>;
}

export const ADMIN_REPOSITORY = Symbol('ADMIN_REPOSITORY');

/**
 * Pure Domain repository interface for FR-12 Platform Administration.
 * Never exposes password hashes or sensitive credentials.
 */
export interface IAdminRepository {
  getDashboardStats(): Promise<AdminDashboardStats>;

  listUsers(filter: AdminUserFilter): Promise<AdminUserSummary[]>;
  getUserById(accountId: number): Promise<AdminUserSummary | null>;
  updateUser(
    accountId: number,
    data: UpdateAdminUserInput,
  ): Promise<AdminUserSummary>;
  existsOtherUserByPhone(phone: string, excludeAccountId: number): Promise<boolean>;
  existsOtherUserByEmail(email: string, excludeAccountId: number): Promise<boolean>;

  listMerchants(search?: string): Promise<AdminMerchantSummary[]>;
  getMerchantDetails(merchantId: number): Promise<AdminMerchantDetails | null>;

  listCategories(): Promise<AdminCategoryOption[]>;
  listProducts(filter: AdminProductFilter): Promise<AdminProductSummary[]>;
  getProductById(productId: number): Promise<AdminProductSummary | null>;
  categoryExists(categoryId: number): Promise<boolean>;
  updateProduct(
    productId: number,
    data: UpdateAdminProductInput,
  ): Promise<AdminProductSummary>;
  deleteProduct(productId: number): Promise<void>;

  listOrders(filter: AdminOrderFilter): Promise<AdminOrderSummary[]>;
  getOrderDetails(orderId: number): Promise<AdminOrderDetails | null>;
  updateOrderStatusTransaction(params: {
    orderId: number;
    nextOrderStatus: OrderStatus;
    linkedDeliveryId: number | null;
    nextDeliveryStatus: DeliveryStatus | null;
    deliveryDate: Date | null;
  }): Promise<AdminOrderDetails>;

  getReports(filter: DateRangeFilter): Promise<AdminReportsData>;
}
