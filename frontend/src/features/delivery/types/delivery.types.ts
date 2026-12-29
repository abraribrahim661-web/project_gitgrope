export type DeliveryStatus =
  | 'ASSIGNED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface DeliveryOrderItem {
  orderDetailId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface DeliveryDetails {
  deliveryId: number;
  orderId: number;
  deliveryStatus: DeliveryStatus;
  deliveryDate: string | null;
  deliveryPerson: {
    accountId: number;
    name: string;
    phone: string;
  };
  order: {
    orderId: number;
    orderDate: string;
    orderStatus: string;
    orderTotal: number;
  };
  customer: {
    accountId: number;
    name: string;
    phone: string;
  };
  merchant: {
    accountId: number;
    name: string;
    phone: string;
  };
  address: {
    addressId: number;
    addressDetails: string;
  };
  items: DeliveryOrderItem[];
}

export interface AssignableOrder {
  orderId: number;
  orderDate: string;
  orderStatus: string;
  orderTotal: number;
  customerName: string;
  customerPhone: string;
  merchantName: string;
  addressDetails: string;
  hasDelivery: boolean;
  deliveryId: number | null;
  deliveryStatus: DeliveryStatus | null;
  assignedDeliveryPersonName: string | null;
}

export interface DeliveryPersonSummary {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  activeDeliveriesCount: number;
}

export interface DeliveryStats {
  total: number;
  assigned: number;
  outForDelivery: number;
  delivered: number;
  cancelled: number;
}

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  ASSIGNED: 'تم الإسناد',
  OUT_FOR_DELIVERY: 'خرج للتوصيل',
  DELIVERED: 'تم التسليم',
  CANCELLED: 'ملغي',
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: 'قيد المراجعة',
  ACCEPTED: 'تم قبول الطلب',
  PREPARING: 'قيد التجهيز',
  OUT_FOR_DELIVERY: 'خرج للتوصيل',
  DELIVERED: 'تم التسليم',
  CANCELLED: 'ملغي',
};

export function getDeliveryBadgeClass(status: DeliveryStatus): string {
  switch (status) {
    case 'ASSIGNED':
      return 'badge badge-info';
    case 'OUT_FOR_DELIVERY':
      return 'badge badge-warning';
    case 'DELIVERED':
      return 'badge badge-success';
    case 'CANCELLED':
      return 'badge badge-danger';
  }
}
