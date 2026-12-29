import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import {
  ACCOUNT_REPOSITORY,
  type AccountRepository,
} from '../src/application/interfaces/account.repository.interface.js';
import {
  ADDRESS_REPOSITORY,
  type AddressRepository,
} from '../src/application/interfaces/address.repository.interface.js';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../src/application/interfaces/cart.repository.interface.js';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
} from '../src/application/interfaces/notification.repository.interface.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../src/application/interfaces/order.repository.interface.js';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../src/application/interfaces/product.repository.interface.js';
import { Account } from '../src/domain/entities/account.entity.js';
import { Address } from '../src/domain/entities/address.entity.js';
import { CartItem } from '../src/domain/entities/cart-item.entity.js';
import { CustomerOrder, OrderDetail } from '../src/domain/entities/customer-order.entity.js';
import { Product } from '../src/domain/entities/product.entity.js';
import { ShoppingCart } from '../src/domain/entities/shopping-cart.entity.js';
import { OrderStatus } from '../src/domain/enums/order-status.enum.js';
import { PaymentStatus } from '../src/domain/enums/payment.enum.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { DomainExceptionFilter } from '../src/presentation/filters/domain-exception.filter.js';
import { AuthRateLimitGuard } from '../src/presentation/guards/auth-rate-limit.guard.js';

