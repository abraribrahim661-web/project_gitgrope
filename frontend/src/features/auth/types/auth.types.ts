import type { AccountRole } from '../../../services/api/http-client';

export interface AccountDto {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountRole;
  accountTypeLabel: string;
}

export interface AuthResponseDto {
  accessToken: string;
  user: AccountDto;
}

export interface RegisterPayload {
  name: string;
  phone: string;
  email?: string;
  password: string;
  accountType: 'CUSTOMER' | 'MERCHANT';
}

export interface LoginPayload {
  identifier: string;
  password: string;
}
