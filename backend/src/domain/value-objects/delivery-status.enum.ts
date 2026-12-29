/**
 * Approved Delivery statuses for FR-10.
 * Stored in `DELIVERY.Delivery_Status` in PostgreSQL.
 */
export enum DeliveryStatus {
  ASSIGNED = 'ASSIGNED',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

/**
 * Approved Customer Order statuses from Mersal_SRS.md FR-11.
 * Stored in `CUSTOMER_ORDER.Order_Status` in PostgreSQL.
 */
export enum OrderStatus {
  PENDING_REVIEW = 'PENDING_REVIEW',
  ACCEPTED = 'ACCEPTED',
  PREPARING = 'PREPARING',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

const VALID_DELIVERY_STATUSES = new Set<string>(Object.values(DeliveryStatus));
const VALID_ORDER_STATUSES = new Set<string>(Object.values(OrderStatus));

export function isDeliveryStatus(value: string): value is DeliveryStatus {
  return VALID_DELIVERY_STATUSES.has(value);
}

export function isOrderStatus(value: string): value is OrderStatus {
  return VALID_ORDER_STATUSES.has(value);
}

/**
 * Strict allowed state transitions for a Delivery record.
 * Prevents skipping steps (e.g., ASSIGNED -> DELIVERED) or leaving terminal states.
 */
export const ALLOWED_DELIVERY_TRANSITIONS: Record<
  DeliveryStatus,
  readonly DeliveryStatus[]
> = {
  [DeliveryStatus.ASSIGNED]: [
    DeliveryStatus.OUT_FOR_DELIVERY,
    DeliveryStatus.CANCELLED,
  ],
  [DeliveryStatus.OUT_FOR_DELIVERY]: [
    DeliveryStatus.DELIVERED,
    DeliveryStatus.CANCELLED,
  ],
  [DeliveryStatus.DELIVERED]: [],
  [DeliveryStatus.CANCELLED]: [],
};

export function canTransitionDeliveryStatus(
  from: DeliveryStatus,
  to: DeliveryStatus,
): boolean {
  return ALLOWED_DELIVERY_TRANSITIONS[from].includes(to);
}

/**
 * Maps a DeliveryStatus change to its synchronized CustomerOrder status.
 * Returns null if no Order_Status change is required.
 */
export function mapDeliveryStatusToOrderStatus(
  status: DeliveryStatus,
): OrderStatus | null {
  switch (status) {
    case DeliveryStatus.OUT_FOR_DELIVERY:
      return OrderStatus.OUT_FOR_DELIVERY;
    case DeliveryStatus.DELIVERED:
      return OrderStatus.DELIVERED;
    case DeliveryStatus.CANCELLED:
      return OrderStatus.CANCELLED;
    case DeliveryStatus.ASSIGNED:
      return null;
  }
}

/**
 * Order statuses that are eligible to be assigned to delivery personnel.
 */
export const ASSIGNABLE_ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.ACCEPTED,
  OrderStatus.PREPARING,
];

export function isOrderAssignable(status: string): boolean {
  return ASSIGNABLE_ORDER_STATUSES.includes(status as OrderStatus);
}
