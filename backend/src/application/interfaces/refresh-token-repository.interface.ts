import { RefreshToken } from '../../domain/entities/refresh-token.entity';

export const REFRESH_TOKEN_REPOSITORY = Symbol('REFRESH_TOKEN_REPOSITORY');

export interface CreateRefreshTokenData {
  accountId: number;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshTokenRepository {
  create(data: CreateRefreshTokenData): Promise<RefreshToken>;
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  revokeById(id: number, revokedAt: Date): Promise<void>;
  revokeAllForAccount(accountId: number, revokedAt: Date): Promise<void>;
  rotate(
    oldTokenId: number,
    revokedAt: Date,
    nextToken: CreateRefreshTokenData,
  ): Promise<RefreshToken>;
}
