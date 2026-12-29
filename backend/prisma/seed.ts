import {
  AccountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SEED_ACCOUNTS: Array<{
  name: string;
  phone: string;
  email: string;
  accountType: AccountType;
}> = [
  {
    name: 'مدير المنصة',
    phone: '770000001',
    email: 'admin@mersal.local',
    accountType: AccountType.ADMIN,
  },
  {
    name: 'بقالة البركة التموينية',
    phone: '770000002',
    email: 'merchant@mersal.local',
    accountType: AccountType.MERCHANT,
  },
  {
    name: 'أحمد الكبسي',
    phone: '770000003',
    email: 'delivery@mersal.local',
    accountType: AccountType.DELIVERY_PERSON,
  },
  {
    name: 'عبدالرحمن الشامي',
    phone: '770000004',
    email: 'customer@mersal.local',
    accountType: AccountType.CUSTOMER,
  },
];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production.');
  }

  const password = process.env.SEED_DEFAULT_PASSWORD?.trim();
  if (!password || password.length < 8) {
    throw new Error(
      'Set SEED_DEFAULT_PASSWORD (at least 8 characters) in backend/.env before running prisma db seed.',
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const accounts = new Map<AccountType, { id: number }>();
  for (const seed of SEED_ACCOUNTS) {
    const account = await prisma.account.upsert({
      where: { phone: seed.phone },
      update: {
        name: seed.name,
        email: seed.email,
        accountType: seed.accountType,
      },
      create: {
        name: seed.name,
        phone: seed.phone,
        email: seed.email,
        passwordHash,
        accountType: seed.accountType,
      },
    });
    accounts.set(seed.accountType, { id: account.id });
  }

  const customerId = accounts.get(AccountType.CUSTOMER)!.id;
  const merchantId = accounts.get(AccountType.MERCHANT)!.id;
  const deliveryId = accounts.get(AccountType.DELIVERY_PERSON)!.id;
  const adminId = accounts.get(AccountType.ADMIN)!.id;

  const sampleItems = [
    {
      productName: 'أرز بسمتي هندي ممتاز',
      categoryName: 'الحبوب والمواد الأساسية',
      unitSpec: 'كيس 5 كجم',
      quantity: 1,
      unitPrice: 5400,
    },
    {
      productName: 'طماطم صعدي بلدي طازج',
      categoryName: 'الخضروات',
      unitSpec: '1 كجم',
      quantity: 2,
      unitPrice: 600,
    },
    {
      productName: 'زبادي بلدي عائلي طازج',
      categoryName: 'الألبان ومشتقاتها',
      unitSpec: 'عبوة عائلية',
      quantity: 2,
      unitPrice: 450,
    },
    {
      productName: 'زيت نباتي نقي مكرر',
      categoryName: 'الزيوت والدهون',
      unitSpec: 'قارورة 1.8 لتر',
      quantity: 1,
      unitPrice: 2200,
    },
  ];

  // 1. Active preparing order (paid via Jeeb)
  const ord7402 = await prisma.customerOrder.findUnique({
    where: { orderNumber: 'ORD-7402' },
  });
  if (!ord7402) {
    const now = Date.now();
    await prisma.customerOrder.create({
      data: {
        orderNumber: 'ORD-7402',
        customerId,
        merchantId,
        deliveryPersonId: deliveryId,
        addressDetails: 'صنعاء - حي الدائري الغربي، بجوار جولة الجامعة الجديدة، عمارة النور، شقة 6.',
        district: 'صنعاء - حي الدائري',
        orderDate: new Date(now - 25 * 60_000),
        orderStatus: OrderStatus.PREPARING,
        orderTotal: 9700,
        deliveryFee: 0,
        items: { create: sampleItems },
        payments: {
          create: {
            amount: 9700,
            paymentMethod: PaymentMethod.JEEB,
            walletPhone: '770000004',
            transactionRef: 'JEP-98213-YE',
            paymentStatus: PaymentStatus.SUCCESS,
            providerMessage: 'تم تأكيد عملية الدفع بنجاح عبر محفظة جيب الإلكترونية',
            verifiedAt: new Date(now - 22 * 60_000),
          },
        },
        statusHistory: {
          create: [
            {
              status: OrderStatus.PENDING_REVIEW,
              note: 'تم استلام طلبك ومطابقة الأصناف بالنظام',
              changedByAccountId: customerId,
              createdAt: new Date(now - 25 * 60_000),
            },
            {
              status: OrderStatus.ACCEPTED,
              note: 'تم تأكيد توفر المواد وتعيين محطة التعبئة',
              changedByAccountId: merchantId,
              createdAt: new Date(now - 20 * 60_000),
            },
            {
              status: OrderStatus.PREPARING,
              note: 'جاري جمع وتغليف المنتجات في فرع الدائري بعناية وحفظ درجات الحرارة المناسبة',
              changedByAccountId: merchantId,
              createdAt: new Date(now - 12 * 60_000),
            },
          ],
        },
      },
    });
  }

  // 2. Pending review order (awaiting digital wallet payment)
  const ord7405 = await prisma.customerOrder.findUnique({
    where: { orderNumber: 'ORD-7405' },
  });
  if (!ord7405) {
    await prisma.customerOrder.create({
      data: {
        orderNumber: 'ORD-7405',
        customerId,
        merchantId,
        deliveryPersonId: deliveryId,
        addressDetails: 'صنعاء - حي الدائري الغربي، بجوار جولة الجامعة الجديدة، عمارة النور، شقة 6.',
        district: 'صنعاء - حي الدائري',
        orderStatus: OrderStatus.PENDING_REVIEW,
        orderTotal: 9700,
        deliveryFee: 0,
        items: { create: sampleItems },
        statusHistory: {
          create: [
            {
              status: OrderStatus.PENDING_REVIEW,
              note: 'تم استلام طلبك وبانتظار إتمام الدفع الإلكتروني عبر المحفظة الرقمية',
              changedByAccountId: customerId,
            },
          ],
        },
      },
    });
  }

  // 3. Delivered historical order (paid via Jeeb)
  const ord7389 = await prisma.customerOrder.findUnique({
    where: { orderNumber: 'ORD-7389' },
  });
  if (!ord7389) {
    const dayAgo = Date.now() - 24 * 60 * 60_000;
    await prisma.customerOrder.create({
      data: {
        orderNumber: 'ORD-7389',
        customerId,
        merchantId,
        deliveryPersonId: deliveryId,
        addressDetails: 'صنعاء - حي الدائري الغربي، بجوار جولة الجامعة الجديدة، عمارة النور، شقة 6.',
        district: 'صنعاء - حي الدائري',
        orderDate: new Date(dayAgo),
        orderStatus: OrderStatus.DELIVERED,
        orderTotal: 5400,
        deliveryFee: 0,
        items: {
          create: [
            {
              productName: 'أرز بسمتي هندي ممتاز',
              categoryName: 'الحبوب والمواد الأساسية',
              unitSpec: 'كيس 5 كجم',
              quantity: 1,
              unitPrice: 5400,
            },
          ],
        },
        payments: {
          create: {
            amount: 5400,
            paymentMethod: PaymentMethod.JEEB,
            walletPhone: '770000004',
            transactionRef: 'JEP-97102-YE',
            paymentStatus: PaymentStatus.SUCCESS,
            providerMessage: 'تم تأكيد عملية الدفع بنجاح عبر محفظة جيب الإلكترونية',
            verifiedAt: new Date(dayAgo + 2 * 60_000),
          },
        },
        statusHistory: {
          create: [
            {
              status: OrderStatus.PENDING_REVIEW,
              note: 'تم استلام طلبك ومطابقة الأصناف بالنظام',
              changedByAccountId: customerId,
              createdAt: new Date(dayAgo),
            },
            {
              status: OrderStatus.ACCEPTED,
              note: 'تم قبول الطلب وتأكيد الدفع',
              changedByAccountId: merchantId,
              createdAt: new Date(dayAgo + 5 * 60_000),
            },
            {
              status: OrderStatus.PREPARING,
              note: 'تم تجهيز وتغليف الطلب',
              changedByAccountId: merchantId,
              createdAt: new Date(dayAgo + 12 * 60_000),
            },
            {
              status: OrderStatus.OUT_FOR_DELIVERY,
              note: 'خرج الطلب للتوصيل مع المندوب أحمد الكبسي',
              changedByAccountId: deliveryId,
              createdAt: new Date(dayAgo + 22 * 60_000),
            },
            {
              status: OrderStatus.DELIVERED,
              note: 'تم تسليم الطلب بنجاح عند باب المنزل',
              changedByAccountId: adminId,
              createdAt: new Date(dayAgo + 38 * 60_000),
            },
          ],
        },
      },
    });
  }

  console.log(
    `Seeded ${SEED_ACCOUNTS.length} development accounts and sample Sana'a Al-Dairi orders.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
