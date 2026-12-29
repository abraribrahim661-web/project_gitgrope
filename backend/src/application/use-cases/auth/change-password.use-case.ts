import {
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import type { AccountRepository } from '../../interfaces/account.repository.interface.js';
import type { PasswordHasher } from '../../interfaces/password-hasher.interface.js';

export interface ChangePasswordInput {
  userId: number;
  currentPassword: string;
  newPassword: string;
}

export class ChangePasswordUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(input: ChangePasswordInput): Promise<{ message: string }> {
    if (!input.currentPassword || !input.newPassword) {
      throw new ValidationDomainException('يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة.');
    }
    if (input.newPassword.length < 6) {
      throw new ValidationDomainException('يجب أن لا تقل كلمة المرور الجديدة عن 6 أحرف.');
    }
    if (input.currentPassword === input.newPassword) {
      throw new ValidationDomainException('يجب أن تختلف كلمة المرور الجديدة عن كلمة المرور الحالية.');
    }

    const account = await this.accountRepository.findById(input.userId);
    if (!account) {
      throw new UnauthorizedDomainException('الحساب المرتبط بالجلسة غير موجود.');
    }

    const isCurrentValid = await this.passwordHasher.compare(
      input.currentPassword,
      account.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedDomainException('كلمة المرور الحالية غير صحيحة.');
    }

    const newHash = await this.passwordHasher.hash(input.newPassword);
    await this.accountRepository.updatePasswordHash(account.id, newHash);

    return { message: 'تم تحديث كلمة المرور بنجاح.' };
  }
}
