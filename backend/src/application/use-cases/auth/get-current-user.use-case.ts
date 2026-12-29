import { UnauthorizedDomainException } from '../../../domain/exceptions/domain.exception.js';
import { toAccountResponseDto, type AccountResponseDto } from '../../dto/auth.dto.js';
import type { AccountRepository } from '../../interfaces/account.repository.interface.js';

export class GetCurrentUserUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(userId: number): Promise<AccountResponseDto> {
    const account = await this.accountRepository.findById(userId);
    if (!account) {
      throw new UnauthorizedDomainException('الحساب المرتبط بالجلسة غير موجود.');
    }
    return toAccountResponseDto(account);
  }
}
