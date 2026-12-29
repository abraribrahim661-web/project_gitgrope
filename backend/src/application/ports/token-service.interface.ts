import { AccountType } from '@domain/value-objects/account-type.enum';

/**
 * Claims embedded in an access token issued by the platform.
 * Supports role-based access control for all AccountType roles,
 * including ADMIN and DELIVERY_PERSON.
 */
export interface TokenPayload {
  sub: number;
  accountType: AccountType;
  phone: string;
  email: string | null;
}

/**
 * Framework-agnostic DI token for binding an ITokenService implementation
 * in the Infrastructure layer (e.g., JWT adapter).
 */
export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

/**
 * Application output port for issuing and verifying authentication tokens.
 * Strictly independent of JWT libraries, NestJS, Prisma, and HTTP.
 */
export interface ITokenService {
  generateAccessToken(payload: TokenPayload): Promise<string>;
  verifyAccessToken(token: string): Promise<TokenPayload>;
}
