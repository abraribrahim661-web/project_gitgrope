import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AccountType } from '../src/domain/value-objects/account-type.enum';
import {
  DeliveryStatus,
  OrderStatus,
} from '../src/domain/value-objects/delivery-status.enum';

/**
 * Idempotent development-only seed script for FR-10 (Delivery & Addresses).
 * Safely preserves all existing database records — never deletes or resets data.
 */
const prisma = new PrismaClient();

async function ensureAccount(params: {
  name: string;
  phone: string;
  email: string;
  password: string;
  accountType: AccountType;
}) {
  const existing = await prisma.account.findUnique({
    where: { phone: params.phone },
  });
  if (existing) {
    return existing;
  }
  const passwordHash = await bcrypt.hash(params.password, 10);
  return prisma.account.create({
    data: {
      name: params.name,
      phone: params.phone,
      email: params.email,
      passwordHash,
      accountType: params.accountType,
    },
  });
}

async function ensureAddress(customerId: number, addressDetails: string) {
  const existing = await prisma.address.findFirst({
    where: { customerId, addressDetails },
  });
  if (existing) return existing;
  return prisma.address.create({
    data: { customerId, addressDetails },
  });
}

async function ensureCategory(categoryName: string) {
  return prisma.category.upsert({
    where: { categoryName },
    update: {},
    create: { categoryName },
  });
}

