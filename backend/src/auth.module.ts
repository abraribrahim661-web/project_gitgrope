import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import {
  ACCOUNT_REPOSITORY,
  AccountRepository,
} from './application/interfaces/account-repository.interface';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from './application/interfaces/password-hasher.interface';
import {
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
} from './application/interfaces/refresh-token-repository.interface';
import {
  TOKEN_SERVICE,
  TokenService,
} from './application/interfaces/token-service.interface';
import { GetCurrentAccountUseCase } from './application/use-cases/get-current-account.use-case';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from './application/use-cases/refresh-session.use-case';
import { RegisterAccountUseCase } from './application/use-cases/register-account.use-case';
import { AUTH_CONFIG, loadAuthConfig } from './infrastructure/config/auth.config';
import { PrismaAccountRepository } from './infrastructure/repositories/prisma-account.repository';
import { PrismaRefreshTokenRepository } from './infrastructure/repositories/prisma-refresh-token.repository';
import { BcryptPasswordHasher } from './infrastructure/security/bcrypt-password-hasher';
import { JwtTokenService } from './infrastructure/security/jwt-token.service';
import { JwtStrategy } from './infrastructure/security/jwt.strategy';
import { AuthController } from './presentation/controllers/auth.controller';
import { JwtAuthGuard } from './presentation/guards/jwt-auth.guard';
import { RolesGuard } from './presentation/guards/roles.guard';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }), JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH_CONFIG,
      useFactory: () => loadAuthConfig(process.env),
    },
    {
      provide: ACCOUNT_REPOSITORY,
      useClass: PrismaAccountRepository,
    },
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: PrismaRefreshTokenRepository,
    },
    {
      provide: PASSWORD_HASHER,
      useClass: BcryptPasswordHasher,
    },
    {
      provide: TOKEN_SERVICE,
      useClass: JwtTokenService,
    },
    {
      provide: RegisterAccountUseCase,
      useFactory: (
        accountRepo: AccountRepository,
        hasher: PasswordHasher,
        tokens: TokenService,
        refreshTokens: RefreshTokenRepository,
      ) => new RegisterAccountUseCase(accountRepo, hasher, tokens, refreshTokens),
      inject: [ACCOUNT_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY],
    },
    {
      provide: LoginUseCase,
      useFactory: (
        accountRepo: AccountRepository,
        hasher: PasswordHasher,
        tokens: TokenService,
        refreshTokens: RefreshTokenRepository,
      ) => new LoginUseCase(accountRepo, hasher, tokens, refreshTokens),
      inject: [ACCOUNT_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY],
    },
    {
      provide: RefreshSessionUseCase,
      useFactory: (
        accountRepo: AccountRepository,
        refreshTokens: RefreshTokenRepository,
        tokens: TokenService,
      ) => new RefreshSessionUseCase(accountRepo, refreshTokens, tokens),
      inject: [ACCOUNT_REPOSITORY, REFRESH_TOKEN_REPOSITORY, TOKEN_SERVICE],
    },
    {
      provide: LogoutUseCase,
      useFactory: (refreshTokens: RefreshTokenRepository, tokens: TokenService) =>
        new LogoutUseCase(refreshTokens, tokens),
      inject: [REFRESH_TOKEN_REPOSITORY, TOKEN_SERVICE],
    },
    {
      provide: GetCurrentAccountUseCase,
      useFactory: (accountRepo: AccountRepository) =>
        new GetCurrentAccountUseCase(accountRepo),
      inject: [ACCOUNT_REPOSITORY],
    },
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [JwtAuthGuard, RolesGuard, TOKEN_SERVICE, ACCOUNT_REPOSITORY],
})
export class AuthModule {}
