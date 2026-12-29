import { Controller, Get, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import {
  ACCOUNT_REPOSITORY,
  AccountRepository,
  CreateAccountData,
} from '../src/application/interfaces/account-repository.interface';
import {
  CreateRefreshTokenData,
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
} from '../src/application/interfaces/refresh-token-repository.interface';
import { Account } from '../src/domain/entities/account.entity';
import { RefreshToken } from '../src/domain/entities/refresh-token.entity';
import { AccountType } from '../src/domain/enums/account-type.enum';
import { DuplicateAccountException } from '../src/domain/exceptions/auth.exceptions';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { Roles } from '../src/presentation/decorators/roles.decorator';

@Controller('test-rbac')
class TestRbacController {
  @Roles(AccountType.MERCHANT, AccountType.ADMIN)
  @Get('merchant')
  merchantOnly() {
    return { allowed: true };
  }
}

class InMemoryAccountRepo implements AccountRepository {
  private accounts: Account[] = [];
  private nextId = 1;

  async findById(id: number): Promise<Account | null> {
    return this.accounts.find((a) => a.id === id) ?? null;
  }

  async findByPhoneOrEmail(identifier: string): Promise<Account | null> {
    return (
      this.accounts.find((a) => a.phone === identifier || a.email === identifier) ?? null
    );
  }

  async existsByPhone(phone: string): Promise<boolean> {
    return this.accounts.some((a) => a.phone === phone);
  }

  async existsByEmail(email: string): Promise<boolean> {
    return this.accounts.some((a) => a.email === email);
  }

  async create(data: CreateAccountData): Promise<Account> {
    if (this.accounts.some((a) => a.phone === data.phone)) {
      throw new DuplicateAccountException('phone');
    }
    if (data.email && this.accounts.some((a) => a.email === data.email)) {
      throw new DuplicateAccountException('email');
    }
    const account = new Account({
      id: this.nextId++,
      name: data.name,
      phone: data.phone,
      email: data.email,
      passwordHash: data.passwordHash,
      accountType: data.accountType,
      createdAt: new Date(),
    });
    this.accounts.push(account);
    return account;
  }
}

class InMemoryRefreshRepo implements RefreshTokenRepository {
  private tokens: RefreshToken[] = [];
  private nextId = 1;

  async create(data: CreateRefreshTokenData): Promise<RefreshToken> {
    const token = new RefreshToken({
      id: this.nextId++,
      accountId: data.accountId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      revokedAt: null,
      createdAt: new Date(),
    });
    this.tokens.push(token);
    return token;
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.tokens.find((t) => t.tokenHash === tokenHash) ?? null;
  }

  async revokeById(id: number, revokedAt: Date): Promise<void> {
    this.tokens = this.tokens.map((t) =>
      t.id === id && !t.revokedAt ? new RefreshToken({ ...t, revokedAt }) : t,
    );
  }

  async revokeAllForAccount(accountId: number, revokedAt: Date): Promise<void> {
    this.tokens = this.tokens.map((t) =>
      t.accountId === accountId && !t.revokedAt
        ? new RefreshToken({ ...t, revokedAt })
        : t,
    );
  }

  async rotate(
    oldTokenId: number,
    revokedAt: Date,
    nextToken: CreateRefreshTokenData,
  ): Promise<RefreshToken> {
    await this.revokeById(oldTokenId, revokedAt);
    return this.create(nextToken);
  }
}

function getSetCookie(headers: Record<string, unknown>, name: string): string {
  const rawCookies = headers['set-cookie'];
  const list = Array.isArray(rawCookies)
    ? rawCookies
    : typeof rawCookies === 'string'
      ? [rawCookies]
      : [];
  const found = list.find((c) => String(c).startsWith(`${name}=`));
  if (!found) {
    throw new Error(`Expected Set-Cookie header for ${name}`);
  }
  return String(found);
}

describe('Identity & JWT (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.JWT_ACCESS_SECRET = 'e'.repeat(48);
    process.env.JWT_ACCESS_EXPIRES_IN = '15m';
    process.env.JWT_REFRESH_EXPIRES_IN = '7d';
    process.env.COOKIE_SECURE = 'false';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestRbacController],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleInit: jest.fn(), onModuleDestroy: jest.fn() })
      .overrideProvider(ACCOUNT_REPOSITORY)
      .useValue(new InMemoryAccountRepo())
      .overrideProvider(REFRESH_TOKEN_REPOSITORY)
      .useValue(new InMemoryRefreshRepo())
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects registration containing accountType or invalid phone', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'أحمد',
        phone: '777123456',
        password: 'StrongPassword123',
        accountType: 'ADMIN',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'أحمد',
        phone: 'abc-123',
        password: 'StrongPassword123',
      })
      .expect(400);
  });

  it('executes full register -> me -> rbac -> refresh -> reuse detection -> login -> logout flow', async () => {
    // 1. Register customer
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'أحمد علي',
        phone: '777 123 456',
        email: 'Ahmed@Example.com',
        password: 'StrongPassword123',
      })
      .expect(201);

    expect(registerRes.body.account).toMatchObject({
      name: 'أحمد علي',
      phone: '777123456',
      email: 'ahmed@example.com',
      accountType: 'CUSTOMER',
    });
    expect(registerRes.body.account.passwordHash).toBeUndefined();
    expect(registerRes.body.refreshToken).toBeUndefined();

    const firstCookie = getSetCookie(registerRes.headers, 'mersal_refresh_token');
    expect(firstCookie).toContain('HttpOnly');
    const firstToken = registerRes.body.accessToken as string;

    // 2. Duplicate registration returns 409
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'مكرر',
        phone: '777123456',
        password: 'StrongPassword123',
      })
      .expect(409);

    // 3. /me works with valid token and rejects missing/tampered token
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    const meRes = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${firstToken}`)
      .expect(200);
    expect(meRes.body.phone).toBe('777123456');
    expect(meRes.body.passwordHash).toBeUndefined();

    // 4. RBAC denies CUSTOMER on MERCHANT/ADMIN endpoint
    await request(app.getHttpServer())
      .get('/api/test-rbac/merchant')
      .set('Authorization', `Bearer ${firstToken}`)
      .expect(403);

    // 5. Refresh rotates token
    const refreshRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', firstCookie.split(';')[0])
      .expect(200);
    const secondCookie = getSetCookie(refreshRes.headers, 'mersal_refresh_token');
    expect(secondCookie.split(';')[0]).not.toBe(firstCookie.split(';')[0]);

    // 6. Reusing the old revoked token returns 401 and revokes the rotated token too
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', firstCookie.split(';')[0])
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', secondCookie.split(';')[0])
      .expect(401);

    // 7. Login rejects wrong password & unknown user with identical generic message
    const wrongPassRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ identifier: '777123456', password: 'WrongPassword' })
      .expect(401);
    const unknownRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ identifier: '700000000', password: 'WrongPassword' })
      .expect(401);
    expect(wrongPassRes.body.message).toBe(unknownRes.body.message);

    // 8. Login succeeds with case-insensitive email, then logout revokes cookie
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ identifier: 'AHMED@EXAMPLE.COM', password: 'StrongPassword123' })
      .expect(200);
    const thirdCookie = getSetCookie(loginRes.headers, 'mersal_refresh_token');

    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', thirdCookie.split(';')[0])
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', thirdCookie.split(';')[0])
      .expect(401);
  });
});
