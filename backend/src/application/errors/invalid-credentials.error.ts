/**
 * Raised when authentication fails due to missing, unknown, or mismatched credentials.
 * Intentionally uses a generic message to prevent account enumeration.
 *
 * Pure TypeScript error — Presentation layer maps this to HTTP 401 Unauthorized.
 */
export class InvalidCredentialsError extends Error {
  constructor(message = 'Invalid credentials.') {
    super(message);
    this.name = 'InvalidCredentialsError';
  }
}
