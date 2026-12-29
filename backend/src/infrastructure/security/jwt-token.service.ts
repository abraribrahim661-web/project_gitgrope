import { Injectable } from '@nestjs/common';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type {
  TokenPayload,
  TokenService,
} from '../../application/interfaces/token-service.interface.js';
import { AccountType } from '../../domain/enums/account-type.enum.js';
import { UnauthorizedDomainException } from '../../domain/exceptions/domain.exception.js';
import { loadAppConfig } from '../config/app.config.js';

@Injectable()
export class JwtTokenService implements TokenService {
  private readonly secret: string;
  private readonly expiresIn: SignOptions['expiresIn'];

  constructor() {
    const config = loadAppConfig();
    this.secret = config.jwtSecret;
    this.expiresIn = config.jwtExpiresIn as SignOptions['expiresIn'];
  }

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, {
      expiresIn: this.expiresIn,
    });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (typeof decoded !== 'object' || decoded === null) {
        throw new UnauthorizedDomainException('رمز المصادقة غير صالح.');
      }

      const sub = Number(decoded.sub);
      const role = String(decoded.role ?? '').toUpperCase();
      if (!Number.isInteger(sub) || sub <= 0 || !Object.values(AccountType).includes(role as AccountType)) {
        throw new UnauthorizedDomainException('بيانات رمز المصادقة غير صالحة.');
      }

      return {
        sub,
        role: role as AccountType,
        phone: String(decoded.phone ?? ''),
        name: String(decoded.name ?? ''),
      };
    } catch (error) {
      if (error instanceof UnauthorizedDomainException) {
        throw error;
      }
      throw new UnauthorizedDomainException('انتهت صلاحية الجلسة أو رمز المصادقة غير صالح. يرجى تسجيل الدخول مجدداً.');
    }
  }
}
