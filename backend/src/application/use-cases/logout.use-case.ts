import { RefreshTokenRepository } from '../interfaces/refresh-token-repository.interface';
import { TokenService } from '../interfaces/token-service.interface';

export class LogoutUseCase {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly tokenService: TokenService,
  ) {}

  async execute(rawRefreshToken: string | undefined | null): Promise<void> {
    const trimmed = rawRefreshToken?.trim();
    if (!trimmed) {
      return;
    }

    const tokenHash = this.tokenService.hashRefreshToken(trimmed);
    const storedToken = await this.refreshTokenRepository.findByTokenHash(tokenHash);
    if (!storedToken || storedToken.isRevoked()) {
      return;
    }

    await this.refreshTokenRepository.revokeById(storedToken.id, new Date());
  }
}
