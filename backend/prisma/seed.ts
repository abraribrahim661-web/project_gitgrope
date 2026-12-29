import 'dotenv/config';
import { AccountType, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Mersal database...');

  const customerHash = await bcrypt.hash('Customer@123', 10);
  const merchantHash = await bcrypt.hash('Merchant@123', 10);
  const deliveryHash = await bcrypt.hash('Delivery@123', 10);
  const adminHash = await bcrypt.hash('Admin@123', 10);

  // Accounts (matching 02-ERD.md ACCOUNT entity)
  const customer = await prisma.account.upsert({
    where: { phone: '777100001' },
    update: { passwordHash: customerHash },
    create: {
      name: 'أبرار السلمي',
      phone: '777100001',
      email: 'abrar@mersal.local',
      passwordHash: customerHash,
      accountType: AccountType.CUSTOMER,
    },
  });

  const merchantAlKhair = await prisma.account.upsert({
    where: { phone: '777200001' },
    update: { passwordHash: merchantHash },
    create: {
      name: 'تموينات الخير',
      phone: '777200001',
      email: 'alkhair@mersal.local',
      passwordHash: merchantHash,
      accountType: AccountType.MERCHANT,
    },
  });

  const merchantAlBaraka = await prisma.account.upsert({
    where: { phone: '777200002' },
    update: { passwordHash: merchantHash },
    create: {
      name: 'أسواق البركة المنزلية',
      phone: '777200002',
      email: 'albaraka@mersal.local',
      passwordHash: merchantHash,
      accountType: AccountType.MERCHANT,
    },
  });

  await prisma.account.upsert({
    where: { phone: '777300001' },
    update: { passwordHash: deliveryHash },
    create: {
      name: 'خالد المنصور (توصيل)',
      phone: '777300001',
      email: 'delivery@mersal.local',
      passwordHash: deliveryHash,
      accountType: AccountType.DELIVERY_PERSON,
    },
  });

  await prisma.account.upsert({
    where: { phone: '777400001' },
    update: { passwordHash: adminHash },
    create: {
      name: 'مدير منصة مرسال',
      phone: '777400001',
      email: 'admin@mersal.local',
      passwordHash: adminHash,
      accountType: AccountType.ADMIN,
    },
  });

  // Default customer address
  const existingAddress = await prisma.address.findFirst({
    where: { customerId: customer.id },
  });
  if (!existingAddress) {
    await prisma.address.create({
      data: {
        customerId: customer.id,
        addressDetails: 'صنعاء - شارع حدة - جوار جولة المصباحي - عمارة 12 شقة 4',
      },
    });
  }

  // Categories
  const categoryNames = [
    'مواد غذائية أساسية',
    'ألبان ومخبوزات',
    'خضروات وفواكه',
    'منظفات ومنزلية',
    'مشروبات',
  ];

  const categories = new Map<string, number>();
  for (const categoryName of categoryNames) {
    const category = await prisma.category.upsert({
      where: { categoryName },
      update: {},
      create: { categoryName },
    });
    categories.set(categoryName, category.id);
  }

  // Products
  const existingProductsCount = await prisma.product.count();
  if (existingProductsCount === 0) {
    await prisma.product.createMany({
      data: [
        {
          merchantId: merchantAlKhair.id,
          categoryId: categories.get('مواد غذائية أساسية')!,
          productName: 'أرز بسمتي 5 كجم',
          image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80',
          price: 4500,
          availableQuantity: 25,
        },
        {
          merchantId: merchantAlKhair.id,
          categoryId: categories.get('مواد غذائية أساسية')!,
          productName: 'زيت طبخ نباتي 1.8 لتر',
          image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&q=80',
          price: 1850,
          availableQuantity: 18,
        },
        {
          merchantId: merchantAlKhair.id,
          categoryId: categories.get('مواد غذائية أساسية')!,
          productName: 'سكر أبيض ناعم 2 كجم',
          image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600&q=80',
          price: 1100,
          availableQuantity: 40,
        },
        {
          merchantId: merchantAlKhair.id,
          categoryId: categories.get('ألبان ومخبوزات')!,
          productName: 'حليب طازج كامل الدسم 1 لتر',
          image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=600&q=80',
          price: 650,
          availableQuantity: 15,
        },
        {
          merchantId: merchantAlKhair.id,
          categoryId: categories.get('خضروات وفواكه')!,
          productName: 'طماطم طازجة 1 كجم',
          image: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=600&q=80',
          price: 500,
          availableQuantity: 30,
        },
        {
          merchantId: merchantAlBaraka.id,
          categoryId: categories.get('منظفات ومنزلية')!,
          productName: 'مسحوق غسيل ملابس 2.5 كجم',
          image: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&q=80',
          price: 2900,
          availableQuantity: 12,
        },
        {
          merchantId: merchantAlBaraka.id,
          categoryId: categories.get('منظفات ومنزلية')!,
          productName: 'سائل تنظيف صحون بالليمون 750 مل',
          image: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=600&q=80',
          price: 800,
          availableQuantity: 22,
        },
        {
          merchantId: merchantAlBaraka.id,
          categoryId: categories.get('مشروبات')!,
          productName: 'شاي أحمر فاخر 100 كيس',
          image: 'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=600&q=80',
          price: 1350,
          availableQuantity: 5,
        },
      ],
    });
  }

  // Ensure customer has an empty shopping cart
  await prisma.shoppingCart.upsert({
    where: { customerId: customer.id },
    update: {},
    create: { customerId: customer.id },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
