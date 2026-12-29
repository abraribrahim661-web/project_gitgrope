import { loadAuthConfig, parseDurationToMs } from './auth.config';

const STRONG_SECRET = 'a'.repeat(40);

describe('loadAuthConfig', () => {
  it('throws when JWT_ACCESS_SECRET is missing', () => {
    expect(() => loadAuthConfig({})).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('throws when JWT_ACCESS_SECRET is shorter than 32 characters', () => {
    expect(() => loadAuthConfig({ JWT_ACCESS_SECRET: 'too-short' })).toThrow(
      /at least 32 characters/,
    );
  });

  it('loads secret and secure defaults', () => {
    const config = loadAuthConfig({ JWT_ACCESS_SECRET: STRONG_SECRET });
    expect(config.jwtAccessSecret).toBe(STRONG_SECRET);
    expect(config.jwtAccessExpiresIn).toBe('15m');
    expect(config.jwtRefreshExpiresIn).toBe('7d');
    expect(config.jwtRefreshTtlMs).toBe(7 * 86_400_000);
    expect(config.jwtIssuer).toBe('mersal-api');
    expect(config.jwtAudience).toBe('mersal-client');
    expect(config.cookieSecure).toBe(false);
  });

  it('respects custom expiration, issuer, audience, and production cookie flag', () => {
    const config = loadAuthConfig({
      NODE_ENV: 'production',
      JWT_ACCESS_SECRET: STRONG_SECRET,
      JWT_ACCESS_EXPIRES_IN: '30m',
      JWT_REFRESH_EXPIRES_IN: '14d',
      JWT_ISSUER: 'custom-iss',
      JWT_AUDIENCE: 'custom-aud',
    });
    expect(config.jwtAccessExpiresIn).toBe('30m');
    expect(config.jwtRefreshExpiresIn).toBe('14d');
    expect(config.jwtRefreshTtlMs).toBe(14 * 86_400_000);
    expect(config.jwtIssuer).toBe('custom-iss');
    expect(config.jwtAudience).toBe('custom-aud');
    expect(config.cookieSecure).toBe(true);
  });

  it('throws on invalid duration format', () => {
    expect(() => parseDurationToMs('15x', 'JWT_ACCESS_EXPIRES_IN')).toThrow(
      /Invalid duration format/,
    );
    expect(() => parseDurationToMs('0m', 'JWT_ACCESS_EXPIRES_IN')).toThrow(
      /Invalid duration value/,
    );
  });
});
