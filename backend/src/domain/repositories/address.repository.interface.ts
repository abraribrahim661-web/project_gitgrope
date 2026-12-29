import { Address } from '../entities/address.entity';

export interface CreateAddressData {
  customerId: number;
  addressDetails: string;
}

export const ADDRESS_REPOSITORY = Symbol('ADDRESS_REPOSITORY');

/**
 * Domain repository port for Customer Address persistence (`ADDRESS`).
 */
export interface IAddressRepository {
  findByCustomerId(customerId: number): Promise<Address[]>;
  findById(addressId: number): Promise<Address | null>;
  create(data: CreateAddressData): Promise<Address>;
  update(addressId: number, addressDetails: string): Promise<Address>;
  delete(addressId: number): Promise<void>;
}
