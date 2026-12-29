import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ITokenService,
  TOKEN_SERVICE,
} from '@application/ports/token-service.interface';
import { AuthenticatedRequest } from '../decorators/current-user.decorator';

/**
 * Guard that authenticates incoming requests using a Bearer JWT token.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokenService: ITokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;
    const headerValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;

    if (!headerValue || !headerValue.startsWith('Bearer ')) {
      throw new UnauthorizedException('يرجى تسجيل الدخول للمتابعة.');
    }

    const token = headerValue.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('رمز الدخول غير صالح.');
    }

    try {
      request.user = await this.tokenService.verifyAccessToken(token);
      return true;
    } catch {
      throw new UnauthorizedException('رمز الدخول غير صالح أو منتهي الصلاحية.');
    }
  }
}
