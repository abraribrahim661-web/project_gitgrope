import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  findCategories() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  findAll(search?: string, categoryId?: number) {
    return this.prisma.product.findMany({
      where: {
        isActive: true,
        ...(categoryId ? { categoryId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                { category: { is: { name: { contains: search, mode: 'insensitive' as const } } } },
              ],
            }
          : {}),
      },
      include: { category: true, merchant: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: number) {
    return this.prisma.product.findFirst({
      where: { id, isActive: true },
      include: { category: true, merchant: { select: { id: true, name: true } } },
    });
  }

  findByMerchant(merchantId: number) {
    return this.prisma.product.findMany({
      where: { merchantId },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(merchantId: number, input: CreateProductDto) {
    return this.prisma.product.create({
      data: { ...input, merchantId },
    });
  }

  async update(merchantId: number, id: number, input: UpdateProductDto) {
    const result = await this.prisma.product.updateMany({
      where: { id, merchantId, isActive: true },
      data: input,
    });
    if (result.count !== 1) throw new NotFoundException('المنتج غير موجود أو غير متاح');
    return this.prisma.product.findUnique({ where: { id } });
  }

  async deactivate(merchantId: number, id: number) {
    const result = await this.prisma.product.updateMany({
      where: { id, merchantId, isActive: true },
      data: { isActive: false },
    });
    if (result.count !== 1) throw new NotFoundException('المنتج غير موجود أو غير متاح');
    return this.prisma.product.findUnique({ where: { id } });
  }
}
