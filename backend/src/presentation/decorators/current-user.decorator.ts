import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { TokenPayload } from '@application/ports/token-service.interface';

export interface AuthenticatedRequest {
  user?: TokenPayload;
  headers: Record<string, string | string[] | undefined>;
}

/**
 * Parameter decorator that returns the authenticated TokenPayload attached by JwtAuthGuard.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): TokenPayload | undefined => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);
