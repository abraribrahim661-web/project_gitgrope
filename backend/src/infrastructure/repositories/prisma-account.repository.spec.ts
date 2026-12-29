import { Prisma } from '@prisma/client';
import { AccountType } from '../../domain/enums/account-type.enum';
import { DuplicateAccountException } from '../../domain/exceptions/auth.exceptions';
import { PrismaService } from '../database/prisma.service';
import { PrismaAccountRepository } from './prisma-account.repository';

describe('PrismaAccountRepository', () => {
  function createP2002Error(target: string[]): Prisma.PrismaClientKnownRequestError {
    return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.19.3',
      meta: { target },
    });
  }

  const baseData = {
    name: 'Test',
    phone: '777123456',
    email: 'test@example.com',
    passwordHash: 'hash',
    accountType: AccountType.CUSTOMER,
  };

  it('maps P2002 on Phone to DuplicateAccountException("phone")', async () => {
    const prisma = {
      account: { create: jest.fn().mockRejectedValue(createP2002Error(['Phone'])) },
    } as unknown as PrismaService;

    const repo = new PrismaAccountRepository(prisma);
    await expect(repo.create(baseData)).rejects.toThrow(
      new DuplicateAccountException('phone'),
    );
  });

  it('maps P2002 on Email to DuplicateAccountException("email")', async () => {
    const prisma = {
      account: { create: jest.fn().mockRejectedValue(createP2002Error(['Email'])) },
    } as unknown as PrismaService;

    const repo = new PrismaAccountRepository(prisma);
    await expect(repo.create(baseData)).rejects.toThrow(
      new DuplicateAccountException('email'),
    );
  });

  it('rethrows unexpected errors', async () => {
    const prisma = {
      account: { create: jest.fn().mockRejectedValue(new Error('DB down')) },
    } as unknown as PrismaService;

    const repo = new PrismaAccountRepository(prisma);
    await expect(repo.create(baseData)).rejects.toThrow('DB down');
  });
});
