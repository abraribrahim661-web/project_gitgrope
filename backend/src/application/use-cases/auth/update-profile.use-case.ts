import {
  ConflictDomainException,
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toAccountResponseDto, type AccountResponseDto } from '../../dto/auth.dto.js';
import type { AccountRepository } from '../../interfaces/account.repository.interface.js';

export interface UpdateProfileInput {
  userId: number;
  name: string;
  email?: string | null;
}

export class UpdateProfileUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: UpdateProfileInput): Promise<AccountResponseDto> {
    const name = input.name?.trim();
    if (!name || name.length < 2) {
      throw new ValidationDomainException('يجب أن لا يقل الاسم عن حرفين.');
    }

    const account = await this.accountRepository.findById(input.userId);
    if (!account) {
      throw new UnauthorizedDomainException('الحساب المرتبط بالجلسة غير موجود.');
    }

    const normalizedEmail =
      input.email && input.email.trim().length > 0 ? input.email.trim().toLowerCase() : null;

    if (normalizedEmail && normalizedEmail !== account.email) {
      const existingByEmail = await this.accountRepository.findByEmail(normalizedEmail);
      if (existingByEmail && existingByEmail.id !== account.id) {
        throw new ConflictDomainException('البريد الإلكتروني مستخدم في حساب آخر.');
      }
    }

    const updated = await this.accountRepository.updateProfile(account.id, {
      name,
      email: normalizedEmail,
    });
    return toAccountResponseDto(updated);
  }
}
