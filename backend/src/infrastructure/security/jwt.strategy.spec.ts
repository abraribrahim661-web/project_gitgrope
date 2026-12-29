import { UnauthorizedException } from '@nestjs/common';
import { AccountType } from '../../domain/enums/account-type.enum';
import { loadAuthConfig } from '../config/auth.config';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const strategy = new JwtStrategy(
    loadAuthConfig({ JWT_ACCESS_SECRET: 'k'.repeat(40) }),
  );

  it('returns AuthenticatedUser for valid claims', () => {
    expect(
      strategy.validate({ sub: 7, accountType: AccountType.MERCHANT }),
    ).toEqual({
      id: 7,
      accountType: AccountType.MERCHANT,
    });
  });

  it('rejects malformed sub or unknown accountType', () => {
    expect(() =>
      strategy.validate({ sub: 0, accountType: AccountType.CUSTOMER }),
    ).toThrow(UnauthorizedException);
    expect(() =>
      strategy.validate({ sub: 1.5, accountType: AccountType.CUSTOMER }),
    ).toThrow(UnauthorizedException);
    expect(() =>
      strategy.validate({
        sub: 1,
        accountType: 'SUPERUSER' as AccountType,
      }),
    ).toThrow(UnauthorizedException);
  });
});
