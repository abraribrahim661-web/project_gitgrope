import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UseFilters,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { GetCurrentAccountUseCase } from '../../application/use-cases/get-current-account.use-case';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import { LogoutUseCase } from '../../application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from '../../application/use-cases/refresh-session.use-case';
import { RegisterAccountUseCase } from '../../application/use-cases/register-account.use-case';
import { AUTH_CONFIG, AuthConfig } from '../../infrastructure/config/auth.config';
import { AuthenticatedUser } from '../../infrastructure/security/jwt.strategy';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Public } from '../decorators/public.decorator';
import { LoginRequestDto } from '../dto/login-request.dto';
import { RegisterRequestDto } from '../dto/register-request.dto';
import { AuthExceptionFilter } from '../filters/auth-exception.filter';
import { extractCookie } from '../utils/cookie.util';

const REFRESH_COOKIE_PATH = '/api/auth';

@Controller('auth')
@UseFilters(AuthExceptionFilter)
export class AuthController {
  constructor(
    private readonly registerAccountUseCase: RegisterAccountUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getCurrentAccountUseCase: GetCurrentAccountUseCase,
    @Inject(AUTH_CONFIG) private readonly authConfig: AuthConfig,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() body: RegisterRequestDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.registerAccountUseCase.execute({
      name: body.name,
      phone: body.phone,
      email: body.email ?? null,
      password: body.password,
    });

    this.setRefreshCookie(response, result.refreshToken, result.refreshTokenExpiresAt);

    return {
      accessToken: result.accessToken,
      account: result.account,
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginRequestDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.loginUseCase.execute({
      identifier: body.identifier,
      password: body.password,
    });

    this.setRefreshCookie(response, result.refreshToken, result.refreshTokenExpiresAt);

    return {
      accessToken: result.accessToken,
      account: result.account,
    };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const rawRefreshToken = extractCookie(
      request.headers.cookie,
      this.authConfig.refreshCookieName,
    );

    try {
      const result = await this.refreshSessionUseCase.execute(rawRefreshToken);
      this.setRefreshCookie(response, result.refreshToken, result.refreshTokenExpiresAt);
      return {
        accessToken: result.accessToken,
        account: result.account,
      };
    } catch (error) {
      this.clearRefreshCookie(response);
      throw error;
    }
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const rawRefreshToken = extractCookie(
      request.headers.cookie,
      this.authConfig.refreshCookieName,
    );

    await this.logoutUseCase.execute(rawRefreshToken);
    this.clearRefreshCookie(response);
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.getCurrentAccountUseCase.execute(user.id);
  }

  private setRefreshCookie(response: Response, token: string, expiresAt: Date): void {
    response.cookie(this.authConfig.refreshCookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.authConfig.cookieSecure,
      path: REFRESH_COOKIE_PATH,
      expires: expiresAt,
    });
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(this.authConfig.refreshCookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.authConfig.cookieSecure,
      path: REFRESH_COOKIE_PATH,
    });
  }
}
