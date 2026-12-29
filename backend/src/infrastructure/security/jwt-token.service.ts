import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import {
  ITokenService,
  TokenPayload,
} from '@application/ports/token-service.interface';
import { isAccountType } from '@domain/value-objects/account-type.enum';

/**
 * JWT implementation of the ITokenService application port.
 * Reads JWT_SECRET and JWT_EXPIRES_IN strictly from environment variables.
 */
@Injectable()
export class JwtTokenService implements ITokenService {
  private readonly secret: string;
  private readonly expiresIn: string;

  constructor(private readonly configService: ConfigService) {
    const secret = this.configService.get<string>('JWT_SECRET');
    if (!secret || secret.trim().length < 16) {
      throw new Error(
        'JWT_SECRET environment variable must be set (minimum 16 characters).',
      );
    }
    this.secret = secret;
    this.expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '1d');
  }

  async generateAccessToken(payload: TokenPayload): Promise<string> {
    return jwt.sign(payload, this.secret, {
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  async verifyAccessToken(token: string): Promise<TokenPayload> {
    const decoded = jwt.verify(token, this.secret);
    if (typeof decoded !== 'object' || decoded === null) {
      throw new Error('Invalid token payload.');
    }

    const record = decoded as Record<string, unknown>;
    const sub = Number(record.sub);
    const accountType = String(record.accountType ?? '');
    const phone = String(record.phone ?? '');
    const email =
      record.email === null || record.email === undefined
        ? null
        : String(record.email);

    if (!Number.isInteger(sub) || !isAccountType(accountType) || !phone) {
      throw new Error('Malformed token payload.');
    }

    return {
      sub,
      accountType,
      phone,
      email,
    };
  }
}
