import { OrderStatus } from '@prisma/client';

const transitions: Partial<Record<OrderStatus, readonly OrderStatus[]>> = {
  PENDING: [OrderStatus.ACCEPTED, OrderStatus.REJECTED],
  ACCEPTED: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  PREPARING: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.CANCELLED],
};

export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  return transitions[current]?.includes(next) ?? false;
}

export function restoresInventoryOnTransition(next: OrderStatus): boolean {
  return next === OrderStatus.REJECTED || next === OrderStatus.CANCELLED;
}
