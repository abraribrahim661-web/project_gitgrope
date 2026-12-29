import type { Account } from '../../domain/entities/account.entity.js';
import type { AccountType } from '../../domain/enums/account-type.enum.js';

export const ACCOUNT_REPOSITORY = Symbol('ACCOUNT_REPOSITORY');

export interface CreateAccountInput {
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: AccountType;
}

export interface UpdateAccountProfileInput {
  name: string;
  email: string | null;
}

export interface AccountRepository {
  findById(id: number): Promise<Account | null>;
  findByPhone(phone: string): Promise<Account | null>;
  findByEmail(email: string): Promise<Account | null>;
  findByPhoneOrEmail(identifier: string): Promise<Account | null>;
  create(input: CreateAccountInput): Promise<Account>;
  updateProfile(id: number, input: UpdateAccountProfileInput): Promise<Account>;
  updatePasswordHash(id: number, passwordHash: string): Promise<void>;
}
