import type { PaymentStatus, PaymentView } from '../../payments/types/payment.types';

export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderParty {
  id: number;
  name: string;
  phone: string;
}

export interface OrderItemView {
  id: number;
  productName: string;
  categoryName: string;
  unitSpec: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderStatusHistoryView {
  id: number;
  status: OrderStatus;
  statusLabelAr: string;
  note: string | null;
  changedByName: string | null;
  createdAt: string;
}

export interface OrderTrackingView {
  id: number;
  orderNumber: string;
  orderDate: string;
  updatedAt: string;
  district: string;
  addressDetails: string;
  orderStatus: OrderStatus;
  orderStatusLabelAr: string;
  paymentStatus: PaymentStatus;
  paymentStatusLabelAr: string;
  isPaid: boolean;
  orderTotal: number;
  deliveryFee: number;
  rejectionReason: string | null;
  canCustomerCancel: boolean;
  allowedNextStatuses: OrderStatus[];
  customer: OrderParty;
  merchant: OrderParty;
  deliveryPerson: OrderParty | null;
  items: OrderItemView[];
  latestPayment: PaymentView | null;
  statusHistory: OrderStatusHistoryView[];
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_REVIEW: 'قيد المراجعة',
  ACCEPTED: 'تم قبول الطلب',
  PREPARING: 'قيد التجهيز',
  OUT_FOR_DELIVERY: 'خرج للتوصيل',
  DELIVERED: 'تم التسليم',
  CANCELLED: 'ملغي',
};

export const ORDER_STATUS_ICONS: Record<OrderStatus, string> = {
  PENDING_REVIEW: 'fact_check',
  ACCEPTED: 'thumb_up',
  PREPARING: 'inventory_2',
  OUT_FOR_DELIVERY: 'two_wheeler',
  DELIVERED: 'home',
  CANCELLED: 'cancel',
};

export const ORDER_STATUS_DEFAULT_DESC: Record<OrderStatus, string> = {
  PENDING_REVIEW: 'تم استلام طلبك ومطابقة الأصناف بالنظام',
  ACCEPTED: 'تأكيد توفر المواد وتعيين محطة التعبئة',
  PREPARING: 'جاري جمع وتغليف المنتجات بعناية وحفظ درجات الحرارة المناسبة',
  OUT_FOR_DELIVERY: 'المندوب في طريقه نحو موقعك لتسليم الطلب',
  DELIVERED: 'عند باب المنزل بعد المعاينة والتأكد من سلامة الطلب',
  CANCELLED: 'تم إلغاء الطلب أو رفضه مع توضيح السبب',
};

export const ORDER_LIFECYCLE_STAGES: OrderStatus[] = [
  'PENDING_REVIEW',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];
