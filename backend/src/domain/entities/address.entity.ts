export interface AddressProps {
  addressId: number;
  customerId: number;
  addressDetails: string;
  createdDate: Date;
  orderCount?: number;
}

export interface AddressSnapshot {
  addressId: number;
  customerId: number;
  addressDetails: string;
  createdDate: string;
  orderCount: number;
  isUsedInOrders: boolean;
}

/**
 * Address Domain Entity (mirrors `ADDRESS` in 02-ERD.md).
 * Pure TypeScript — independent of NestJS, Prisma, and HTTP.
 */
export class Address {
  private readonly _addressId: number;
  private readonly _customerId: number;
  private _addressDetails: string;
  private readonly _createdDate: Date;
  private readonly _orderCount: number;

  private constructor(props: AddressProps) {
    const cleaned = props.addressDetails.trim();
    if (cleaned.length < 5) {
      throw new Error('يجب أن يحتوي تفاصيل العنوان على 5 أحرف على الأقل.');
    }
    this._addressId = props.addressId;
    this._customerId = props.customerId;
    this._addressDetails = cleaned;
    this._createdDate = props.createdDate;
    this._orderCount = props.orderCount ?? 0;
  }

  static create(props: AddressProps): Address {
    return new Address(props);
  }

  get addressId(): number {
    return this._addressId;
  }

  get customerId(): number {
    return this._customerId;
  }

  get addressDetails(): string {
    return this._addressDetails;
  }

  get createdDate(): Date {
    return this._createdDate;
  }

  get orderCount(): number {
    return this._orderCount;
  }

  isOwnedBy(customerId: number): boolean {
    return this._customerId === customerId;
  }

  /**
   * Preserves historical order addresses: once referenced by a CUSTOMER_ORDER,
   * the address record cannot be edited or deleted.
   */
  isUsedInOrders(): boolean {
    return this._orderCount > 0;
  }

  toSnapshot(): AddressSnapshot {
    return {
      addressId: this._addressId,
      customerId: this._customerId,
      addressDetails: this._addressDetails,
      createdDate: this._createdDate.toISOString().slice(0, 10),
      orderCount: this._orderCount,
      isUsedInOrders: this.isUsedInOrders(),
    };
  }
}