async function ensureProduct(params: {
  merchantId: number;
  categoryId: number;
  productName: string;
  price: number;
  availableQuantity: number;
}) {
  const existing = await prisma.product.findFirst({
    where: {
      merchantId: params.merchantId,
      productName: params.productName,
    },
  });
  if (existing) return existing;
  return prisma.product.create({
    data: {
      merchantId: params.merchantId,
      categoryId: params.categoryId,
      productName: params.productName,
      price: params.price,
      availableQuantity: params.availableQuantity,
    },
  });
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run FR-10 dev seed script in production!');
  }

  // Ensure baseline accounts exist without modifying existing records
  const delivery1 = await ensureAccount({
    name: 'مسؤول التوصيل (تجريبي)',
    phone: '770000002',
    email: 'delivery@mersal.local',
    password: process.env.SEED_DELIVERY_PASSWORD ?? 'Delivery@12345',
    accountType: AccountType.DELIVERY_PERSON,
  });

  await ensureAccount({
    name: 'أحمد العتيبي (مندوب توصيل)',
    phone: '770000004',
    email: 'delivery2@mersal.local',
    password: process.env.SEED_DELIVERY_PASSWORD ?? 'Delivery@12345',
    accountType: AccountType.DELIVERY_PERSON,
  });

  const customer1 = await ensureAccount({
    name: 'عميل تجريبي',
    phone: '770000003',
    email: 'customer@mersal.local',
    password: process.env.SEED_CUSTOMER_PASSWORD ?? 'Customer@12345',
    accountType: AccountType.CUSTOMER,
  });

  const customer2 = await ensureAccount({
    name: 'سارة محمد (عميلة)',
    phone: '770000005',
    email: 'customer2@mersal.local',
    password: process.env.SEED_CUSTOMER_PASSWORD ?? 'Customer@12345',
    accountType: AccountType.CUSTOMER,
  });

  const merchant = await ensureAccount({
    name: 'متجر الخير للتموين',
    phone: '770000006',
    email: 'merchant@mersal.local',
    password: process.env.SEED_MERCHANT_PASSWORD ?? 'Merchant@12345',
    accountType: AccountType.MERCHANT,
  });

  // Categories & Products
  const groceryCat = await ensureCategory('مواد غذائية');
  const homeCat = await ensureCategory('مستلزمات منزلية');

  const rice = await ensureProduct({
    merchantId: merchant.accountId,
    categoryId: groceryCat.categoryId,
    productName: 'أرز بسمتي 5 كجم',
    price: 4500,
    availableQuantity: 40,
  });
  const oil = await ensureProduct({
    merchantId: merchant.accountId,
    categoryId: groceryCat.categoryId,
    productName: 'زيت طبخ نباتي 1.5 لتر',
    price: 1800,
    availableQuantity: 60,
  });
  const soap = await ensureProduct({
    merchantId: merchant.accountId,
    categoryId: homeCat.categoryId,
    productName: 'منظف منزلي متعدد الاستخدام',
    price: 950,
    availableQuantity: 35,
  });

  // Customer Addresses (mix of order-linked historical & editable standalone)
  const c1AddrMain = await ensureAddress(
    customer1.accountId,
    'صنعاء - حي حدة - شارع صفر - عمارة النور، الدور الثاني',
  );
  await ensureAddress(
    customer1.accountId,
    'صنعاء - شارع الستين الجنوبي - جوار مدرسة الأمل (عنوان قابل للتعديل)',
  );
  const c2AddrMain = await ensureAddress(
    customer2.accountId,
    'صنعاء - حي الأصبحي - جوار جامع التوحيد - منزل رقم 14',
  );

  // Only seed sample orders if none exist for this merchant yet (idempotent!)
  const existingOrdersCount = await prisma.customerOrder.count({
    where: { merchantId: merchant.accountId },
  });

  if (existingOrdersCount === 0) {
    // Order 1: ACCEPTED, no delivery yet (Admin can assign it!)
    await prisma.customerOrder.create({
      data: {
        customerId: customer1.accountId,
        merchantId: merchant.accountId,
        addressId: c1AddrMain.addressId,
        orderStatus: OrderStatus.ACCEPTED,
        orderTotal: 6300,
        orderDetails: {
          create: [
            { productId: rice.productId, quantity: 1, unitPrice: 4500 },
            { productId: oil.productId, quantity: 1, unitPrice: 1800 },
          ],
        },
      },
    });

    // Order 2: PREPARING, no delivery yet (Admin can assign it!)
    await prisma.customerOrder.create({
      data: {
        customerId: customer2.accountId,
        merchantId: merchant.accountId,
        addressId: c2AddrMain.addressId,
        orderStatus: OrderStatus.PREPARING,
        orderTotal: 3700,
        orderDetails: {
          create: [
            { productId: oil.productId, quantity: 1, unitPrice: 1800 },
            { productId: soap.productId, quantity: 2, unitPrice: 950 },
          ],
        },
      },
    });

    // Order 3: ASSIGNED to delivery1 (ready to dispatch -> OUT_FOR_DELIVERY)
    const order3 = await prisma.customerOrder.create({
      data: {
        customerId: customer1.accountId,
        merchantId: merchant.accountId,
        addressId: c1AddrMain.addressId,
        orderStatus: OrderStatus.PREPARING,
        orderTotal: 9000,
        orderDetails: {
          create: [
            { productId: rice.productId, quantity: 2, unitPrice: 4500 },
          ],
        },
      },
    });
    await prisma.delivery.create({
      data: {
        orderId: order3.orderId,
        deliveryPersonId: delivery1.accountId,
        deliveryStatus: DeliveryStatus.ASSIGNED,
      },
    });

    // Order 4: OUT_FOR_DELIVERY by delivery1 (ready to confirm -> DELIVERED)
    const order4 = await prisma.customerOrder.create({
      data: {
        customerId: customer2.accountId,
        merchantId: merchant.accountId,
        addressId: c2AddrMain.addressId,
        orderStatus: OrderStatus.OUT_FOR_DELIVERY,
        orderTotal: 5450,
        orderDetails: {
          create: [
            { productId: rice.productId, quantity: 1, unitPrice: 4500 },
            { productId: soap.productId, quantity: 1, unitPrice: 950 },
          ],
        },
      },
    });
    await prisma.delivery.create({
      data: {
        orderId: order4.orderId,
        deliveryPersonId: delivery1.accountId,
        deliveryStatus: DeliveryStatus.OUT_FOR_DELIVERY,
      },
    });

    // Order 5: DELIVERED by delivery1 (completed history!)
    const order5 = await prisma.customerOrder.create({
      data: {
        customerId: customer1.accountId,
        merchantId: merchant.accountId,
        addressId: c1AddrMain.addressId,
        orderStatus: OrderStatus.DELIVERED,
        orderTotal: 2750,
        orderDetails: {
          create: [
            { productId: oil.productId, quantity: 1, unitPrice: 1800 },
            { productId: soap.productId, quantity: 1, unitPrice: 950 },
          ],
        },
      },
    });
    await prisma.delivery.create({
      data: {
        orderId: order5.orderId,
        deliveryPersonId: delivery1.accountId,
        deliveryStatus: DeliveryStatus.DELIVERED,
        deliveryDate: new Date(),
      },
    });

    console.log('Seeded 5 sample FR-10 orders and 3 deliveries.');
  } else {
    console.log(
      `Skipped order seeding (${existingOrdersCount} orders already exist for merchant).`,
    );
  }

  console.log('FR-10 development seed completed safely.');
}

main()
  .catch((error) => {
    console.error('FR-10 seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
