import { Injectable } from '@nestjs/common';
import { AccountType as PrismaAccountType } from '@prisma/client';
import type {
  AccountRepository,
  CreateAccountInput,
  UpdateAccountProfileInput,
} from '../../application/interfaces/account.repository.interface.js';
import { Account } from '../../domain/entities/account.entity.js';
import type { AccountType } from '../../domain/enums/account-type.enum.js';
import { PrismaService } from '../database/prisma.service.js';

function mapAccount(row: {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: PrismaAccountType;
  isActive: boolean;
}): Account {
  return new Account({
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    passwordHash: row.passwordHash,
    accountType: row.accountType as unknown as AccountType,
    isActive: row.isActive,
  });
}

@Injectable()
export class PrismaAccountRepository implements AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({ where: { id } });
    return row ? mapAccount(row) : null;
  }

  async findByPhone(phone: string): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({ where: { phone } });
    return row ? mapAccount(row) : null;
  }

  async findByEmail(email: string): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({ where: { email } });
    return row ? mapAccount(row) : null;
  }

  async findByPhoneOrEmail(identifier: string): Promise<Account | null> {
    const row = await this.prisma.account.findFirst({
      where: {
        OR: [{ phone: identifier }, { email: identifier }],
      },
    });
    return row ? mapAccount(row) : null;
  }

  async create(input: CreateAccountInput): Promise<Account> {
    const row = await this.prisma.account.create({
      data: {
        name: input.name,
        phone: input.phone,
        email: input.email,
        passwordHash: input.passwordHash,
        accountType: input.accountType as unknown as PrismaAccountType,
      },
    });
    return mapAccount(row);
  }

  async updateProfile(
    id: number,
    input: UpdateAccountProfileInput,
  ): Promise<Account> {
    const row = await this.prisma.account.update({
      where: { id },
      data: {
        name: input.name,
        email: input.email,
      },
    });
    return mapAccount(row);
  }

  async updatePasswordHash(id: number, passwordHash: string): Promise<void> {
    await this.prisma.account.update({
      where: { id },
      data: { passwordHash },
    });
  }
}
