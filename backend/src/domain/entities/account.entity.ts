import { AccountType } from '../enums/account-type.enum';

export interface AccountProps {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: AccountType;
  createdAt: Date;
}

export interface PublicAccount {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  accountType: AccountType;
  createdAt: Date;
}

export class Account {
  public readonly id: number;
  public readonly name: string;
  public readonly phone: string;
  public readonly email: string | null;
  public readonly passwordHash: string;
  public readonly accountType: AccountType;
  public readonly createdAt: Date;

  constructor(props: AccountProps) {
    this.id = props.id;
    this.name = props.name;
    this.phone = props.phone;
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.accountType = props.accountType;
    this.createdAt = props.createdAt;
  }

  toPublic(): PublicAccount {
    return {
      id: this.id,
      name: this.name,
      phone: this.phone,
      email: this.email,
      accountType: this.accountType,
      createdAt: this.createdAt,
    };
  }
}
