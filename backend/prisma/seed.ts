import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AccountType } from '../src/domain/value-objects/account-type.enum';

/**
 * Development-only seed script for Mersal Identity Module testing.
 * Safely upserts sample accounts without resetting or deleting existing data.
 *
 * Refuses to run when NODE_ENV === 'production'.
 */
const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run dev seed script in production!');
  }

  const saltRounds = 10;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
  const deliveryPassword =
    process.env.SEED_DELIVERY_PASSWORD ?? 'Delivery@12345';
  const customerPassword =
    process.env.SEED_CUSTOMER_PASSWORD ?? 'Customer@12345';

  const accounts = [
    {
      name: 'مدير المنصة (تجريبي)',
      phone: '770000001',
      email: 'admin@mersal.local',
      passwordHash: await bcrypt.hash(adminPassword, saltRounds),
      accountType: AccountType.ADMIN,
    },
    {
      name: 'مسؤول التوصيل (تجريبي)',
      phone: '770000002',
      email: 'delivery@mersal.local',
      passwordHash: await bcrypt.hash(deliveryPassword, saltRounds),
      accountType: AccountType.DELIVERY_PERSON,
    },
    {
      name: 'عميل تجريبي',
      phone: '770000003',
      email: 'customer@mersal.local',
      passwordHash: await bcrypt.hash(customerPassword, saltRounds),
      accountType: AccountType.CUSTOMER,
    },
  ];

  for (const account of accounts) {
    const result = await prisma.account.upsert({
      where: { phone: account.phone },
      update: {
        name: account.name,
        email: account.email,
        passwordHash: account.passwordHash,
        accountType: account.accountType,
      },
      create: account,
      select: {
        accountId: true,
        name: true,
        phone: true,
        email: true,
        accountType: true,
      },
    });
    console.log(
      `Seeded [${result.accountType}] #${result.accountId}: ${result.email} / ${result.phone}`,
    );
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
