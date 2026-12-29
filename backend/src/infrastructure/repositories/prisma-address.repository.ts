import { Injectable } from '@nestjs/common';
import { Address } from '@domain/entities/address.entity';
import {
  CreateAddressData,
  IAddressRepository,
} from '@domain/repositories/address.repository.interface';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaAddressRepository implements IAddressRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByCustomerId(customerId: number): Promise<Address[]> {
    const rows = await this.prisma.address.findMany({
      where: { customerId },
      include: {
        _count: {
          select: { orders: true },
        },
      },
      orderBy: { addressId: 'desc' },
    });

    return rows.map((row) =>
      Address.create({
        addressId: row.addressId,
        customerId: row.customerId,
        addressDetails: row.addressDetails,
        createdDate: row.createdDate,
        orderCount: row._count.orders,
      }),
    );
  }

  async findById(addressId: number): Promise<Address | null> {
    const row = await this.prisma.address.findUnique({
      where: { addressId },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });
    if (!row) return null;

    return Address.create({
      addressId: row.addressId,
      customerId: row.customerId,
      addressDetails: row.addressDetails,
      createdDate: row.createdDate,
      orderCount: row._count.orders,
    });
  }

  async create(data: CreateAddressData): Promise<Address> {
    const row = await this.prisma.address.create({
      data: {
        customerId: data.customerId,
        addressDetails: data.addressDetails,
      },
    });

    return Address.create({
      addressId: row.addressId,
      customerId: row.customerId,
      addressDetails: row.addressDetails,
      createdDate: row.createdDate,
      orderCount: 0,
    });
  }

  async update(addressId: number, addressDetails: string): Promise<Address> {
    const row = await this.prisma.address.update({
      where: { addressId },
      data: { addressDetails },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return Address.create({
      addressId: row.addressId,
      customerId: row.customerId,
      addressDetails: row.addressDetails,
      createdDate: row.createdDate,
      orderCount: row._count.orders,
    });
  }

  async delete(addressId: number): Promise<void> {
    await this.prisma.address.delete({
      where: { addressId },
    });
  }
}
