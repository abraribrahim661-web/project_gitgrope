import type { AccountType } from '@/types/common';
import type { DeliveryStatus } from '@/features/delivery/types/delivery.types';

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

export const ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING_REVIEW: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};
