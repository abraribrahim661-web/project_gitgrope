import { AccountType } from '../enums/account-type.enum.js';
import { ValidationDomainException } from '../exceptions/domain.exception.js';

export const ACCOUNT_TYPE_LABELS_AR: Record<AccountType, string> = {
  [AccountType.CUSTOMER]: 'عميل',
  [AccountType.MERCHANT]: 'تاجر',
  [AccountType.DELIVERY_PERSON]: 'مسؤول توصيل',
  [AccountType.ADMIN]: 'مدير المنصة',
};

export const SELF_REGISTRABLE_ROLES: AccountType[] = [
  AccountType.CUSTOMER,
  AccountType.MERCHANT,
];

export interface AccountProps {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  accountType: AccountType;
  isActive?: boolean;
}

export class Account {
  constructor(private readonly props: AccountProps) {
    if (!props.name || props.name.trim().length < 2) {
      throw new ValidationDomainException('يجب أن لا يقل الاسم عن حرفين.');
    }
    if (!props.phone || props.phone.trim().length < 6) {
      throw new ValidationDomainException('يرجى إدخال رقم هاتف صحيح.');
    }
  }

  get id(): number {
    return this.props.id;
  }

  get name(): string {
    return this.props.name.trim();
  }

  get phone(): string {
    return this.props.phone.trim();
  }

  get email(): string | null {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get accountType(): AccountType {
    return this.props.accountType;
  }

  get isActive(): boolean {
    return this.props.isActive ?? true;
  }

  get accountTypeLabel(): string {
    return ACCOUNT_TYPE_LABELS_AR[this.props.accountType];
  }

  isCustomer(): boolean {
    return this.props.accountType === AccountType.CUSTOMER;
  }

  isMerchant(): boolean {
    return this.props.accountType === AccountType.MERCHANT;
  }
}
