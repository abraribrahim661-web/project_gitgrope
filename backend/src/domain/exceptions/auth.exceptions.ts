export class InvalidCredentialsException extends Error {
  constructor(message = 'Invalid login credentials') {
    super(message);
    this.name = 'InvalidCredentialsException';
  }
}

export class DuplicateAccountException extends Error {
  constructor(field: 'phone' | 'email') {
    super(
      field === 'phone'
        ? 'An account with this phone number already exists'
        : 'An account with this email address already exists',
    );
    this.name = 'DuplicateAccountException';
  }
}

export class AccountNotFoundException extends Error {
  constructor(message = 'Account not found') {
    super(message);
    this.name = 'AccountNotFoundException';
  }
}

export class InvalidRefreshTokenException extends Error {
  constructor(message = 'Invalid or expired refresh token') {
    super(message);
    this.name = 'InvalidRefreshTokenException';
  }
}
