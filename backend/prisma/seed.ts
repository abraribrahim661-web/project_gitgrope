import 'dotenv/config';
import { randomBytes, scrypt } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function scryptAsync(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$16384$8$1$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

async function main() {
  const passwordHash = await hashPassword('MersalDemoPass123');
  const customer = await prisma.account.upsert({
    where: { phone: '777000000' },
    update: { name: 'عميل مرسال', email: 'customer@mersal.local', passwordHash, accountType: 'CUSTOMER' },
    create: { name: 'عميل مرسال', phone: '777000000', email: 'customer@mersal.local', passwordHash, accountType: 'CUSTOMER' },
  });
  const merchant = await prisma.account.upsert({
    where: { phone: '777111111' },
    update: { name: 'سوق مرسال', email: 'merchant@mersal.local', passwordHash, accountType: 'MERCHANT' },
    create: { name: 'سوق مرسال', phone: '777111111', email: 'merchant@mersal.local', passwordHash, accountType: 'MERCHANT' },
  });

  const existingAddress = await prisma.address.findFirst({ where: { customerId: customer.id } });
  if (!existingAddress) {
    await prisma.address.create({ data: { customerId: customer.id, addressDetails: 'صنعاء - الدائري' } });
  }

  const grains = await prisma.category.upsert({
    where: { name: 'حبوب وأرز' },
    update: {},
    create: { name: 'حبوب وأرز' },
  });
  const oils = await prisma.category.upsert({
    where: { name: 'زيوت وسمن' },
    update: {},
    create: { name: 'زيوت وسمن' },
  });

  const products = [
    { categoryId: grains.id, name: 'أرز بسمتي فاخر 5 كجم', description: 'أرز بسمتي فاخر منزرع بعناية', price: 4850, availableQuantity: 35 },
    { categoryId: grains.id, name: 'أرز المصري 1 كجم', description: 'أرز أبيض مصري', price: 950, availableQuantity: 50 },
    { categoryId: grains.id, name: 'أرز صحي كامل الحبة 2 كجم', description: 'حبوب كاملة غنية بالألياف', price: 2100, availableQuantity: 24 },
    { categoryId: oils.id, name: 'زيت سلا دهن 5 لتر', description: 'زيت نباتي للطبخ اليومي', price: 8900, availableQuantity: 18 },
    { categoryId: oils.id, name: 'سمن نباتي 1 كجم', description: 'سمن نباتي للمائدة', price: 1450, availableQuantity: 30 },
  ];

  for (const product of products) {
    const existing = await prisma.product.findFirst({
      where: { merchantId: merchant.id, name: product.name },
    });
    if (existing) {
      const { availableQuantity: _availableQuantity, ...catalogData } = product;
      await prisma.product.update({ where: { id: existing.id }, data: catalogData });
    } else {
      await prisma.product.create({ data: { ...product, merchantId: merchant.id, imageUrl: '' } });
    }
  }

  console.log('Seeded Mersal demo accounts and products without deleting existing data.');
}

main()
  .catch((error) => {
    console.error('Failed to seed Mersal database:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
