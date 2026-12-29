export interface AuthConfig {
  jwtAccessSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresIn: string;
  jwtRefreshTtlMs: number;
  jwtIssuer: string;
  jwtAudience: string;
  refreshCookieName: string;
  cookieSecure: boolean;
}

const MIN_SECRET_LENGTH = 32;
const DURATION_PATTERN = /^(\d+)([smhd])$/;

const UNIT_TO_MS: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export const REFRESH_COOKIE_NAME = 'mersal_refresh_token';

export function parseDurationToMs(duration: string, varName: string): number {
  const match = DURATION_PATTERN.exec(duration);
  if (!match) {
    throw new Error(
      `Invalid duration format for ${varName}: "${duration}". Use values like 15m, 1h, or 7d.`,
    );
  }
  const amount = Number(match[1]);
  const unit = match[2];
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Invalid duration value for ${varName}: "${duration}".`);
  }
  return amount * UNIT_TO_MS[unit];
}

export function loadAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig {
  const jwtAccessSecret = env.JWT_ACCESS_SECRET?.trim();

  if (!jwtAccessSecret) {
    throw new Error(
      'Missing required environment variable: JWT_ACCESS_SECRET. ' +
        'Set it in backend/.env before starting the server.',
    );
  }

  if (jwtAccessSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_ACCESS_SECRET must be at least ${MIN_SECRET_LENGTH} characters long.`,
    );
  }

  const jwtAccessExpiresIn = env.JWT_ACCESS_EXPIRES_IN?.trim() || '15m';
  parseDurationToMs(jwtAccessExpiresIn, 'JWT_ACCESS_EXPIRES_IN');

  const jwtRefreshExpiresIn = env.JWT_REFRESH_EXPIRES_IN?.trim() || '7d';
  const jwtRefreshTtlMs = parseDurationToMs(jwtRefreshExpiresIn, 'JWT_REFRESH_EXPIRES_IN');

  const jwtIssuer = env.JWT_ISSUER?.trim() || 'mersal-api';
  const jwtAudience = env.JWT_AUDIENCE?.trim() || 'mersal-client';

  const cookieSecure =
    env.COOKIE_SECURE !== undefined
      ? env.COOKIE_SECURE.trim().toLowerCase() === 'true'
      : env.NODE_ENV === 'production';

  return {
    jwtAccessSecret,
    jwtAccessExpiresIn,
    jwtRefreshExpiresIn,
    jwtRefreshTtlMs,
    jwtIssuer,
    jwtAudience,
    refreshCookieName: REFRESH_COOKIE_NAME,
    cookieSecure,
  };
}

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');
