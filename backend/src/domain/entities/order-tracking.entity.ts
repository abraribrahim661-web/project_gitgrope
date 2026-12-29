import {
  ALLOWED_STATUS_TRANSITIONS,
  ORDER_STATUS_REQUIRING_VERIFIED_PAYMENT,
  OrderStatus,
  TERMINAL_ORDER_STATUSES,
} from '../enums/order-status.enum';
import { PaymentStatus } from '../enums/payment-status.enum';
import { Payment } from './payment.entity';

export interface OrderPartyInfo {
  id: number;
  name: string;
  phone: string;
}

export interface OrderItemInfo {
  id: number;
  productName: string;
  categoryName: string;
  unitSpec: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderStatusHistoryEntry {
  id: number;
  status: OrderStatus;
  note: string | null;
  changedByName: string | null;
  createdAt: Date;
}

export interface OrderTrackingProps {
  id: number;
  orderNumber: string;
  customerId: number;
  merchantId: number;
  deliveryPersonId: number | null;
  customer: OrderPartyInfo;
  merchant: OrderPartyInfo;
  deliveryPerson: OrderPartyInfo | null;
  addressDetails: string;
  district: string;
  orderDate: Date;
  orderStatus: OrderStatus;
  orderTotal: number;
  deliveryFee: number;
  rejectionReason: string | null;
  updatedAt: Date;
  items: OrderItemInfo[];
  payments: Payment[];
  statusHistory: OrderStatusHistoryEntry[];
}

export class OrderTracking {
  public readonly id: number;
  public readonly orderNumber: string;
  public readonly customerId: number;
  public readonly merchantId: number;
  public readonly deliveryPersonId: number | null;
  public readonly customer: OrderPartyInfo;
  public readonly merchant: OrderPartyInfo;
  public readonly deliveryPerson: OrderPartyInfo | null;
  public readonly addressDetails: string;
  public readonly district: string;
  public readonly orderDate: Date;
  public readonly orderStatus: OrderStatus;
  public readonly orderTotal: number;
  public readonly deliveryFee: number;
  public readonly rejectionReason: string | null;
  public readonly updatedAt: Date;
  public readonly items: OrderItemInfo[];
  public readonly payments: Payment[];
  public readonly statusHistory: OrderStatusHistoryEntry[];

  constructor(props: OrderTrackingProps) {
    this.id = props.id;
    this.orderNumber = props.orderNumber;
    this.customerId = props.customerId;
    this.merchantId = props.merchantId;
    this.deliveryPersonId = props.deliveryPersonId;
    this.customer = props.customer;
    this.merchant = props.merchant;
    this.deliveryPerson = props.deliveryPerson;
    this.addressDetails = props.addressDetails;
    this.district = props.district;
    this.orderDate = props.orderDate;
    this.orderStatus = props.orderStatus;
    this.orderTotal = props.orderTotal;
    this.deliveryFee = props.deliveryFee;
    this.rejectionReason = props.rejectionReason;
    this.updatedAt = props.updatedAt;
    this.items = props.items;
    this.payments = props.payments;
    this.statusHistory = props.statusHistory;
  }

  get latestPayment(): Payment | null {
    if (this.payments.length === 0) {
      return null;
    }
    const succeeded = this.payments.find((p) => p.isVerifiedSuccess());
    if (succeeded) {
      return succeeded;
    }
    return [...this.payments].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    )[0];
  }

  get paymentStatus(): PaymentStatus {
    return this.latestPayment?.paymentStatus ?? PaymentStatus.PENDING;
  }

  isPaid(): boolean {
    return this.payments.some((p) => p.isVerifiedSuccess());
  }

  isTerminal(): boolean {
    return TERMINAL_ORDER_STATUSES.has(this.orderStatus);
  }

  canTransitionTo(nextStatus: OrderStatus): { allowed: boolean; reason?: string } {
    if (this.isTerminal()) {
      return {
        allowed: false,
        reason: 'لا يمكن تعديل حالة طلب تم تسليمه أو إلغاؤه مسبقاً',
      };
    }

    if (
      ORDER_STATUS_REQUIRING_VERIFIED_PAYMENT.has(nextStatus) &&
      !this.isPaid()
    ) {
      return {
        allowed: false,
        reason: 'لا يمكن متابعة تنفيذ الطلب قبل تأكيد نجاح الدفع الإلكتروني من مزود المحفظة',
      };
    }

    if (!ALLOWED_STATUS_TRANSITIONS[this.orderStatus].includes(nextStatus)) {
      return {
        allowed: false,
        reason: 'الانتقال المطلوب بين حالات الطلب غير مسموح به',
      };
    }

    return { allowed: true };
  }

  canCustomerCancel(): boolean {
    return (
      this.orderStatus === OrderStatus.PENDING_REVIEW ||
      this.orderStatus === OrderStatus.ACCEPTED ||
      this.orderStatus === OrderStatus.PREPARING
    );
  }
}
