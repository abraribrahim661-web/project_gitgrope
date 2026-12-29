import { SELF_REGISTRABLE_ROLES } from '../../../domain/entities/account.entity.js';
import { AccountType } from '../../../domain/enums/account-type.enum.js';
import {
  ConflictDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toAccountResponseDto, type AuthResponseDto } from '../../dto/auth.dto.js';
import type { AccountRepository } from '../../interfaces/account.repository.interface.js';
import type { PasswordHasher } from '../../interfaces/password-hasher.interface.js';
import type { TokenService } from '../../interfaces/token-service.interface.js';

export interface RegisterInput {
  name: string;
  phone: string;
  email?: string | null;
  password: string;
  accountType?: AccountType;
}

export class RegisterUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: RegisterInput): Promise<AuthResponseDto> {
    const name = input.name?.trim();
    const phone = input.phone?.trim();
    const normalizedEmail =
      input.email && input.email.trim().length > 0 ? input.email.trim().toLowerCase() : null;
    const role = input.accountType ?? AccountType.CUSTOMER;

    if (!name || name.length < 2) {
      throw new ValidationDomainException('يجب أن لا يقل الاسم عن حرفين.');
    }
    if (!phone || phone.length < 6) {
      throw new ValidationDomainException('يرجى إدخال رقم هاتف صحيح.');
    }
    if (!input.password || input.password.length < 6) {
      throw new ValidationDomainException('يجب أن لا تقل كلمة المرور عن 6 أحرف.');
    }
    if (!SELF_REGISTRABLE_ROLES.includes(role)) {
      throw new ValidationDomainException('يمكن إنشاء حساب عميل أو تاجر فقط.');
    }

    const existingPhone = await this.accountRepository.findByPhone(phone);
    if (existingPhone) {
      throw new ConflictDomainException('رقم الهاتف مسجل مسبقاً. يرجى تسجيل الدخول أو استخدام رقم آخر.');
    }

    if (normalizedEmail) {
      const existingEmail = await this.accountRepository.findByEmail(normalizedEmail);
      if (existingEmail) {
        throw new ConflictDomainException('البريد الإلكتروني مسجل مسبقاً. يرجى استخدام بريد آخر.');
      }
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const created = await this.accountRepository.create({
      name,
      phone,
      email: normalizedEmail,
      passwordHash,
      accountType: role,
    });

    const accessToken = this.tokenService.sign({
      sub: created.id,
      role: created.accountType,
      phone: created.phone,
      name: created.name,
    });

    return {
      accessToken,
      user: toAccountResponseDto(created),
    };
  }
}
