import { OrderTracking } from '../../domain/entities/order-tracking.entity';
import { Payment } from '../../domain/entities/payment.entity';
import {
  ORDER_STATUS_LABELS_AR,
  OrderStatus,
} from '../../domain/enums/order-status.enum';
import {
  PAYMENT_METHOD_LABELS_AR,
  PaymentMethod,
} from '../../domain/enums/payment-method.enum';
import {
  PAYMENT_STATUS_LABELS_AR,
  PaymentStatus,
} from '../../domain/enums/payment-status.enum';

export interface PaymentViewDto {
  id: number;
  orderId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentMethodLabelAr: string;
  walletPhone: string;
  transactionRef: string;
  paymentStatus: PaymentStatus;
  paymentStatusLabelAr: string;
  providerMessage: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
}

export interface OrderPaymentSummaryDto {
  orderId: number;
  orderNumber: string;
  orderTotal: number;
  deliveryFee: number;
  district: string;
  itemCount: number;
  orderStatus: OrderStatus;
  orderStatusLabelAr: string;
  paymentStatus: PaymentStatus;
  paymentStatusLabelAr: string;
  isPaid: boolean;
  isSandboxProvider: boolean;
  latestPayment: PaymentViewDto | null;
  attempts: PaymentViewDto[];
}

export interface OrderTrackingViewDto {
  id: number;
  orderNumber: string;
  orderDate: Date;
  updatedAt: Date;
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
  customer: { id: number; name: string; phone: string };
  merchant: { id: number; name: string; phone: string };
  deliveryPerson: { id: number; name: string; phone: string } | null;
  items: Array<{
    id: number;
    productName: string;
    categoryName: string;
    unitSpec: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  latestPayment: PaymentViewDto | null;
  statusHistory: Array<{
    id: number;
    status: OrderStatus;
    statusLabelAr: string;
    note: string | null;
    changedByName: string | null;
    createdAt: Date;
  }>;
}

export function toPaymentView(payment: Payment): PaymentViewDto {
  return {
    id: payment.id,
    orderId: payment.orderId,
    amount: payment.amount,
    paymentMethod: payment.paymentMethod,
    paymentMethodLabelAr: PAYMENT_METHOD_LABELS_AR[payment.paymentMethod],
    walletPhone: payment.walletPhone,
    transactionRef: payment.transactionRef,
    paymentStatus: payment.paymentStatus,
    paymentStatusLabelAr: PAYMENT_STATUS_LABELS_AR[payment.paymentStatus],
    providerMessage: payment.providerMessage,
    verifiedAt: payment.verifiedAt,
    createdAt: payment.createdAt,
  };
}

export function toOrderTrackingView(
  order: OrderTracking,
  allowedNextStatuses: OrderStatus[],
): OrderTrackingViewDto {
  const latestPayment = order.latestPayment;
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    orderDate: order.orderDate,
    updatedAt: order.updatedAt,
    district: order.district,
    addressDetails: order.addressDetails,
    orderStatus: order.orderStatus,
    orderStatusLabelAr: ORDER_STATUS_LABELS_AR[order.orderStatus],
    paymentStatus: order.paymentStatus,
    paymentStatusLabelAr: PAYMENT_STATUS_LABELS_AR[order.paymentStatus],
    isPaid: order.isPaid(),
    orderTotal: order.orderTotal,
    deliveryFee: order.deliveryFee,
    rejectionReason: order.rejectionReason,
    canCustomerCancel: order.canCustomerCancel(),
    allowedNextStatuses,
    customer: order.customer,
    merchant: order.merchant,
    deliveryPerson: order.deliveryPerson,
    items: order.items.map((item) => ({
      ...item,
      lineTotal: item.quantity * item.unitPrice,
    })),
    latestPayment: latestPayment ? toPaymentView(latestPayment) : null,
    statusHistory: order.statusHistory.map((entry) => ({
      id: entry.id,
      status: entry.status,
      statusLabelAr: ORDER_STATUS_LABELS_AR[entry.status],
      note: entry.note,
      changedByName: entry.changedByName,
      createdAt: entry.createdAt,
    })),
  };
}
