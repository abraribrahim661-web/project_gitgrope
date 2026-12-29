import type { AddressRepository } from '../../interfaces/address.repository.interface.js';

export interface AddressResponseDto {
  id: number;
  customerId: number;
  addressDetails: string;
  createdDate: string;
}

export class GetCustomerAddressesUseCase {
  constructor(private readonly addressRepository: AddressRepository) {}

  async execute(customerId: number): Promise<AddressResponseDto[]> {
    const addresses = await this.addressRepository.findByCustomerId(customerId);
    return addresses.map((a) => ({
      id: a.id,
      customerId: a.customerId,
      addressDetails: a.addressDetails,
      createdDate: a.createdDate.toISOString(),
    }));
  }
}
