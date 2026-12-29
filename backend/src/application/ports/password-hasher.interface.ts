/**
 * Framework-agnostic DI token for binding an IPasswordHasher implementation
 * in the Infrastructure layer (e.g., bcrypt/argon2 adapter).
 */
export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

/**
 * Application output port for password hashing and verification.
 * Strictly independent of bcrypt, argon2, NestJS, Prisma, and HTTP.
 */
export interface IPasswordHasher {
  hash(plainPassword: string): Promise<string>;
  compare(plainPassword: string, passwordHash: string): Promise<boolean>;
}
