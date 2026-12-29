import { describe, expect, it, vi } from 'vitest';
import type { AddressRepository } from '../src/application/interfaces/address.repository.interface.js';
import type { CartRepository } from '../src/application/interfaces/cart.repository.interface.js';
import type { OrderRepository } from '../src/application/interfaces/order.repository.interface.js';
import type { ProductRepository } from '../src/application/interfaces/product.repository.interface.js';
import { AddToCartUseCase } from '../src/application/use-cases/cart/add-to-cart.use-case.js';
import { AcceptOrderUseCase } from '../src/application/use-cases/orders/accept-order.use-case.js';
import { CancelOrderUseCase } from '../src/application/use-cases/orders/cancel-order.use-case.js';
import { CreateOrderUseCase } from '../src/application/use-cases/orders/create-order.use-case.js';
import { RejectOrderUseCase } from '../src/application/use-cases/orders/reject-order.use-case.js';
import { Address } from '../src/domain/entities/address.entity.js';
import { CartItem } from '../src/domain/entities/cart-item.entity.js';
import { CustomerOrder, OrderDetail } from '../src/domain/entities/customer-order.entity.js';
import { Product } from '../src/domain/entities/product.entity.js';
import { ShoppingCart } from '../src/domain/entities/shopping-cart.entity.js';
import { AccountType } from '../src/domain/enums/account-type.enum.js';
import { OrderStatus } from '../src/domain/enums/order-status.enum.js';
import { PaymentMethod } from '../src/domain/enums/payment.enum.js';
import {
  ForbiddenDomainException,
  InsufficientStockException,
} from '../src/domain/exceptions/domain.exception.js';

