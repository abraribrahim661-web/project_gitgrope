export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'JAIB_WALLET' | 'DIGITAL_WALLET' | 'CASH_ON_DELIVERY';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED';

export interface OrderDetailDto {
  id: number;
  productId: number;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderPaymentDto {
  id: number;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
}

export interface OrderDto {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  merchantId: number;
  merchantName: string;
  addressId: number;
  addressDetails: string;
  orderDate: string;
  orderStatus: OrderStatus;
  orderStatusLabel: string;
  orderTotal: number;
  rejectionReason: string | null;
  details: OrderDetailDto[];
  payment: OrderPaymentDto | null;
}

export interface NotificationDto {
  id: number;
  customerId: number;
  orderId: number;
  message: string;
  notificationDate: string;
  readStatus: string;
}
