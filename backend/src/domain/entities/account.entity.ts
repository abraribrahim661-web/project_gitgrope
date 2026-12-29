import { AccountType } from '../value-objects/account-type.enum';

/**
 * Properties representing a persisted Account record.
 * Mirrors the `ACCOUNT` entity in 02-ERD.md:
 * - Account_ID    -> accountId
 * - Name          -> name
 * - Phone         -> phone
 * - Email         -> email (nullable)
 * - Password_Hash -> passwordHash
 * - Account_Type  -> accountType
 */
export interface AccountProps {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: AccountType;
}

export interface PublicAccountProps {
  accountId: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountType;
}

/**
 * Account Domain Entity.
 * Encapsulates core account identity, invariants, and role checks.
 * Strictly independent of NestJS, Prisma, HTTP, and external libraries.
 */
export class Account {
  private readonly _accountId: number;
  private readonly _name: string;
  private readonly _phone: string;
  private readonly _email: string | null;
  private readonly _passwordHash: string;
  private readonly _accountType: AccountType;

  private constructor(props: AccountProps) {
    if (!props.name || props.name.trim().length === 0) {
      throw new Error('Account name must not be empty.');
    }
    if (!props.phone || props.phone.trim().length === 0) {
      throw new Error('Account phone must not be empty.');
    }
    if (!props.passwordHash || props.passwordHash.trim().length === 0) {
      throw new Error('Account passwordHash must not be empty.');
    }

    this._accountId = props.accountId;
    this._name = props.name.trim();
    this._phone = props.phone.trim();
    this._email = props.email ? props.email.trim().toLowerCase() : null;
    this._passwordHash = props.passwordHash;
    this._accountType = props.accountType;
  }

  /**
   * Reconstitutes an Account entity from validated domain properties.
   */
  static create(props: AccountProps): Account {
    return new Account(props);
  }

  get accountId(): number {
    return this._accountId;
  }

  get name(): string {
    return this._name;
  }

  get phone(): string {
    return this._phone;
  }

  get email(): string | null {
    return this._email;
  }

  get passwordHash(): string {
    return this._passwordHash;
  }

  get accountType(): AccountType {
    return this._accountType;
  }

  isCustomer(): boolean {
    return this._accountType === AccountType.CUSTOMER;
  }

  isMerchant(): boolean {
    return this._accountType === AccountType.MERCHANT;
  }

  isDeliveryPerson(): boolean {
    return this._accountType === AccountType.DELIVERY_PERSON;
  }

  isAdmin(): boolean {
    return this._accountType === AccountType.ADMIN;
  }

  hasRole(role: AccountType): boolean {
    return this._accountType === role;
  }

  /**
   * Returns a safe public projection excluding sensitive credentials (passwordHash).
   */
  toPublic(): PublicAccountProps {
    return {
      accountId: this._accountId,
      name: this._name,
      phone: this._phone,
      email: this._email,
      accountType: this._accountType,
    };
  }
}
