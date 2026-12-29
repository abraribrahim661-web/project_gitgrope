import {
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import {
  toAccountResponseDto,
  type AuthResponseDto,
} from '../../dto/auth.dto.js';
import type { AccountRepository } from '../../interfaces/account.repository.interface.js';
import type { PasswordHasher } from '../../interfaces/password-hasher.interface.js';
import type { TokenService } from '../../interfaces/token-service.interface.js';

export interface LoginInput {
  identifier: string;
  password: string;
}

export class LoginUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: LoginInput): Promise<AuthResponseDto> {
    const identifier = input.identifier?.trim();
    if (!identifier || !input.password) {
      throw new ValidationDomainException(
        'يرجى إدخال رقم الهاتف أو البريد الإلكتروني وكلمة المرور.',
      );
    }

    const normalized = identifier.includes('@')
      ? identifier.toLowerCase()
      : identifier;
    const account = await this.accountRepository.findByPhoneOrEmail(normalized);
    if (!account) {
      throw new UnauthorizedDomainException('بيانات تسجيل الدخول غير صحيحة.');
    }
    if (!account.isActive) {
      throw new UnauthorizedDomainException('بيانات تسجيل الدخول غير صحيحة.');
    }

    const isPasswordValid = await this.passwordHasher.compare(
      input.password,
      account.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedDomainException('بيانات تسجيل الدخول غير صحيحة.');
    }

    const accessToken = this.tokenService.sign({
      sub: account.id,
      role: account.accountType,
      phone: account.phone,
      name: account.name,
    });

    return {
      accessToken,
      user: toAccountResponseDto(account),
    };
  }
}
