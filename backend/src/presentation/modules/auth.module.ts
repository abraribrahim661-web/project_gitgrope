import { Global, Module } from '@nestjs/common';
import {
  ACCOUNT_REPOSITORY,
  type AccountRepository,
} from '../../application/interfaces/account.repository.interface.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../application/interfaces/password-hasher.interface.js';
import {
  TOKEN_SERVICE,
  type TokenService,
} from '../../application/interfaces/token-service.interface.js';
import { ChangePasswordUseCase } from '../../application/use-cases/auth/change-password.use-case.js';
import { GetCurrentUserUseCase } from '../../application/use-cases/auth/get-current-user.use-case.js';
import { LoginUseCase } from '../../application/use-cases/auth/login.use-case.js';
import { RegisterUseCase } from '../../application/use-cases/auth/register.use-case.js';
import { UpdateProfileUseCase } from '../../application/use-cases/auth/update-profile.use-case.js';
import { PrismaAccountRepository } from '../../infrastructure/repositories/prisma-account.repository.js';
import { BcryptPasswordHasher } from '../../infrastructure/security/bcrypt-password-hasher.js';
import { JwtTokenService } from '../../infrastructure/security/jwt-token.service.js';
import { AUTH_USE_CASES, AuthController } from '../controllers/auth.controller.js';
import { AuthRateLimitGuard } from '../guards/auth-rate-limit.guard.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    JwtAuthGuard,
    RolesGuard,
    AuthRateLimitGuard,
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    { provide: ACCOUNT_REPOSITORY, useClass: PrismaAccountRepository },
    {
      provide: AUTH_USE_CASES.REGISTER,
      useFactory: (
        accountRepo: AccountRepository,
        hasher: PasswordHasher,
        tokenService: TokenService,
      ) => new RegisterUseCase(accountRepo, hasher, tokenService),
      inject: [ACCOUNT_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE],
    },
    {
      provide: AUTH_USE_CASES.LOGIN,
      useFactory: (
        accountRepo: AccountRepository,
        hasher: PasswordHasher,
        tokenService: TokenService,
      ) => new LoginUseCase(accountRepo, hasher, tokenService),
      inject: [ACCOUNT_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE],
    },
    {
      provide: AUTH_USE_CASES.GET_ME,
      useFactory: (accountRepo: AccountRepository) => new GetCurrentUserUseCase(accountRepo),
      inject: [ACCOUNT_REPOSITORY],
    },
    {
      provide: AUTH_USE_CASES.UPDATE_PROFILE,
      useFactory: (accountRepo: AccountRepository) => new UpdateProfileUseCase(accountRepo),
      inject: [ACCOUNT_REPOSITORY],
    },
    {
      provide: AUTH_USE_CASES.CHANGE_PASSWORD,
      useFactory: (accountRepo: AccountRepository, hasher: PasswordHasher) =>
        new ChangePasswordUseCase(accountRepo, hasher),
      inject: [ACCOUNT_REPOSITORY, PASSWORD_HASHER],
    },
  ],
  exports: [TOKEN_SERVICE, PASSWORD_HASHER, ACCOUNT_REPOSITORY, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
