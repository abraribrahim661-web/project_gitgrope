import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS_AR,
  OrderStatus,
} from '../enums/order-status.enum.js';
import type { PaymentMethod, PaymentStatus } from '../enums/payment.enum.js';
import {
  InvalidOrderTransitionException,
  ValidationDomainException,
} from '../exceptions/domain.exception.js';

export interface OrderDetailProps {
  id: number;
  orderId: number;
  productId: number;
  productName?: string;
  productImage?: string | null;
  quantity: number;
  unitPrice: number;
}

export class OrderDetail {
  constructor(private readonly props: OrderDetailProps) {}

  get id(): number {
    return this.props.id;
  }
  get orderId(): number {
    return this.props.orderId;
  }
  get productId(): number {
    return this.props.productId;
  }
  get productName(): string | undefined {
    return this.props.productName;
  }
  get productImage(): string | null | undefined {
    return this.props.productImage;
  }
  get quantity(): number {
    return this.props.quantity;
  }
  get unitPrice(): number {
    return this.props.unitPrice;
  }
  get lineTotal(): number {
    return Number((this.props.quantity * this.props.unitPrice).toFixed(2));
  }
}

export interface OrderPaymentSnapshot {
  id: number;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}

export interface CustomerOrderProps {
  id: number;
  customerId: number;
  customerName?: string;
  customerPhone?: string;
  merchantId: number;
  merchantName?: string;
  addressId: number;
  addressDetails?: string;
  orderDate: Date;
  orderStatus: OrderStatus;
  orderTotal: number;
  rejectionReason: string | null;
  details: OrderDetail[];
  payment?: OrderPaymentSnapshot | null;
}

export class CustomerOrder {
  private readonly props: CustomerOrderProps;

  constructor(props: CustomerOrderProps) {
    this.props = { ...props, details: [...props.details] };
  }

  get id(): number {
    return this.props.id;
  }
  get customerId(): number {
    return this.props.customerId;
  }
  get customerName(): string | undefined {
    return this.props.customerName;
  }
  get customerPhone(): string | undefined {
    return this.props.customerPhone;
  }
  get merchantId(): number {
    return this.props.merchantId;
  }
  get merchantName(): string | undefined {
    return this.props.merchantName;
  }
  get addressId(): number {
    return this.props.addressId;
  }
  get addressDetails(): string | undefined {
    return this.props.addressDetails;
  }
  get orderDate(): Date {
    return this.props.orderDate;
  }
  get orderStatus(): OrderStatus {
    return this.props.orderStatus;
  }
  get orderStatusLabel(): string {
    return ORDER_STATUS_LABELS_AR[this.props.orderStatus];
  }
  get orderTotal(): number {
    return this.props.orderTotal;
  }
  get rejectionReason(): string | null {
    return this.props.rejectionReason;
  }
  get details(): OrderDetail[] {
    return [...this.props.details];
  }
  get payment(): OrderPaymentSnapshot | null | undefined {
    return this.props.payment;
  }

  canTransitionTo(nextStatus: OrderStatus): boolean {
    return ALLOWED_ORDER_TRANSITIONS[this.props.orderStatus].includes(nextStatus);
  }

  ensureCanTransitionTo(nextStatus: OrderStatus): void {
    if (!this.canTransitionTo(nextStatus)) {
      throw new InvalidOrderTransitionException(
        ORDER_STATUS_LABELS_AR[this.props.orderStatus],
        ORDER_STATUS_LABELS_AR[nextStatus],
      );
    }
  }

  accept(): void {
    this.ensureCanTransitionTo(OrderStatus.ACCEPTED);
    this.props.orderStatus = OrderStatus.ACCEPTED;
    this.props.rejectionReason = null;
  }

  reject(reason: string): void {
    const trimmed = reason?.trim();
    if (!trimmed || trimmed.length < 3) {
      throw new ValidationDomainException('يجب توضيح سبب رفض الطلب (3 أحرف على الأقل).');
    }
    this.ensureCanTransitionTo(OrderStatus.CANCELLED);
    if (this.props.orderStatus !== OrderStatus.PENDING_REVIEW) {
      throw new InvalidOrderTransitionException(
        ORDER_STATUS_LABELS_AR[this.props.orderStatus],
        'مرفوض / ملغي',
      );
    }
    this.props.orderStatus = OrderStatus.CANCELLED;
    this.props.rejectionReason = trimmed;
  }

  cancel(reason?: string): void {
    this.ensureCanTransitionTo(OrderStatus.CANCELLED);
    this.props.orderStatus = OrderStatus.CANCELLED;
    if (reason && reason.trim().length > 0) {
      this.props.rejectionReason = reason.trim();
    }
  }

  updateStatus(nextStatus: OrderStatus): void {
    this.ensureCanTransitionTo(nextStatus);
    this.props.orderStatus = nextStatus;
  }
}
