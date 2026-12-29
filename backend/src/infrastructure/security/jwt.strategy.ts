import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { TokenPayload } from '../../application/interfaces/token-service.interface';
import { AccountType } from '../../domain/enums/account-type.enum';
import { AUTH_CONFIG, AuthConfig } from '../config/auth.config';

export interface AuthenticatedUser {
  id: number;
  accountType: AccountType;
}

const VALID_ACCOUNT_TYPES = new Set<string>(Object.values(AccountType));

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(@Inject(AUTH_CONFIG) authConfig: AuthConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: authConfig.jwtAccessSecret,
      algorithms: ['HS256'],
      issuer: authConfig.jwtIssuer,
      audience: authConfig.jwtAudience,
    });
  }

  validate(payload: Partial<TokenPayload>): AuthenticatedUser {
    if (
      typeof payload?.sub !== 'number' ||
      !Number.isInteger(payload.sub) ||
      payload.sub <= 0 ||
      typeof payload.accountType !== 'string' ||
      !VALID_ACCOUNT_TYPES.has(payload.accountType)
    ) {
      throw new UnauthorizedException('Invalid access token payload');
    }

    return {
      id: payload.sub,
      accountType: payload.accountType as AccountType,
    };
  }
}
