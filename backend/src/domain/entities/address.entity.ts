import { ValidationDomainException } from '../exceptions/domain.exception.js';

export interface AddressProps {
  id: number;
  customerId: number;
  addressDetails: string;
  createdDate: Date;
}

export class Address {
  constructor(private readonly props: AddressProps) {
    if (!props.addressDetails || props.addressDetails.trim().length < 5) {
      throw new ValidationDomainException('يرجى إدخال عنوان توصيل واضح ومفصل.');
    }
  }

  get id(): number {
    return this.props.id;
  }

  get customerId(): number {
    return this.props.customerId;
  }

  get addressDetails(): string {
    return this.props.addressDetails.trim();
  }

  get createdDate(): Date {
    return this.props.createdDate;
  }
}
