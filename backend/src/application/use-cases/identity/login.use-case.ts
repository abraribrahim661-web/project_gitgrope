import { IAccountRepository } from '@domain/repositories/account.repository.interface';
import { LoginInputDto, LoginOutputDto } from '../../dtos/login.dto';
import { InvalidCredentialsError } from '../../errors/invalid-credentials.error';
import { IPasswordHasher } from '../../ports/password-hasher.interface';
import { ITokenService } from '../../ports/token-service.interface';

/**
 * Login Use Case (SRS FR-02).
 *
 * Authenticates an existing account (CUSTOMER, MERCHANT, DELIVERY_PERSON, or ADMIN)
 * using either phone number or email plus password.
 *
 * Strictly independent of NestJS, Prisma, HTTP, bcrypt, and JWT implementations.
 */
export class LoginUseCase {
  constructor(
    private readonly accountRepository: IAccountRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LoginInputDto): Promise<LoginOutputDto> {
    const rawIdentifier =
      typeof input.identifier === 'string' ? input.identifier.trim() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (rawIdentifier.length === 0 || password.length === 0) {
      throw new InvalidCredentialsError();
    }

    const normalizedIdentifier = rawIdentifier.includes('@')
      ? rawIdentifier.toLowerCase()
      : rawIdentifier;

    const account =
      await this.accountRepository.findByIdentifier(normalizedIdentifier);

    if (!account) {
      throw new InvalidCredentialsError();
    }

    const isPasswordValid = await this.passwordHasher.compare(
      password,
      account.passwordHash,
    );

    if (!isPasswordValid) {
      throw new InvalidCredentialsError();
    }

    const accessToken = await this.tokenService.generateAccessToken({
      sub: account.accountId,
      accountType: account.accountType,
      phone: account.phone,
      email: account.email,
    });

    return {
      accessToken,
      account: account.toPublic(),
    };
  }
}
