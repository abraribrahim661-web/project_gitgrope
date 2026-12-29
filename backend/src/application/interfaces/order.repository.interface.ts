import type { CustomerOrder } from '../../domain/entities/customer-order.entity.js';
import type { OrderStatus } from '../../domain/enums/order-status.enum.js';
import type { PaymentMethod } from '../../domain/enums/payment.enum.js';

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

export interface CreateOrderItemInput {
  productId: number;
  quantity: number;
  unitPrice: number;
}

export interface CreateOrderGroupInput {
  customerId: number;
  merchantId: number;
  addressId: number;
  orderTotal: number;
  paymentMethod: PaymentMethod;
  items: CreateOrderItemInput[];
  notificationMessage: string;
}

export interface OrderRepository {
  /**
   * Persists one order per merchant inside a single database transaction,
   * creates ORDER_DETAIL + PAYMENT (PENDING) + NOTIFICATION records,
   * and clears the customer's shopping cart atomically.
   */
  createOrdersFromCart(
    cartId: number,
    orders: CreateOrderGroupInput[],
  ): Promise<CustomerOrder[]>;

  findById(orderId: number): Promise<CustomerOrder | null>;
  findByCustomerId(customerId: number): Promise<CustomerOrder[]>;
  findByMerchantId(merchantId: number): Promise<CustomerOrder[]>;

  /**
   * Atomically verifies and decrements PRODUCT.Available_Quantity,
   * updates order status to ACCEPTED, and records a customer notification.
   */
  acceptOrderAndReserveStock(
    orderId: number,
    notificationMessage: string,
  ): Promise<CustomerOrder>;

  /**
   * Updates order status (e.g., PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED),
   * optionally saves rejectionReason, optionally restores stock (if cancelling an
   * already-accepted/preparing order), and records a customer notification.
   */
  updateOrderStatus(params: {
    orderId: number;
    status: OrderStatus;
    rejectionReason?: string | null;
    restoreStock?: boolean;
    notificationMessage: string;
  }): Promise<CustomerOrder>;
}
