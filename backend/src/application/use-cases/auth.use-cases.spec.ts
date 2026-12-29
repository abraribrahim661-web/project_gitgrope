import { Account } from '../../domain/entities/account.entity';
import { RefreshToken } from '../../domain/entities/refresh-token.entity';
import { AccountType } from '../../domain/enums/account-type.enum';
import {
  AccountNotFoundException,
  DuplicateAccountException,
  InvalidCredentialsException,
  InvalidRefreshTokenException,
} from '../../domain/exceptions/auth.exceptions';
import {
  AccountRepository,
  CreateAccountData,
} from '../interfaces/account-repository.interface';
import { PasswordHasher } from '../interfaces/password-hasher.interface';
import {
  CreateRefreshTokenData,
  RefreshTokenRepository,
} from '../interfaces/refresh-token-repository.interface';
import { TokenPayload, TokenService } from '../interfaces/token-service.interface';
import { GetCurrentAccountUseCase } from './get-current-account.use-case';
import { LoginUseCase } from './login.use-case';
import { LogoutUseCase } from './logout.use-case';
import { RefreshSessionUseCase } from './refresh-session.use-case';
import { RegisterAccountUseCase } from './register-account.use-case';

class InMemoryAccountRepository implements AccountRepository {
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

class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  public tokens: RefreshToken[] = [];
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

class FakePasswordHasher implements PasswordHasher {
  public compareCalls = 0;

  async hash(plainPassword: string): Promise<string> {
    return `hashed:${plainPassword}`;
  }

  async compare(plainPassword: string, passwordHash: string): Promise<boolean> {
    this.compareCalls += 1;
    return passwordHash === `hashed:${plainPassword}`;
  }
}

class FakeTokenService implements TokenService {
  private counter = 0;

  async signAccessToken(payload: TokenPayload): Promise<string> {
    return `token:${payload.sub}:${payload.accountType}`;
  }

  async verifyAccessToken(token: string): Promise<TokenPayload> {
    const [, sub, accountType] = token.split(':');
    return { sub: Number(sub), accountType: accountType as AccountType };
  }

  generateRefreshToken(): string {
    this.counter += 1;
    return `raw-refresh-${this.counter}`;
  }

  hashRefreshToken(rawToken: string): string {
    return `sha256:${rawToken}`;
  }

