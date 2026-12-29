import type { Address } from '../../domain/entities/address.entity.js';

export const ADDRESS_REPOSITORY = Symbol('ADDRESS_REPOSITORY');

export interface AddressRepository {
  findById(addressId: number): Promise<Address | null>;
  findByCustomerId(customerId: number): Promise<Address[]>;
  create(customerId: number, addressDetails: string): Promise<Address>;
}
