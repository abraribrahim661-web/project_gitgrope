import { Injectable } from '@nestjs/common';
import { RefreshToken as PrismaRefreshToken } from '@prisma/client';
import {
  CreateRefreshTokenData,
  RefreshTokenRepository,
} from '../../application/interfaces/refresh-token-repository.interface';
import { RefreshToken } from '../../domain/entities/refresh-token.entity';
import { InvalidRefreshTokenException } from '../../domain/exceptions/auth.exceptions';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateRefreshTokenData): Promise<RefreshToken> {
    const record = await this.prisma.refreshToken.create({
      data: {
        accountId: data.accountId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
      },
    });
    return this.toDomain(record);
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    return record ? this.toDomain(record) : null;
  }

  async revokeById(id: number, revokedAt: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt },
    });
  }

  async revokeAllForAccount(accountId: number, revokedAt: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { accountId, revokedAt: null },
      data: { revokedAt },
    });
  }

  async rotate(
    oldTokenId: number,
    revokedAt: Date,
    nextToken: CreateRefreshTokenData,
  ): Promise<RefreshToken> {
    const created = await this.prisma.$transaction(async (tx) => {
      const oldToken = await tx.refreshToken.findUnique({
        where: { id: oldTokenId },
      });

      if (!oldToken || oldToken.revokedAt !== null) {
        throw new InvalidRefreshTokenException();
      }

      const revoked = await tx.refreshToken.updateMany({
        where: { id: oldTokenId, revokedAt: null },
        data: { revokedAt },
      });

      if (revoked.count !== 1) {
        throw new InvalidRefreshTokenException();
      }

      return tx.refreshToken.create({
        data: {
          accountId: nextToken.accountId,
          tokenHash: nextToken.tokenHash,
          expiresAt: nextToken.expiresAt,
        },
      });
    });

    return this.toDomain(created);
  }

  private toDomain(record: PrismaRefreshToken): RefreshToken {
    return new RefreshToken({
      id: record.id,
      accountId: record.accountId,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
      revokedAt: record.revokedAt,
      createdAt: record.createdAt,
    });
  }
}
