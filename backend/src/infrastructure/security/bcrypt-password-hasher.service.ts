import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { IPasswordHasher } from '@application/ports/password-hasher.interface';

const DEFAULT_SALT_ROUNDS = 10;

/**
 * Bcrypt implementation of the IPasswordHasher application port.
 * Uses bcryptjs (pure JS bcrypt) for reliable cross-platform execution.
 */
@Injectable()
export class BcryptPasswordHasher implements IPasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, DEFAULT_SALT_ROUNDS);
  }

  async compare(plainPassword: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, passwordHash);
  }
}