describe('Application Layer — Use Cases (with mocked repositories, zero Prisma)', () => {
  const sampleProduct = new Product({
    id: 1,
    merchantId: 2,
    merchantName: 'تموينات الخير',
    categoryId: 1,
    productName: 'زيت طبخ',
    image: null,
    price: 1850,
    availableQuantity: 5,
  });

  const sampleProductMerchant2 = new Product({
    id: 2,
    merchantId: 3,
    merchantName: 'أسواق البركة',
    categoryId: 2,
    productName: 'مسحوق غسيل',
    image: null,
    price: 2900,
    availableQuantity: 4,
  });

  it('AddToCartUseCase accumulates quantity and rejects exceeding available stock', async () => {
    const emptyCart = new ShoppingCart({ id: 1, customerId: 1, createdDate: new Date(), items: [] });
    const cartWith4 = new ShoppingCart({
      id: 1,
      customerId: 1,
      createdDate: new Date(),
      items: [new CartItem({ id: 10, cartId: 1, productId: 1, quantity: 4, product: sampleProduct })],
    });

    const cartRepo: CartRepository = {
      getOrCreateByCustomerId: vi.fn().mockResolvedValueOnce(emptyCart).mockResolvedValueOnce(cartWith4),
      upsertItem: vi.fn().mockResolvedValue(cartWith4),
      findItemOwnership: vi.fn(),
      updateItemQuantity: vi.fn(),
      removeItem: vi.fn(),
      clearCart: vi.fn(),
    };
    const productRepo: ProductRepository = {
      findById: vi.fn().mockResolvedValue(sampleProduct),
      findAll: vi.fn(),
    };

    const useCase = new AddToCartUseCase(cartRepo, productRepo);
    const result = await useCase.execute({ customerId: 1, productId: 1, quantity: 4 });
    expect(result.totalAmount).toBe(7400);
    expect(cartRepo.upsertItem).toHaveBeenCalledWith(1, 1, 4);

    // Adding 2 more exceeds stock of 5
    await expect(useCase.execute({ customerId: 1, productId: 1, quantity: 2 })).rejects.toThrow(
      InsufficientStockException,
    );
  });

  it('CreateOrderUseCase splits multi-merchant cart into separate merchant orders and saves address', async () => {
    const cart = new ShoppingCart({
      id: 1,
      customerId: 1,
      createdDate: new Date(),
      items: [
        new CartItem({ id: 1, cartId: 1, productId: 1, quantity: 2, product: sampleProduct }),
        new CartItem({ id: 2, cartId: 1, productId: 2, quantity: 1, product: sampleProductMerchant2 }),
      ],
    });

    const cartRepo: CartRepository = {
      getOrCreateByCustomerId: vi.fn().mockResolvedValue(cart),
      upsertItem: vi.fn(),
      findItemOwnership: vi.fn(),
      updateItemQuantity: vi.fn(),
      removeItem: vi.fn(),
      clearCart: vi.fn(),
    };

    const addressRepo: AddressRepository = {
      findById: vi.fn(),
      findByCustomerId: vi.fn(),
      create: vi.fn().mockResolvedValue(
        new Address({ id: 99, customerId: 1, addressDetails: 'صنعاء - شارع الستين', createdDate: new Date() }),
      ),
    };

    const orderRepo: OrderRepository = {
      createOrdersFromCart: vi.fn().mockImplementation(async (_cartId, groups) =>
        groups.map(
          (g: { merchantId: number; orderTotal: number }, idx: number) =>
            new CustomerOrder({
              id: idx + 1,
              customerId: 1,
              merchantId: g.merchantId,
              addressId: 99,
              orderDate: new Date(),
              orderStatus: OrderStatus.PENDING_REVIEW,
              orderTotal: g.orderTotal,
              rejectionReason: null,
              details: [new OrderDetail({ id: idx + 1, orderId: idx + 1, productId: 1, quantity: 1, unitPrice: g.orderTotal })],
            }),
        ),
      ),
      findById: vi.fn(),
      findByCustomerId: vi.fn(),
      findByMerchantId: vi.fn(),
      acceptOrderAndReserveStock: vi.fn(),
      updateOrderStatus: vi.fn(),
    };

    const useCase = new CreateOrderUseCase(cartRepo, addressRepo, orderRepo);
    const created = await useCase.execute({
      customerId: 1,
      addressDetails: 'صنعاء - شارع الستين',
      contactPhone: '777100001',
      paymentMethod: PaymentMethod.JAIB_WALLET,
    });

    expect(addressRepo.create).toHaveBeenCalledOnce();
    expect(created).toHaveLength(2);
    expect(created[0].orderTotal).toBe(3700);
    expect(created[1].orderTotal).toBe(2900);
    expect(created[0].orderStatus).toBe(OrderStatus.PENDING_REVIEW);
  });

  it('AcceptOrderUseCase & RejectOrderUseCase enforce merchant ownership', async () => {
    const order = new CustomerOrder({
      id: 5,
      customerId: 1,
      merchantId: 2,
      addressId: 1,
      orderDate: new Date(),
      orderStatus: OrderStatus.PENDING_REVIEW,
      orderTotal: 1850,
      rejectionReason: null,
      details: [],
    });

    const orderRepo: OrderRepository = {
      createOrdersFromCart: vi.fn(),
      findById: vi.fn().mockResolvedValue(order),
      findByCustomerId: vi.fn(),
      findByMerchantId: vi.fn(),
      acceptOrderAndReserveStock: vi.fn().mockResolvedValue(
        new CustomerOrder({
          id: 5,
          customerId: 1,
          merchantId: 2,
          addressId: 1,
          orderDate: new Date(),
          orderStatus: OrderStatus.ACCEPTED,
          orderTotal: 1850,
          rejectionReason: null,
          details: [],
        }),
      ),
      updateOrderStatus: vi.fn().mockResolvedValue(
        new CustomerOrder({
          id: 5,
          customerId: 1,
          merchantId: 2,
          addressId: 1,
          orderDate: new Date(),
          orderStatus: OrderStatus.CANCELLED,
          orderTotal: 1850,
          rejectionReason: 'غير متوفر',
          details: [],
        }),
      ),
    };

    const acceptUseCase = new AcceptOrderUseCase(orderRepo);
    await expect(
      acceptUseCase.execute({ orderId: 5, merchantId: 999, userRole: AccountType.MERCHANT }),
    ).rejects.toThrow(ForbiddenDomainException);

    const accepted = await acceptUseCase.execute({
      orderId: 5,
      merchantId: 2,
      userRole: AccountType.MERCHANT,
    });
    expect(accepted.orderStatus).toBe(OrderStatus.ACCEPTED);

    const rejectUseCase = new RejectOrderUseCase(orderRepo);
    await expect(
      rejectUseCase.execute({
        orderId: 5,
        merchantId: 999,
        userRole: AccountType.MERCHANT,
        reason: 'غير متوفر',
      }),
    ).rejects.toThrow(ForbiddenDomainException);
  });

  it('CancelOrderUseCase forbids customer from cancelling an already accepted order', async () => {
    const acceptedOrder = new CustomerOrder({
      id: 7,
      customerId: 1,
      merchantId: 2,
      addressId: 1,
      orderDate: new Date(),
      orderStatus: OrderStatus.ACCEPTED,
      orderTotal: 1850,
      rejectionReason: null,
      details: [],
    });

    const orderRepo: OrderRepository = {
      createOrdersFromCart: vi.fn(),
      findById: vi.fn().mockResolvedValue(acceptedOrder),
      findByCustomerId: vi.fn(),
      findByMerchantId: vi.fn(),
      acceptOrderAndReserveStock: vi.fn(),
      updateOrderStatus: vi.fn(),
    };

    const cancelUseCase = new CancelOrderUseCase(orderRepo);
    await expect(
      cancelUseCase.execute({ orderId: 7, customerId: 1, userRole: AccountType.CUSTOMER }),
    ).rejects.toThrow(ForbiddenDomainException);
  });
});
