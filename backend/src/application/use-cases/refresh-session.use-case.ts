import { InvalidRefreshTokenException } from '../../domain/exceptions/auth.exceptions';
import { AuthResultDto } from '../dto/auth.dto';
import { AccountRepository } from '../interfaces/account-repository.interface';
import { RefreshTokenRepository } from '../interfaces/refresh-token-repository.interface';
import { TokenService } from '../interfaces/token-service.interface';

export class RefreshSessionUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly tokenService: TokenService,
  ) {}

  async execute(rawRefreshToken: string | undefined | null): Promise<AuthResultDto> {
    const trimmed = rawRefreshToken?.trim();
    if (!trimmed) {
      throw new InvalidRefreshTokenException();
    }

    const now = new Date();
    const tokenHash = this.tokenService.hashRefreshToken(trimmed);
    const storedToken = await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken) {
      throw new InvalidRefreshTokenException();
    }

    // Reuse detection: if an already-revoked token is replayed, revoke all active tokens for that account.
    if (storedToken.isRevoked()) {
      await this.refreshTokenRepository.revokeAllForAccount(storedToken.accountId, now);
      throw new InvalidRefreshTokenException();
    }

    if (storedToken.isExpired(now)) {
      await this.refreshTokenRepository.revokeById(storedToken.id, now);
      throw new InvalidRefreshTokenException();
    }

    const account = await this.accountRepository.findById(storedToken.accountId);
    if (!account) {
      await this.refreshTokenRepository.revokeAllForAccount(storedToken.accountId, now);
      throw new InvalidRefreshTokenException();
    }

    const nextRefreshToken = this.tokenService.generateRefreshToken();
    const nextExpiresAt = this.tokenService.getRefreshTokenExpiresAt(now);
    const nextTokenHash = this.tokenService.hashRefreshToken(nextRefreshToken);

    await this.refreshTokenRepository.rotate(storedToken.id, now, {
      accountId: account.id,
      tokenHash: nextTokenHash,
      expiresAt: nextExpiresAt,
    });

    const accessToken = await this.tokenService.signAccessToken({
      sub: account.id,
      accountType: account.accountType,
    });

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      refreshTokenExpiresAt: nextExpiresAt,
      account: account.toPublic(),
    };
  }
}
