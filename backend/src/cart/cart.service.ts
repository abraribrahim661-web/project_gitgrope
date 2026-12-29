import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { calculateTotalCents } from '../orders/domain/money.policy';

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  async getCart(customerId: number) {
    const cart = await this.prisma.cart.upsert({
      where: { customerId },
      create: { customerId },
      update: {},
      include: { items: { include: { product: true } } },
    });
    const totalCents = calculateTotalCents(
      cart.items.map((item) => ({ price: item.product.price, quantity: item.quantity })),
    );
    const total = Number(totalCents) / 100;
    return { ...cart, total };
  }

  async addItem(customerId: number, productId: number, quantity = 1) {
    if (quantity < 1) throw new BadRequestException('الكمية يجب أن تكون أكبر من صفر');
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) throw new NotFoundException('المنتج غير متاح');
    const cart = await this.prisma.cart.upsert({ where: { customerId }, create: { customerId }, update: {} });
    const existing = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
      select: { quantity: true },
    });
    if ((existing?.quantity ?? 0) + quantity > product.availableQuantity) {
      throw new BadRequestException('الكمية المطلوبة غير متوفرة');
    }
    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: { increment: quantity } },
    });
    return this.getCart(customerId);
  }

  async setQuantity(customerId: number, itemId: number, quantity: number) {
    if (quantity < 1) throw new BadRequestException('الكمية يجب أن تكون أكبر من صفر');
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { customerId } },
      include: { product: true },
    });
    if (!item) throw new NotFoundException('عنصر السلة غير موجود');
    if (quantity > item.product.availableQuantity) throw new BadRequestException('الكمية المطلوبة غير متوفرة');
    await this.prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
    return this.getCart(customerId);
  }

  async removeItem(customerId: number, itemId: number) {
    const result = await this.prisma.cartItem.deleteMany({
      where: { id: itemId, cart: { customerId } },
    });
    if (result.count === 0) throw new NotFoundException('عنصر السلة غير موجود');
    return this.getCart(customerId);
  }
}
