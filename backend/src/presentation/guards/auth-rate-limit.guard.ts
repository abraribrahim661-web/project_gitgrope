import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';

interface RateBucket {
  count: number;
  resetAt: number;
}

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 15;

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateBucket>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      ip?: string;
      method?: string;
      path?: string;
      url?: string;
    }>();

    const maxRequests = Number(process.env.AUTH_RATE_LIMIT_MAX ?? DEFAULT_MAX_REQUESTS);
    const windowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS ?? DEFAULT_WINDOW_MS);

    const key = `${request.ip ?? 'unknown'}:${request.method ?? ''}:${request.path ?? request.url ?? ''}`;
    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || now >= bucket.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (bucket.count >= maxRequests) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'تم تجاوز الحد المسموح لمحاولات المصادقة. يرجى الانتظار قليلاً ثم المحاولة مجدداً.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    bucket.count += 1;
    return true;
  }

  reset(): void {
    this.buckets.clear();
  }
}
