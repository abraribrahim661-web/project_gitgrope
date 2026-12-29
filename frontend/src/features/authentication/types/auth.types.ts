export type AccountType = 'CUSTOMER' | 'MERCHANT' | 'DELIVERY_PERSON' | 'ADMIN';

export interface PublicAccount {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountType;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  account: PublicAccount;
}

export interface RegisterPayload {
  name: string;
  phone: string;
  email?: string;
  password: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CUSTOMER: 'عميل',
  MERCHANT: 'تاجر',
  DELIVERY_PERSON: 'مسؤول توصيل',
  ADMIN: 'مدير المنصة',
};
