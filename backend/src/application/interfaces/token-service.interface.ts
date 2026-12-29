import { AccountType } from '../../domain/enums/account-type.enum';

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface TokenPayload {
  sub: number;
  accountType: AccountType;
}

export interface TokenService {
  signAccessToken(payload: TokenPayload): Promise<string>;
  verifyAccessToken(token: string): Promise<TokenPayload>;
  generateRefreshToken(): string;
  hashRefreshToken(rawToken: string): string;
  getRefreshTokenExpiresAt(from?: Date): Date;
}
