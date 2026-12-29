import { AccountType } from '../../domain/enums/account-type.enum';
import { DuplicateAccountException } from '../../domain/exceptions/auth.exceptions';
import { normalizePhone } from '../../domain/utils/identifier-normalizer';
import { AuthResultDto, RegisterAccountInput } from '../dto/auth.dto';
import { AccountRepository } from '../interfaces/account-repository.interface';
import { PasswordHasher } from '../interfaces/password-hasher.interface';
import { RefreshTokenRepository } from '../interfaces/refresh-token-repository.interface';
import { TokenService } from '../interfaces/token-service.interface';

export class RegisterAccountUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly refreshTokenRepository: RefreshTokenRepository,
  ) {}

  async execute(input: RegisterAccountInput): Promise<AuthResultDto> {
    const normalizedName = input.name.trim();
    const normalizedPhone = normalizePhone(input.phone);
    const normalizedEmail = input.email ? input.email.trim().toLowerCase() : null;

    if (await this.accountRepository.existsByPhone(normalizedPhone)) {
      throw new DuplicateAccountException('phone');
    }

    if (normalizedEmail && (await this.accountRepository.existsByEmail(normalizedEmail))) {
      throw new DuplicateAccountException('email');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    // Public registration strictly creates CUSTOMER accounts (FR-01) to prevent privilege escalation.
    const account = await this.accountRepository.create({
      name: normalizedName,
      phone: normalizedPhone,
      email: normalizedEmail,
      passwordHash,
      accountType: AccountType.CUSTOMER,
    });

    const accessToken = await this.tokenService.signAccessToken({
      sub: account.id,
      accountType: account.accountType,
    });

    const refreshToken = this.tokenService.generateRefreshToken();
    const refreshTokenExpiresAt = this.tokenService.getRefreshTokenExpiresAt();
    await this.refreshTokenRepository.create({
      accountId: account.id,
      tokenHash: this.tokenService.hashRefreshToken(refreshToken),
      expiresAt: refreshTokenExpiresAt,
    });

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt,
      account: account.toPublic(),
    };
  }
}
