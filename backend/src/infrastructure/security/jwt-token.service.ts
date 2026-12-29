import { Inject, Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';
import {
  TokenPayload,
  TokenService,
} from '../../application/interfaces/token-service.interface';
import { AUTH_CONFIG, AuthConfig } from '../config/auth.config';

const JWT_ALGORITHM = 'HS256' as const;

@Injectable()
export class JwtTokenService implements TokenService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(AUTH_CONFIG) private readonly authConfig: AuthConfig,
  ) {}

  async signAccessToken(payload: TokenPayload): Promise<string> {
    return this.jwtService.signAsync(
      { sub: payload.sub, accountType: payload.accountType },
      {
        secret: this.authConfig.jwtAccessSecret,
        algorithm: JWT_ALGORITHM,
        issuer: this.authConfig.jwtIssuer,
        audience: this.authConfig.jwtAudience,
        expiresIn: this.authConfig.jwtAccessExpiresIn as JwtSignOptions['expiresIn'],
      },
    );
  }

  async verifyAccessToken(token: string): Promise<TokenPayload> {
    const decoded = await this.jwtService.verifyAsync<TokenPayload>(token, {
      secret: this.authConfig.jwtAccessSecret,
      algorithms: [JWT_ALGORITHM],
      issuer: this.authConfig.jwtIssuer,
      audience: this.authConfig.jwtAudience,
    });
    return {
      sub: decoded.sub,
      accountType: decoded.accountType,
    };
  }

  generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }

  hashRefreshToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  getRefreshTokenExpiresAt(from: Date = new Date()): Date {
    return new Date(from.getTime() + this.authConfig.jwtRefreshTtlMs);
  }
}
