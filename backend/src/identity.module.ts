import { Module } from '@nestjs/common';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '@application/ports/password-hasher.interface';
import {
  ITokenService,
  TOKEN_SERVICE,
} from '@application/ports/token-service.interface';
import { LoginUseCase } from '@application/use-cases/identity/login.use-case';
import {
  ACCOUNT_REPOSITORY,
  IAccountRepository,
} from '@domain/repositories/account.repository.interface';
import { PrismaAccountRepository } from '@infrastructure/repositories/prisma-account.repository';
import { BcryptPasswordHasher } from '@infrastructure/security/bcrypt-password-hasher.service';
import { JwtTokenService } from '@infrastructure/security/jwt-token.service';
import { AuthController } from '@presentation/controllers/auth.controller';
import { JwtAuthGuard } from '@presentation/guards/jwt-auth.guard';
import { RolesGuard } from '@presentation/guards/roles.guard';

/**
 * Identity Module wiring Clean Architecture layers using NestJS DI.
 * Exports guards and tokens so future Delivery & Admin modules can protect routes.
 */
@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: ACCOUNT_REPOSITORY,
      useClass: PrismaAccountRepository,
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
      provide: LoginUseCase,
      useFactory: (
        accountRepository: IAccountRepository,
        passwordHasher: IPasswordHasher,
        tokenService: ITokenService,
      ) => new LoginUseCase(accountRepository, passwordHasher, tokenService),
      inject: [ACCOUNT_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE],
    },
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [ACCOUNT_REPOSITORY, TOKEN_SERVICE, JwtAuthGuard, RolesGuard],
})
export class IdentityModule {}
