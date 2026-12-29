import { JwtService } from '@nestjs/jwt';
import { AccountType } from '../../domain/enums/account-type.enum';
import { loadAuthConfig } from '../config/auth.config';
import { JwtTokenService } from './jwt-token.service';

describe('JwtTokenService', () => {
  const config = loadAuthConfig({
    JWT_ACCESS_SECRET: 's'.repeat(48),
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    JWT_ISSUER: 'mersal-api',
    JWT_AUDIENCE: 'mersal-client',
  });

  const jwtService = new JwtService({});
  const tokenService = new JwtTokenService(jwtService, config);

  it('signs and verifies a minimal HS256 access token', async () => {
    const token = await tokenService.signAccessToken({
      sub: 42,
      accountType: AccountType.CUSTOMER,
    });

    const verified = await tokenService.verifyAccessToken(token);
    expect(verified).toEqual({
      sub: 42,
      accountType: AccountType.CUSTOMER,
    });
  });

  it('rejects tokens signed with a different issuer or audience', async () => {
    const otherConfig = loadAuthConfig({
      JWT_ACCESS_SECRET: 's'.repeat(48),
      JWT_ISSUER: 'wrong-issuer',
      JWT_AUDIENCE: 'wrong-audience',
    });
    const otherService = new JwtTokenService(jwtService, otherConfig);
    const badToken = await otherService.signAccessToken({
      sub: 42,
      accountType: AccountType.CUSTOMER,
    });

    await expect(tokenService.verifyAccessToken(badToken)).rejects.toThrow();
  });

  it('generates opaque refresh tokens and hashes deterministically with SHA-256', () => {
    const rawA = tokenService.generateRefreshToken();
    const rawB = tokenService.generateRefreshToken();
    expect(rawA).not.toBe(rawB);
    expect(rawA.length).toBeGreaterThanOrEqual(48);

    const hash1 = tokenService.hashRefreshToken(rawA);
    const hash2 = tokenService.hashRefreshToken(rawA);
    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
  });
});
