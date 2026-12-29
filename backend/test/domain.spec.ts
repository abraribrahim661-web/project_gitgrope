import { describe, expect, it } from 'vitest';
import { CartItem } from '../src/domain/entities/cart-item.entity.js';
import { CustomerOrder, OrderDetail } from '../src/domain/entities/customer-order.entity.js';
import { Product } from '../src/domain/entities/product.entity.js';
import { ShoppingCart } from '../src/domain/entities/shopping-cart.entity.js';
import { OrderStatus } from '../src/domain/enums/order-status.enum.js';
import {
  EmptyCartException,
  InsufficientStockException,
  InvalidOrderTransitionException,
  ValidationDomainException,
} from '../src/domain/exceptions/domain.exception.js';

function makeProduct(overrides: Partial<{ id: number; merchantId: number; merchantName: string; price: number; availableQuantity: number; productName: string }> = {}) {
  return new Product({
    id: overrides.id ?? 1,
    merchantId: overrides.merchantId ?? 2,
    merchantName: overrides.merchantName ?? 'تموينات الخير',
    categoryId: 1,
    productName: overrides.productName ?? 'أرز بسمتي',
    image: null,
    price: overrides.price ?? 1000,
    availableQuantity: overrides.availableQuantity ?? 5,
  });
}

describe('Domain Layer — ShoppingCart & Product', () => {
  it('calculates totalItems and totalAmount automatically', () => {
    const p1 = makeProduct({ id: 1, price: 1500, availableQuantity: 10 });
    const p2 = makeProduct({ id: 2, price: 500, availableQuantity: 10 });

    const cart = new ShoppingCart({
      id: 1,
      customerId: 1,
      createdDate: new Date(),
      items: [
        new CartItem({ id: 1, cartId: 1, productId: 1, quantity: 2, product: p1 }),
        new CartItem({ id: 2, cartId: 1, productId: 2, quantity: 3, product: p2 }),
      ],
    });

    expect(cart.totalItems).toBe(5);
    expect(cart.totalAmount).toBe(4500);
  });

  it('groups cart items by merchant for single-merchant CUSTOMER_ORDER records', () => {
    const p1 = makeProduct({ id: 1, merchantId: 2, merchantName: 'الخير', price: 1000 });
    const p2 = makeProduct({ id: 2, merchantId: 3, merchantName: 'البركة', price: 800 });

    const cart = new ShoppingCart({
      id: 1,
      customerId: 1,
      createdDate: new Date(),
      items: [
        new CartItem({ id: 1, cartId: 1, productId: 1, quantity: 2, product: p1 }),
        new CartItem({ id: 2, cartId: 1, productId: 2, quantity: 1, product: p2 }),
      ],
    });

    const groups = cart.groupByMerchant();
    expect(groups).toHaveLength(2);
    expect(groups[0].subtotal).toBe(2000);
    expect(groups[1].subtotal).toBe(800);
  });

  it('throws EmptyCartException when validating an empty cart', () => {
    const cart = new ShoppingCart({ id: 1, customerId: 1, createdDate: new Date(), items: [] });
    expect(() => cart.ensureNotEmpty()).toThrow(EmptyCartException);
  });

  it('throws InsufficientStockException when requested quantity exceeds stock', () => {
    const product = makeProduct({ availableQuantity: 3 });
    expect(() => product.ensureStockAvailable(4)).toThrow(InsufficientStockException);
  });
});

describe('Domain Layer — CustomerOrder transitions', () => {
  function makeOrder(status: OrderStatus) {
    return new CustomerOrder({
      id: 10,
      customerId: 1,
      merchantId: 2,
      addressId: 1,
      orderDate: new Date(),
      orderStatus: status,
      orderTotal: 2000,
      rejectionReason: null,
      details: [
        new OrderDetail({ id: 1, orderId: 10, productId: 1, quantity: 2, unitPrice: 1000 }),
      ],
    });
  }

  it('allows PENDING_REVIEW -> ACCEPTED -> PREPARING -> OUT_FOR_DELIVERY -> DELIVERED', () => {
    const order = makeOrder(OrderStatus.PENDING_REVIEW);
    order.accept();
    expect(order.orderStatus).toBe(OrderStatus.ACCEPTED);

    order.updateStatus(OrderStatus.PREPARING);
    expect(order.orderStatus).toBe(OrderStatus.PREPARING);

    order.updateStatus(OrderStatus.OUT_FOR_DELIVERY);
    expect(order.orderStatus).toBe(OrderStatus.OUT_FOR_DELIVERY);

    order.updateStatus(OrderStatus.DELIVERED);
    expect(order.orderStatus).toBe(OrderStatus.DELIVERED);
  });

  it('requires a rejection reason when rejecting a pending order', () => {
    const order = makeOrder(OrderStatus.PENDING_REVIEW);
    expect(() => order.reject('  ')).toThrow(ValidationDomainException);

    order.reject('نفذت الكمية من المخزن');
    expect(order.orderStatus).toBe(OrderStatus.CANCELLED);
    expect(order.rejectionReason).toBe('نفذت الكمية من المخزن');
  });

  it('prevents invalid transition from DELIVERED to PREPARING', () => {
    const order = makeOrder(OrderStatus.DELIVERED);
    expect(() => order.updateStatus(OrderStatus.PREPARING)).toThrow(
      InvalidOrderTransitionException,
    );
  });
});
