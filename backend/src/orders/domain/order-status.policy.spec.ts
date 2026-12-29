import { OrderStatus } from '@prisma/client';
import {
  canTransitionOrderStatus,
  restoresInventoryOnTransition,
} from './order-status.policy';

describe('order status domain policy', () => {
  it('allows only the documented merchant transitions', () => {
    expect(canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.ACCEPTED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.REJECTED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.ACCEPTED, OrderStatus.PREPARING)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PREPARING, OrderStatus.CANCELLED)).toBe(true);
  });

  it('rejects invalid and terminal transitions', () => {
    expect(canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.DELIVERED)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.REJECTED, OrderStatus.ACCEPTED)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.DELIVERED, OrderStatus.CANCELLED)).toBe(false);
  });

  it('restores inventory only when an order is rejected or cancelled', () => {
    expect(restoresInventoryOnTransition(OrderStatus.REJECTED)).toBe(true);
    expect(restoresInventoryOnTransition(OrderStatus.CANCELLED)).toBe(true);
    expect(restoresInventoryOnTransition(OrderStatus.ACCEPTED)).toBe(false);
  });
});
