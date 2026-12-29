import { Injectable } from '@nestjs/common';
import {
  Account as PrismaAccount,
  AccountType as PrismaAccountType,
  Prisma,
} from '@prisma/client';
import {
  AccountRepository,
  CreateAccountData,
} from '../../application/interfaces/account-repository.interface';
import { Account } from '../../domain/entities/account.entity';
import { AccountType } from '../../domain/enums/account-type.enum';
import { DuplicateAccountException } from '../../domain/exceptions/auth.exceptions';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaAccountRepository implements AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Account | null> {
    const record = await this.prisma.account.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByPhoneOrEmail(identifier: string): Promise<Account | null> {
    const record = await this.prisma.account.findFirst({
      where: {
        OR: [{ phone: identifier }, { email: identifier }],
      },
    });
    return record ? this.toDomain(record) : null;
  }

  async existsByPhone(phone: string): Promise<boolean> {
    const count = await this.prisma.account.count({ where: { phone } });
    return count > 0;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.prisma.account.count({ where: { email } });
    return count > 0;
  }

  async create(data: CreateAccountData): Promise<Account> {
    try {
      const record = await this.prisma.account.create({
        data: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          passwordHash: data.passwordHash,
          accountType: data.accountType as PrismaAccountType,
        },
      });
      return this.toDomain(record);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(',').toLowerCase()
          : String(error.meta?.target ?? '').toLowerCase();
        if (target.includes('email')) {
          throw new DuplicateAccountException('email');
        }
        throw new DuplicateAccountException('phone');
      }
      throw error;
    }
  }

  private toDomain(record: PrismaAccount): Account {
    return new Account({
      id: record.id,
      name: record.name,
      phone: record.phone,
      email: record.email,
      passwordHash: record.passwordHash,
      accountType: record.accountType as AccountType,
      createdAt: record.createdAt,
    });
  }
}
