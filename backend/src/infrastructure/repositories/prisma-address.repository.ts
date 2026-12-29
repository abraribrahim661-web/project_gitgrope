import { Injectable } from '@nestjs/common';
import type { AddressRepository } from '../../application/interfaces/address.repository.interface.js';
import { Address } from '../../domain/entities/address.entity.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaAddressRepository implements AddressRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(addressId: number): Promise<Address | null> {
    const row = await this.prisma.address.findUnique({ where: { id: addressId } });
    if (!row) return null;
    return new Address({
      id: row.id,
      customerId: row.customerId,
      addressDetails: row.addressDetails,
      createdDate: row.createdDate,
    });
  }

  async findByCustomerId(customerId: number): Promise<Address[]> {
    const rows = await this.prisma.address.findMany({
      where: { customerId },
      orderBy: { createdDate: 'desc' },
    });
    return rows.map(
      (row) =>
        new Address({
          id: row.id,
          customerId: row.customerId,
          addressDetails: row.addressDetails,
          createdDate: row.createdDate,
        }),
    );
  }

  async create(customerId: number, addressDetails: string): Promise<Address> {
    const row = await this.prisma.address.create({
      data: { customerId, addressDetails },
    });
    return new Address({
      id: row.id,
      customerId: row.customerId,
      addressDetails: row.addressDetails,
      createdDate: row.createdDate,
    });
  }
}
