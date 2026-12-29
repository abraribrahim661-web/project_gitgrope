import { AccountType } from '@prisma/client';

export interface AuthUser {
  id: number;
  role: AccountType;
}

export interface AuthTokenPayload extends AuthUser {
  iat: number;
  exp: number;
}
