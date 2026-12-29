import type { AccountType } from '@/types/common';

export interface AuthAccount {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountType;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  account: AuthAccount;
}

export const ROLE_LABELS_AR: Record<AccountType, string> = {
  CUSTOMER: 'عميل',
  MERCHANT: 'تاجر',
  DELIVERY_PERSON: 'مسؤول توصيل',
  ADMIN: 'مدير المنصة',
};

export function getHomePathForRole(accountType: AccountType): string {
  switch (accountType) {
    case 'ADMIN':
      return '/admin';
    case 'DELIVERY_PERSON':
      return '/delivery';
    case 'CUSTOMER':
      return '/addresses';
    default:
      return '/';
  }
}
