import { PublicAccount } from '../../domain/entities/account.entity';

export interface RegisterAccountInput {
  name: string;
  phone: string;
  email?: string | null;
  password: string;
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface AuthResultDto {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  account: PublicAccount;
}
