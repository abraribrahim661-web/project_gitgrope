import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  ACCOUNT_REPOSITORY,
  type AccountRepository,
} from '../../application/interfaces/account.repository.interface.js';
import {
  TOKEN_SERVICE,
  type TokenService,
} from '../../application/interfaces/token-service.interface.js';
import { UnauthorizedDomainException } from '../../domain/exceptions/domain.exception.js';
import type { RequestUser } from '../decorators/current-user.decorator.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokenService: TokenService,
    @Inject(ACCOUNT_REPOSITORY)
    private readonly accountRepository: AccountRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
      user?: RequestUser;
    }>();

    const rawHeader = request.headers.authorization;
    const authHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedDomainException(
        'يرجى تسجيل الدخول للوصول إلى هذه الخدمة.',
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedDomainException(
        'رمز المصادقة مفقود. يرجى تسجيل الدخول.',
      );
    }

    const payload = this.tokenService.verify(token);
    const account = await this.accountRepository.findById(payload.sub);
    if (!account || !account.isActive || account.accountType !== payload.role) {
      throw new UnauthorizedDomainException(
        'يرجى تسجيل الدخول للوصول إلى هذه الخدمة.',
      );
    }

    request.user = {
      id: payload.sub,
      role: payload.role,
    };

    return true;
  }
}
