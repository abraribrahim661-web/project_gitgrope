import { Injectable } from '@nestjs/common';
import type { ProductFilter, ProductRepository } from '../../application/interfaces/product.repository.interface.js';
import { Product } from '../../domain/entities/product.entity.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(productId: number): Promise<Product | null> {
    const row = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        merchant: { select: { name: true } },
        category: { select: { categoryName: true } },
      },
    });

    if (!row) return null;

    return new Product({
      id: row.id,
      merchantId: row.merchantId,
      merchantName: row.merchant.name,
      categoryId: row.categoryId,
      categoryName: row.category.categoryName,
      productName: row.productName,
      image: row.image,
      price: Number(row.price),
      availableQuantity: row.availableQuantity,
    });
  }

  async findAll(filter?: ProductFilter): Promise<Product[]> {
    const rows = await this.prisma.product.findMany({
      where: {
        ...(filter?.search
          ? { productName: { contains: filter.search.trim(), mode: 'insensitive' } }
          : {}),
        ...(filter?.categoryId ? { categoryId: filter.categoryId } : {}),
        ...(filter?.merchantId ? { merchantId: filter.merchantId } : {}),
      },
      include: {
        merchant: { select: { name: true } },
        category: { select: { categoryName: true } },
      },
      orderBy: [{ categoryId: 'asc' }, { id: 'asc' }],
    });

    return rows.map(
      (row) =>
        new Product({
          id: row.id,
          merchantId: row.merchantId,
          merchantName: row.merchant.name,
          categoryId: row.categoryId,
          categoryName: row.category.categoryName,
          productName: row.productName,
          image: row.image,
          price: Number(row.price),
          availableQuantity: row.availableQuantity,
        }),
    );
  }
}
