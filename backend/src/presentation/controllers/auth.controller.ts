import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { InvalidCredentialsError } from '@application/errors/invalid-credentials.error';
import { TokenPayload } from '@application/ports/token-service.interface';
import { LoginUseCase } from '@application/use-cases/identity/login.use-case';
import {
  ACCOUNT_REPOSITORY,
  IAccountRepository,
} from '@domain/repositories/account.repository.interface';
import { AccountType } from '@domain/value-objects/account-type.enum';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { LoginRequestDto } from '../dtos/login-request.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    @Inject(ACCOUNT_REPOSITORY)
    private readonly accountRepository: IAccountRepository,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: LoginRequestDto) {
    try {
      return await this.loginUseCase.execute({
        identifier: body.identifier,
        password: body.password,
      });
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        throw new UnauthorizedException('بيانات تسجيل الدخول غير صحيحة.');
      }
      throw error;
    }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@CurrentUser() user: TokenPayload) {
    const account = await this.accountRepository.findById(user.sub);
    if (!account) {
      throw new NotFoundException('الحساب غير موجود.');
    }
    return {
      account: account.toPublic(),
    };
  }

  /**
   * Role-verification endpoint for Admin (FR-12 placeholder check).
   */
  @Get('admin-check')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountType.ADMIN)
  getAdminCheck(@CurrentUser() user: TokenPayload) {
    return {
      status: 'authorized',
      role: user.accountType,
      message: 'تم التحقق من صلاحية مدير المنصة بنجاح.',
    };
  }

  /**
   * Role-verification endpoint for Delivery Personnel (FR-10 placeholder check).
   */
  @Get('delivery-check')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountType.DELIVERY_PERSON)
  getDeliveryCheck(@CurrentUser() user: TokenPayload) {
    return {
      status: 'authorized',
      role: user.accountType,
      message: 'تم التحقق من صلاحية مسؤول التوصيل بنجاح.',
    };
  }
}
