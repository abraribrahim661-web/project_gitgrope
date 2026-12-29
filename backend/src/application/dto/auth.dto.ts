import type { Account } from '../../domain/entities/account.entity.js';
import type { AccountType } from '../../domain/enums/account-type.enum.js';

export interface AccountResponseDto {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountType;
  accountTypeLabel: string;
}

export interface AuthResponseDto {
  accessToken: string;
  user: AccountResponseDto;
}

export function toAccountResponseDto(account: Account): AccountResponseDto {
  return {
    id: account.id,
    name: account.name,
    phone: account.phone,
    email: account.email,
    accountType: account.accountType,
    accountTypeLabel: account.accountTypeLabel,
  };
}