describe('Mersal HTTP E2E — Identity (JWT + RBAC) + Cart & Orders', () => {
  let app: INestApplication;
  let rateLimitGuard: AuthRateLimitGuard;

  // Lightweight in-memory stores to exercise the entire NestJS HTTP stack
  let accounts: Account[] = [];
  let nextAccountId = 1;
  let addresses: Address[] = [];
  let nextAddressId = 1;
  let cartItems: Array<{ id: number; cartId: number; productId: number; quantity: number }> = [];
  let nextCartItemId = 1;
  let orders: CustomerOrder[] = [];
  let nextOrderId = 1;
  let products: Product[] = [];

  const resetStores = () => {
    accounts = [];
    nextAccountId = 1;
    addresses = [];
    nextAddressId = 1;
    cartItems = [];
    nextCartItemId = 1;
    orders = [];
    nextOrderId = 1;
    products = [
      new Product({
        id: 1,
        merchantId: 2,
        merchantName: 'تموينات الخير',
        categoryId: 1,
        categoryName: 'مواد غذائية أساسية',
        productName: 'أرز بسمتي 5 كجم',
        image: null,
        price: 4500,
        availableQuantity: 10,
      }),
    ];
  };

  const makeCart = (customerId: number) =>
    new ShoppingCart({
      id: customerId,
      customerId,
      createdDate: new Date(),
      items: cartItems
        .filter((i) => i.cartId === customerId)
        .map(
          (i) =>
            new CartItem({
              id: i.id,
              cartId: i.cartId,
              productId: i.productId,
              quantity: i.quantity,
              product: products.find((p) => p.id === i.productId)!,
            }),
        ),
    });

  beforeAll(async () => {
    process.env.JWT_SECRET = 'e2e-test-secret-key-at-least-32-chars-long';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.AUTH_RATE_LIMIT_MAX = '5';
    process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';

    const inMemoryAccountRepo: AccountRepository = {
      async findById(id) {
        return accounts.find((a) => a.id === id) ?? null;
      },
      async findByPhone(phone) {
        return accounts.find((a) => a.phone === phone) ?? null;
      },
      async findByEmail(email) {
        return accounts.find((a) => a.email === email) ?? null;
      },
      async findByPhoneOrEmail(identifier) {
        return accounts.find((a) => a.phone === identifier || a.email === identifier) ?? null;
      },
      async create(input) {
        const created = new Account({ id: nextAccountId++, ...input });
        accounts.push(created);
        return created;
      },
      async updateProfile(id, input) {
        const idx = accounts.findIndex((a) => a.id === id);
        const existing = accounts[idx];
        const updated = new Account({
          id: existing.id,
          name: input.name,
          phone: existing.phone,
          email: input.email,
          passwordHash: existing.passwordHash,
          accountType: existing.accountType,
          isActive: existing.isActive,
        });
        accounts[idx] = updated;
        return updated;
      },
      async updatePasswordHash(id, passwordHash) {
        const idx = accounts.findIndex((a) => a.id === id);
        const existing = accounts[idx];
        accounts[idx] = new Account({
          id: existing.id,
          name: existing.name,
          phone: existing.phone,
          email: existing.email,
          passwordHash,
          accountType: existing.accountType,
          isActive: existing.isActive,
        });
      },
    };

    const inMemoryProductRepo: ProductRepository = {
      async findById(id) {
        return products.find((p) => p.id === id) ?? null;
      },
      async findAll(filter) {
        return products.filter((product) => {
          const matchesSearch =
            !filter?.search ||
            product.productName
              .toLowerCase()
              .includes(filter.search.toLowerCase());
          return (
            matchesSearch &&
            (!filter?.categoryId || product.categoryId === filter.categoryId) &&
            (!filter?.merchantId || product.merchantId === filter.merchantId)
          );
        });
      },
    };

    const inMemoryCartRepo: CartRepository = {
      async getOrCreateByCustomerId(customerId) {
        return makeCart(customerId);
      },
      async upsertItem(cartId, productId, quantity) {
        const existing = cartItems.find((i) => i.cartId === cartId && i.productId === productId);
        if (existing) {
          existing.quantity = quantity;
        } else {
          cartItems.push({ id: nextCartItemId++, cartId, productId, quantity });
        }
        return makeCart(cartId);
      },
      async findItemOwnership(cartItemId) {
        const item = cartItems.find((i) => i.id === cartItemId);
        if (!item) return null;
        return { ...item, customerId: item.cartId };
      },
      async updateItemQuantity(cartItemId, quantity) {
        const item = cartItems.find((i) => i.id === cartItemId);
        if (item) item.quantity = quantity;
      },
      async removeItem(cartItemId) {
        cartItems = cartItems.filter((i) => i.id !== cartItemId);
      },
      async clearCart(cartId) {
        cartItems = cartItems.filter((i) => i.cartId !== cartId);
      },
    };

    const inMemoryAddressRepo: AddressRepository = {
      async findById(id) {
        return addresses.find((a) => a.id === id) ?? null;
      },
      async findByCustomerId(customerId) {
        return addresses.filter((a) => a.customerId === customerId);
      },
      async create(customerId, addressDetails) {
        const created = new Address({
          id: nextAddressId++,
          customerId,
          addressDetails,
          createdDate: new Date(),
        });
        addresses.push(created);
        return created;
      },
    };

    const inMemoryOrderRepo: OrderRepository = {
      async createOrdersFromCart(cartId, groups) {
        const createdOrders: CustomerOrder[] = groups.map((g) => {
          const orderId = nextOrderId++;
          const order = new CustomerOrder({
            id: orderId,
            customerId: g.customerId,
            merchantId: g.merchantId,
            addressId: g.addressId,
            orderDate: new Date(),
            orderStatus: OrderStatus.PENDING_REVIEW,
            orderTotal: g.orderTotal,
            rejectionReason: null,
            details: g.items.map(
              (item, idx) =>
                new OrderDetail({
                  id: idx + 1,
                  orderId,
                  productId: item.productId,
                  quantity: item.quantity,
                  unitPrice: item.unitPrice,
                }),
            ),
            payment: {
              id: orderId,
              amount: g.orderTotal,
              paymentMethod: g.paymentMethod,
              paymentStatus: PaymentStatus.PENDING,
            },
          });
          orders.push(order);
          return order;
        });
        cartItems = cartItems.filter((i) => i.cartId !== cartId);
        return createdOrders;
      },
      async findById(id) {
        return orders.find((o) => o.id === id) ?? null;
      },
      async findByCustomerId(customerId) {
        return orders.filter((o) => o.customerId === customerId);
      },
      async findByMerchantId(merchantId) {
        return orders.filter((o) => o.merchantId === merchantId);
      },
      async acceptOrderAndReserveStock(orderId) {
        const order = orders.find((o) => o.id === orderId)!;
        if (order.orderStatus !== OrderStatus.ACCEPTED) {
          order.accept();
        }
        return order;
      },
      async updateOrderStatus(params) {
        const order = orders.find((o) => o.id === params.orderId)!;
        if (params.status === OrderStatus.CANCELLED && params.rejectionReason) {
          order.reject(params.rejectionReason);
        } else {
          order.updateStatus(params.status);
        }
        return order;
      },
    };

    const inMemoryNotificationRepo: NotificationRepository = {
      async create() {},
      async findByCustomerId() {
        return [];
      },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleInit: async () => {}, onModuleDestroy: async () => {} })
      .overrideProvider(ACCOUNT_REPOSITORY)
      .useValue(inMemoryAccountRepo)
      .overrideProvider(PRODUCT_REPOSITORY)
      .useValue(inMemoryProductRepo)
      .overrideProvider(CART_REPOSITORY)
      .useValue(inMemoryCartRepo)
      .overrideProvider(ADDRESS_REPOSITORY)
      .useValue(inMemoryAddressRepo)
      .overrideProvider(ORDER_REPOSITORY)
      .useValue(inMemoryOrderRepo)
      .overrideProvider(NOTIFICATION_REPOSITORY)
      .useValue(inMemoryNotificationRepo)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();

    rateLimitGuard = app.get(AuthRateLimitGuard);
  });

  beforeEach(() => {
    resetStores();
    rateLimitGuard.reset();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers Customer & Trader, enforces JWT + RBAC, updates profile/password, and completes order flow', async () => {
    const http = app.getHttpServer();

    // 1. Unauthenticated access to cart -> 401
    await request(http).get('/api/cart').expect(401);
    await request(http).get('/api/auth/me').expect(401);

    // 2. Public registration blocks ADMIN -> 400
    await request(http)
      .post('/api/auth/register')
      .send({
        name: 'Fake Admin',
        phone: '777000000',
        password: 'Password123',
        accountType: 'ADMIN',
      })
      .expect(400);

    // 3. Register Customer (id = 1)
    const custReg = await request(http)
      .post('/api/auth/register')
      .send({
        name: 'أبرار السلمي',
        phone: '777100001',
        email: 'abrar@mersal.local',
        password: 'Password123',
        accountType: 'CUSTOMER',
      })
      .expect(201);

    const customerToken = custReg.body.accessToken as string;
    expect(customerToken).toBeTruthy();
    expect(custReg.body.user.passwordHash).toBeUndefined();

    // 4. Register Trader / Merchant (id = 2)
    const merchReg = await request(http)
      .post('/api/auth/register')
      .send({
        name: 'تموينات الخير',
        phone: '777200001',
        password: 'Password123',
        accountType: 'MERCHANT',
      })
      .expect(201);

    const merchantToken = merchReg.body.accessToken as string;

    // 5. Update Customer profile & password
    const updatedProfile = await request(http)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'أبرار محدثة', email: 'abrar.new@mersal.local' })
      .expect(200);
    expect(updatedProfile.body.name).toBe('أبرار محدثة');

    await request(http)
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ currentPassword: 'WrongPassword', newPassword: 'NewPassword123' })
      .expect(401);

    await request(http)
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword123' })
      .expect(200);

    // Login with new password succeeds
    await request(http)
      .post('/api/auth/login')
      .send({ identifier: 'abrar.new@mersal.local', password: 'NewPassword123' })
      .expect(200);

    // 6. RBAC: Trader cannot access Customer cart (403); Customer cannot access Merchant orders (403)
    await request(http)
      .get('/api/cart')
      .set('Authorization', `Bearer ${merchantToken}`)
      .expect(403);
    await request(http)
      .get('/api/merchant/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    // 7. Customer adds product to cart -> automatic total
    const cartRes = await request(http)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: 1, quantity: 2 })
      .expect(201);
    expect(cartRes.body.totalAmount).toBe(9000);

    // 8. Customer creates order -> sent to Trader (merchantId = 2) and cart cleared
    const orderRes = await request(http)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        addressDetails: 'صنعاء - شارع حدة - عمارة 10',
        contactPhone: '777100001',
        paymentMethod: 'JAIB_WALLET',
      })
      .expect(201);
    expect(orderRes.body).toHaveLength(1);
    expect(orderRes.body[0].orderStatus).toBe('PENDING_REVIEW');
    expect(orderRes.body[0].orderTotal).toBe(9000);
    const createdOrderId = orderRes.body[0].id as number;

    const emptyCart = await request(http)
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(emptyCart.body.totalItems).toBe(0);

    // 9. Trader receives and accepts the order
    const incoming = await request(http)
      .get('/api/merchant/orders')
      .set('Authorization', `Bearer ${merchantToken}`)
      .expect(200);
    expect(incoming.body).toHaveLength(1);

    const accepted = await request(http)
      .post(`/api/merchant/orders/${createdOrderId}/accept`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .expect(201);
    expect(accepted.body.orderStatus).toBe('ACCEPTED');
  });

  it('enforces rate limiting (429) on repeated login attempts', async () => {
    const http = app.getHttpServer();

    for (let i = 0; i < 5; i += 1) {
      await request(http)
        .post('/api/auth/login')
        .send({ identifier: '777999999', password: 'wrong' })
        .expect(401);
    }

    await request(http)
      .post('/api/auth/login')
      .send({ identifier: '777999999', password: 'wrong' })
      .expect(429);
  });

  it('rejects disabled accounts at login and invalidates their existing JWT', async () => {
    const http = app.getHttpServer();
    const registration = await request(http)
      .post('/api/auth/register')
      .send({
        name: 'أبرار السلمي',
        phone: '777100001',
        password: 'Password123',
        accountType: 'CUSTOMER',
      })
      .expect(201);
    const token = registration.body.accessToken as string;
    const activeAccount = accounts[0];
    accounts[0] = new Account({
      id: activeAccount.id,
      name: activeAccount.name,
      phone: activeAccount.phone,
      email: activeAccount.email,
      passwordHash: activeAccount.passwordHash,
      accountType: activeAccount.accountType,
      isActive: false,
    });

    await request(http)
      .post('/api/auth/login')
      .send({ identifier: '777100001', password: 'Password123' })
      .expect(401);
    await request(http)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  it('validates product filters instead of passing malformed identifiers to persistence', async () => {
    const http = app.getHttpServer();

    const invalidCategoryFilter = await request(http).get(
      '/api/products?categoryId=not-a-number',
    );
    expect(
      invalidCategoryFilter.status,
      JSON.stringify(invalidCategoryFilter.body),
    ).toBe(400);
    await request(http).get('/api/products?merchantId=0').expect(400);
    const productsResponse = await request(http)
      .get('/api/products?categoryId=1&merchantId=2')
      .expect(200);

    expect(productsResponse.body).toHaveLength(1);
  });
});
