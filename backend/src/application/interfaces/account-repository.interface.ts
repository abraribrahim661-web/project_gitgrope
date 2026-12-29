import { Account } from '../../domain/entities/account.entity';
import { AccountType } from '../../domain/enums/account-type.enum';

export const ACCOUNT_REPOSITORY = Symbol('ACCOUNT_REPOSITORY');

export interface CreateAccountData {
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: AccountType;
}

export interface AccountRepository {
  findById(id: number): Promise<Account | null>;
  findByPhoneOrEmail(identifier: string): Promise<Account | null>;
  existsByPhone(phone: string): Promise<boolean>;
  existsByEmail(email: string): Promise<boolean>;
  create(data: CreateAccountData): Promise<Account>;
}
