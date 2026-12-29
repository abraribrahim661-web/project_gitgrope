import { ValidationDomainException } from '../../../domain/exceptions/domain.exception.js';
import type { AddressRepository } from '../../interfaces/address.repository.interface.js';
import type { AddressResponseDto } from './get-customer-addresses.use-case.js';

export class CreateAddressUseCase {
  constructor(private readonly addressRepository: AddressRepository) {}

  async execute(customerId: number, addressDetails: string): Promise<AddressResponseDto> {
    if (!addressDetails || addressDetails.trim().length < 5) {
      throw new ValidationDomainException('يرجى إدخال عنوان توصيل واضح ومفصل.');
    }
    const created = await this.addressRepository.create(customerId, addressDetails.trim());
    return {
      id: created.id,
      customerId: created.customerId,
      addressDetails: created.addressDetails,
      createdDate: created.createdDate.toISOString(),
    };
  }
}