  getRefreshTokenExpiresAt(from: Date = new Date()): Date {
    return new Date(from.getTime() + 7 * 86_400_000);
  }
}

describe('Identity Use Cases', () => {
  let accountRepository: InMemoryAccountRepository;
  let refreshTokenRepository: InMemoryRefreshTokenRepository;
  let passwordHasher: FakePasswordHasher;
  let tokenService: FakeTokenService;
  let registerUseCase: RegisterAccountUseCase;
  let loginUseCase: LoginUseCase;
  let refreshSessionUseCase: RefreshSessionUseCase;
  let logoutUseCase: LogoutUseCase;
  let getCurrentAccountUseCase: GetCurrentAccountUseCase;

  beforeEach(() => {
    accountRepository = new InMemoryAccountRepository();
    refreshTokenRepository = new InMemoryRefreshTokenRepository();
    passwordHasher = new FakePasswordHasher();
    tokenService = new FakeTokenService();
    registerUseCase = new RegisterAccountUseCase(
      accountRepository,
      passwordHasher,
      tokenService,
      refreshTokenRepository,
    );
    loginUseCase = new LoginUseCase(
      accountRepository,
      passwordHasher,
      tokenService,
      refreshTokenRepository,
    );
    refreshSessionUseCase = new RefreshSessionUseCase(
      accountRepository,
      refreshTokenRepository,
      tokenService,
    );
    logoutUseCase = new LogoutUseCase(refreshTokenRepository, tokenService);
    getCurrentAccountUseCase = new GetCurrentAccountUseCase(accountRepository);
  });

  describe('RegisterAccountUseCase', () => {
    it('registers a customer, normalizes phone, hashes password, and persists hashed refresh token', async () => {
      const result = await registerUseCase.execute({
        name: '  أحمد علي  ',
        phone: ' ٧٧٧-١٢٣-٤٥٦ ',
        password: 'StrongPassword123',
      });

      expect(result.account.name).toBe('أحمد علي');
      expect(result.account.phone).toBe('777123456');
      expect(result.account.email).toBeNull();
      expect(result.account.accountType).toBe(AccountType.CUSTOMER);
      expect('passwordHash' in result.account).toBe(false);
      expect(result.accessToken).toBe('token:1:CUSTOMER');
      expect(result.refreshToken).toBe('raw-refresh-1');

      const stored = await accountRepository.findById(1);
      expect(stored?.passwordHash).toBe('hashed:StrongPassword123');
      expect(refreshTokenRepository.tokens).toHaveLength(1);
      expect(refreshTokenRepository.tokens[0].tokenHash).toBe('sha256:raw-refresh-1');
    });

    it('registers a customer with normalized lowercase email', async () => {
      const result = await registerUseCase.execute({
        name: 'سارة محمد',
        phone: '777000111',
        email: '  Sara@Example.COM ',
        password: 'StrongPassword123',
      });

      expect(result.account.email).toBe('sara@example.com');
    });

    it('throws DuplicateAccountException for duplicate phone', async () => {
      await registerUseCase.execute({
        name: 'مستخدم 1',
        phone: '777123456',
        password: 'StrongPassword123',
      });

      await expect(
        registerUseCase.execute({
          name: 'مستخدم 2',
          phone: '777 123 456',
          password: 'OtherPassword123',
        }),
      ).rejects.toThrow(DuplicateAccountException);
    });

    it('throws DuplicateAccountException for duplicate email', async () => {
      await registerUseCase.execute({
        name: 'مستخدم 1',
        phone: '777123456',
        email: 'user@example.com',
        password: 'StrongPassword123',
      });

      await expect(
        registerUseCase.execute({
          name: 'مستخدم 2',
          phone: '777999888',
          email: 'USER@example.com',
          password: 'OtherPassword123',
        }),
      ).rejects.toThrow(DuplicateAccountException);
    });
  });

  describe('LoginUseCase', () => {
    beforeEach(async () => {
      await registerUseCase.execute({
        name: 'فاطمة حسن',
        phone: '771234567',
        email: 'fatima@example.com',
        password: 'MySecretPassword1',
      });
      passwordHasher.compareCalls = 0;
    });

    it('logs in using phone number and issues a refresh token', async () => {
      const result = await loginUseCase.execute({
        identifier: '771-234-567',
        password: 'MySecretPassword1',
      });

      expect(result.account.phone).toBe('771234567');
      expect(result.accessToken).toBe('token:1:CUSTOMER');
      expect(result.refreshToken).toBe('raw-refresh-2');
      expect('passwordHash' in result.account).toBe(false);
    });

    it('logs in using email case-insensitively', async () => {
      const result = await loginUseCase.execute({
        identifier: '  FATIMA@EXAMPLE.COM ',
        password: 'MySecretPassword1',
      });

      expect(result.account.email).toBe('fatima@example.com');
    });

    it('runs dummy password compare for unknown identifier to avoid timing leak', async () => {
      await expect(
        loginUseCase.execute({
          identifier: '700000000',
          password: 'MySecretPassword1',
        }),
      ).rejects.toThrow(InvalidCredentialsException);

      expect(passwordHasher.compareCalls).toBe(1);
    });

    it('throws InvalidCredentialsException for wrong password', async () => {
      await expect(
        loginUseCase.execute({
          identifier: '771234567',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(InvalidCredentialsException);
    });
  });

  describe('RefreshSessionUseCase', () => {
    it('rotates a valid refresh token and revokes the previous one', async () => {
      const initial = await registerUseCase.execute({
        name: 'علي أحمد',
        phone: '777888999',
        password: 'StrongPassword123',
      });

      const refreshed = await refreshSessionUseCase.execute(initial.refreshToken);

      expect(refreshed.accessToken).toBe('token:1:CUSTOMER');
      expect(refreshed.refreshToken).not.toBe(initial.refreshToken);
      expect(refreshTokenRepository.tokens[0].isRevoked()).toBe(true);
      expect(refreshTokenRepository.tokens[1].isRevoked()).toBe(false);
    });

    it('revokes all account tokens when a revoked refresh token is reused', async () => {
      const initial = await registerUseCase.execute({
        name: 'علي أحمد',
        phone: '777888999',
        password: 'StrongPassword123',
      });
      const rotated = await refreshSessionUseCase.execute(initial.refreshToken);

      // Replaying the old revoked token triggers reuse detection.
      await expect(refreshSessionUseCase.execute(initial.refreshToken)).rejects.toThrow(
        InvalidRefreshTokenException,
      );

      // Even the newly rotated token is now revoked.
      expect(refreshTokenRepository.tokens.every((t) => t.isRevoked())).toBe(true);
      await expect(refreshSessionUseCase.execute(rotated.refreshToken)).rejects.toThrow(
        InvalidRefreshTokenException,
      );
    });

    it('rejects expired and missing refresh tokens', async () => {
      await refreshTokenRepository.create({
        accountId: 1,
        tokenHash: tokenService.hashRefreshToken('expired-raw'),
        expiresAt: new Date(Date.now() - 10_000),
      });

      await expect(refreshSessionUseCase.execute(undefined)).rejects.toThrow(
        InvalidRefreshTokenException,
      );
      await expect(refreshSessionUseCase.execute('unknown')).rejects.toThrow(
        InvalidRefreshTokenException,
      );
      await expect(refreshSessionUseCase.execute('expired-raw')).rejects.toThrow(
        InvalidRefreshTokenException,
      );
    });
  });

  describe('LogoutUseCase', () => {
    it('revokes an active refresh token and is idempotent', async () => {
      const initial = await registerUseCase.execute({
        name: 'منى سالم',
        phone: '771112223',
        password: 'StrongPassword123',
      });

      await logoutUseCase.execute(initial.refreshToken);
      expect(refreshTokenRepository.tokens[0].isRevoked()).toBe(true);

      // Calling logout again or with no cookie does not throw.
      await expect(logoutUseCase.execute(initial.refreshToken)).resolves.toBeUndefined();
      await expect(logoutUseCase.execute(undefined)).resolves.toBeUndefined();
    });
  });

  describe('GetCurrentAccountUseCase', () => {
    it('returns public account without passwordHash', async () => {
      await registerUseCase.execute({
        name: 'خالد عمر',
        phone: '775555555',
        password: 'MySecretPassword1',
      });

      const account = await getCurrentAccountUseCase.execute(1);
      expect(account.id).toBe(1);
      expect(account.name).toBe('خالد عمر');
      expect('passwordHash' in account).toBe(false);
    });

    it('throws AccountNotFoundException for missing account', async () => {
      await expect(getCurrentAccountUseCase.execute(999)).rejects.toThrow(
        AccountNotFoundException,
      );
    });
  });
});
