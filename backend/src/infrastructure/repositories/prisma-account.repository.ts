import { Injectable } from '@nestjs/common';
import { Account } from '@domain/entities/account.entity';
import {
  CreateAccountData,
  IAccountRepository,
} from '@domain/repositories/account.repository.interface';
import {
  AccountType,
  isAccountType,
} from '@domain/value-objects/account-type.enum';
import { PrismaService } from '../database/prisma.service';

type PrismaAccountRow = {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: string;
};

/**
 * Prisma implementation of the IAccountRepository domain port.
 * Maps PostgreSQL `ACCOUNT` rows into pure `Account` domain entities.
 */
@Injectable()
export class PrismaAccountRepository implements IAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toDomain(row: PrismaAccountRow): Account {
    if (!isAccountType(row.accountType)) {
      throw new Error(`Unsupported Account_Type value: ${row.accountType}`);
    }

    return Account.create({
      accountId: row.accountId,
      name: row.name,
      phone: row.phone,
      email: row.email,
      passwordHash: row.passwordHash,
      accountType: row.accountType as AccountType,
    });
  }

  async findById(accountId: number): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({
      where: { accountId },
    });
    return row ? this.toDomain(row) : null;
  }

  async findByPhone(phone: string): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({
      where: { phone },
    });
    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return row ? this.toDomain(row) : null;
  }

  async findByIdentifier(identifier: string): Promise<Account | null> {
    const trimmed = identifier.trim();
    if (trimmed.includes('@')) {
      return this.findByEmail(trimmed);
    }
    return this.findByPhone(trimmed);
  }

  async existsByPhone(phone: string): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: { phone: phone.trim() },
    });
    return count > 0;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: { email: email.trim().toLowerCase() },
    });
    return count > 0;
  }

  async create(data: CreateAccountData): Promise<Account> {
    const row = await this.prisma.account.create({
      data: {
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email ? data.email.trim().toLowerCase() : null,
        passwordHash: data.passwordHash,
        accountType: data.accountType,
      },
    });
    return this.toDomain(row);
  }
}
