import { InvalidCredentialsException } from '../../domain/exceptions/auth.exceptions';
import { normalizeIdentifier } from '../../domain/utils/identifier-normalizer';
import { AuthResultDto, LoginInput } from '../dto/auth.dto';
import { AccountRepository } from '../interfaces/account-repository.interface';
import { PasswordHasher } from '../interfaces/password-hasher.interface';
import { RefreshTokenRepository } from '../interfaces/refresh-token-repository.interface';
import { TokenService } from '../interfaces/token-service.interface';

// Valid bcrypt cost-12 hash used when an account does not exist to reduce timing leaks.
const DUMMY_PASSWORD_HASH =
  '$2a$12$CwTycUXWue0Thq9StjUM0uJ8lA3p8xJ5z9R4mV7nK2qW6eY1uP0Oi';

export class LoginUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly refreshTokenRepository: RefreshTokenRepository,
  ) {}

  async execute(input: LoginInput): Promise<AuthResultDto> {
    const normalizedIdentifier = normalizeIdentifier(input.identifier);

    const account = await this.accountRepository.findByPhoneOrEmail(normalizedIdentifier);

    const passwordHashToCheck = account ? account.passwordHash : DUMMY_PASSWORD_HASH;
    const isPasswordValid = await this.passwordHasher.compare(
      input.password,
      passwordHashToCheck,
    );

    if (!account || !isPasswordValid) {
      throw new InvalidCredentialsException();
    }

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
