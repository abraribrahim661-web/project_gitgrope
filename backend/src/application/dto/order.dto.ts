import type { CustomerOrder } from '../../domain/entities/customer-order.entity.js';
import type { OrderStatus } from '../../domain/enums/order-status.enum.js';
import { PAYMENT_METHOD_LABELS_AR, type PaymentMethod, type PaymentStatus } from '../../domain/enums/payment.enum.js';

export interface OrderDetailResponseDto {
  id: number;
  productId: number;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderPaymentResponseDto {
  id: number;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
}

export interface OrderResponseDto {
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
  details: OrderDetailResponseDto[];
  payment: OrderPaymentResponseDto | null;
}

export function toOrderResponseDto(order: CustomerOrder): OrderResponseDto {
  return {
    id: order.id,
    orderNumber: `MRS-${String(order.id).padStart(5, '0')}`,
    customerId: order.customerId,
    customerName: order.customerName ?? `عميل #${order.customerId}`,
    customerPhone: order.customerPhone ?? '',
    merchantId: order.merchantId,
    merchantName: order.merchantName ?? `تاجر #${order.merchantId}`,
    addressId: order.addressId,
    addressDetails: order.addressDetails ?? '',
    orderDate: order.orderDate.toISOString(),
    orderStatus: order.orderStatus,
    orderStatusLabel: order.orderStatusLabel,
    orderTotal: order.orderTotal,
    rejectionReason: order.rejectionReason,
    details: order.details.map((detail) => ({
      id: detail.id,
      productId: detail.productId,
      productName: detail.productName ?? `منتج #${detail.productId}`,
      productImage: detail.productImage ?? null,
      quantity: detail.quantity,
      unitPrice: detail.unitPrice,
      lineTotal: detail.lineTotal,
    })),
    payment: order.payment
      ? {
          id: order.payment.id,
          amount: order.payment.amount,
          paymentMethod: order.payment.paymentMethod,
          paymentMethodLabel: PAYMENT_METHOD_LABELS_AR[order.payment.paymentMethod],
          paymentStatus: order.payment.paymentStatus,
        }
      : null,
  };
}
