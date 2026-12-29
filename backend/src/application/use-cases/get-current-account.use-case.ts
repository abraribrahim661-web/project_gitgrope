import { PublicAccount } from '../../domain/entities/account.entity';
import { AccountNotFoundException } from '../../domain/exceptions/auth.exceptions';
import { AccountRepository } from '../interfaces/account-repository.interface';

export class GetCurrentAccountUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(accountId: number): Promise<PublicAccount> {
    const account = await this.accountRepository.findById(accountId);

    if (!account) {
      throw new AccountNotFoundException();
    }

    return account.toPublic();
  }
}
