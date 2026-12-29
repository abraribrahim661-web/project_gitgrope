import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { ChangePasswordUseCase } from '../../application/use-cases/auth/change-password.use-case.js';
import type { GetCurrentUserUseCase } from '../../application/use-cases/auth/get-current-user.use-case.js';
import type { LoginUseCase } from '../../application/use-cases/auth/login.use-case.js';
import type { RegisterUseCase } from '../../application/use-cases/auth/register.use-case.js';
import type { UpdateProfileUseCase } from '../../application/use-cases/auth/update-profile.use-case.js';
import { CurrentUser, type RequestUser } from '../decorators/current-user.decorator.js';
import {
  ChangePasswordRequestDto,
  LoginRequestDto,
  RegisterRequestDto,
  UpdateProfileRequestDto,
} from '../dto/auth-request.dto.js';
import { AuthRateLimitGuard } from '../guards/auth-rate-limit.guard.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';

export const AUTH_USE_CASES = {
  REGISTER: Symbol('REGISTER_USE_CASE'),
  LOGIN: Symbol('LOGIN_USE_CASE'),
  GET_ME: Symbol('GET_CURRENT_USER_USE_CASE'),
  UPDATE_PROFILE: Symbol('UPDATE_PROFILE_USE_CASE'),
  CHANGE_PASSWORD: Symbol('CHANGE_PASSWORD_USE_CASE'),
};

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_USE_CASES.REGISTER) private readonly registerUseCase: RegisterUseCase,
    @Inject(AUTH_USE_CASES.LOGIN) private readonly loginUseCase: LoginUseCase,
    @Inject(AUTH_USE_CASES.GET_ME) private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    @Inject(AUTH_USE_CASES.UPDATE_PROFILE)
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    @Inject(AUTH_USE_CASES.CHANGE_PASSWORD)
    private readonly changePasswordUseCase: ChangePasswordUseCase,
  ) {}

  @Post('register')
  @UseGuards(AuthRateLimitGuard)
  register(@Body() body: RegisterRequestDto) {
    return this.registerUseCase.execute({
      name: body.name,
      phone: body.phone,
      email: body.email,
      password: body.password,
      accountType: body.accountType,
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthRateLimitGuard)
  login(@Body() body: LoginRequestDto) {
    return this.loginUseCase.execute({
      identifier: body.identifier,
      password: body.password,
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser() user: RequestUser) {
    return this.getCurrentUserUseCase.execute(user.id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateMe(@CurrentUser() user: RequestUser, @Body() body: UpdateProfileRequestDto) {
    return this.updateProfileUseCase.execute({
      userId: user.id,
      name: body.name,
      email: body.email,
    });
  }

  @Patch('me/password')
  @UseGuards(JwtAuthGuard)
  changePassword(@CurrentUser() user: RequestUser, @Body() body: ChangePasswordRequestDto) {
    return this.changePasswordUseCase.execute({
      userId: user.id,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });
  }
}
