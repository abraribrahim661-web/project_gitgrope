import { describe, expect, it, vi } from 'vitest';
import type { AccountRepository } from '../src/application/interfaces/account.repository.interface.js';
import type { PasswordHasher } from '../src/application/interfaces/password-hasher.interface.js';
import type { TokenService } from '../src/application/interfaces/token-service.interface.js';
import { GetCurrentUserUseCase } from '../src/application/use-cases/auth/get-current-user.use-case.js';
import { LoginUseCase } from '../src/application/use-cases/auth/login.use-case.js';
import { RegisterUseCase } from '../src/application/use-cases/auth/register.use-case.js';
import { Account } from '../src/domain/entities/account.entity.js';
import { AccountType } from '../src/domain/enums/account-type.enum.js';
import {
  ConflictDomainException,
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../src/domain/exceptions/domain.exception.js';

describe('Application Layer — Identity (Auth) Use Cases', () => {
  const existingCustomer = new Account({
    id: 1,
    name: 'أبرار السلمي',
    phone: '777100001',
    email: 'abrar@mersal.local',
    passwordHash: 'hashed_secret',
    accountType: AccountType.CUSTOMER,
  });

  function createMocks() {
    const accountRepo: AccountRepository = {
      findById: vi.fn(),
      findByPhone: vi.fn().mockResolvedValue(null),
      findByEmail: vi.fn().mockResolvedValue(null),
      findByPhoneOrEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      updateProfile: vi.fn(),
      updatePasswordHash: vi.fn(),
    };
    const passwordHasher: PasswordHasher = {
      hash: vi.fn().mockResolvedValue('bcrypt_hash_value'),
      compare: vi.fn().mockResolvedValue(true),
    };
    const tokenService: TokenService = {
      sign: vi.fn().mockReturnValue('signed.jwt.token'),
      verify: vi.fn(),
    };
    return { accountRepo, passwordHasher, tokenService };
  }

  it('registers a Customer with hashed password and returns JWT without exposing passwordHash', async () => {
    const { accountRepo, passwordHasher, tokenService } = createMocks();
    vi.mocked(accountRepo.create).mockResolvedValue(existingCustomer);

    const useCase = new RegisterUseCase(accountRepo, passwordHasher, tokenService);
    const result = await useCase.execute({
      name: 'أبرار السلمي',
      phone: '777100001',
      email: 'Abrar@Mersal.Local',
      password: 'Password123',
      accountType: AccountType.CUSTOMER,
    });

    expect(passwordHasher.hash).toHaveBeenCalledWith('Password123');
    expect(accountRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'abrar@mersal.local',
        passwordHash: 'bcrypt_hash_value',
        accountType: AccountType.CUSTOMER,
      }),
    );
    expect(result.accessToken).toBe('signed.jwt.token');
    expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
  });

  it('registers a Trader (MERCHANT) role successfully', async () => {
    const { accountRepo, passwordHasher, tokenService } = createMocks();
    vi.mocked(accountRepo.create).mockResolvedValue(
      new Account({
        id: 2,
        name: 'تموينات الخير',
        phone: '777200001',
        email: null,
        passwordHash: 'bcrypt_hash_value',
        accountType: AccountType.MERCHANT,
      }),
    );

    const useCase = new RegisterUseCase(accountRepo, passwordHasher, tokenService);
    const result = await useCase.execute({
      name: 'تموينات الخير',
      phone: '777200001',
      password: 'Password123',
      accountType: AccountType.MERCHANT,
    });

    expect(result.user.accountType).toBe(AccountType.MERCHANT);
    expect(result.user.accountTypeLabel).toBe('تاجر');
  });

  it('rejects duplicate phone number and forbids self-registering as ADMIN', async () => {
    const { accountRepo, passwordHasher, tokenService } = createMocks();
    const useCase = new RegisterUseCase(accountRepo, passwordHasher, tokenService);

    await expect(
      useCase.execute({
        name: 'مدير مزيف',
        phone: '777999999',
        password: 'Password123',
        accountType: AccountType.ADMIN,
      }),
    ).rejects.toThrow(ValidationDomainException);

    vi.mocked(accountRepo.findByPhone).mockResolvedValue(existingCustomer);
    await expect(
      useCase.execute({
        name: 'مستخدم مكرر',
        phone: '777100001',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictDomainException);
  });

  it('logs in by phone or email and rejects wrong password', async () => {
    const { accountRepo, passwordHasher, tokenService } = createMocks();
    vi.mocked(accountRepo.findByPhoneOrEmail).mockResolvedValue(existingCustomer);

    const useCase = new LoginUseCase(accountRepo, passwordHasher, tokenService);
    const ok = await useCase.execute({
      identifier: 'ABRAR@MERSAL.LOCAL',
      password: 'Password123',
    });

    expect(accountRepo.findByPhoneOrEmail).toHaveBeenCalledWith('abrar@mersal.local');
    expect(ok.accessToken).toBe('signed.jwt.token');
    expect(ok.user.phone).toBe('777100001');

    vi.mocked(passwordHasher.compare).mockResolvedValue(false);
    await expect(
      useCase.execute({ identifier: '777100001', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedDomainException);
  });

  it('rejects disabled accounts before checking their password', async () => {
    const { accountRepo, passwordHasher, tokenService } = createMocks();
    vi.mocked(accountRepo.findByPhoneOrEmail).mockResolvedValue(
      new Account({
        id: 1,
        name: 'أبرار السلمي',
        phone: '777100001',
        email: 'abrar@mersal.local',
        passwordHash: 'hashed_secret',
        accountType: AccountType.CUSTOMER,
        isActive: false,
      }),
    );

    const useCase = new LoginUseCase(accountRepo, passwordHasher, tokenService);
    await expect(
      useCase.execute({ identifier: '777100001', password: 'Password123' }),
    ).rejects.toThrow(UnauthorizedDomainException);
    expect(passwordHasher.compare).not.toHaveBeenCalled();
    expect(tokenService.sign).not.toHaveBeenCalled();
  });

  it('GetCurrentUserUseCase rejects missing account', async () => {
    const { accountRepo } = createMocks();
    const useCase = new GetCurrentUserUseCase(accountRepo);
    await expect(useCase.execute(999)).rejects.toThrow(UnauthorizedDomainException);
  });
});
