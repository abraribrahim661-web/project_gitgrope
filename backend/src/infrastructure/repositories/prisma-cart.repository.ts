import { Injectable } from '@nestjs/common';
import type { CartRepository } from '../../application/interfaces/cart.repository.interface.js';
import { CartItem } from '../../domain/entities/cart-item.entity.js';
import { Product } from '../../domain/entities/product.entity.js';
import { ShoppingCart } from '../../domain/entities/shopping-cart.entity.js';
import { PrismaService } from '../database/prisma.service.js';

const cartInclude = {
  items: {
    include: {
      product: {
        include: {
          merchant: { select: { name: true } },
          category: { select: { categoryName: true } },
        },
      },
    },
    orderBy: { id: 'asc' as const },
  },
};

type PrismaCartWithItems = {
  id: number;
  customerId: number;
  createdDate: Date;
  items: Array<{
    id: number;
    cartId: number;
    productId: number;
    quantity: number;
    product: {
      id: number;
      merchantId: number;
      categoryId: number;
      productName: string;
      image: string | null;
      price: unknown;
      availableQuantity: number;
      merchant: { name: string };
      category: { categoryName: string };
    };
  }>;
};

function mapCart(row: PrismaCartWithItems): ShoppingCart {
  return new ShoppingCart({
    id: row.id,
    customerId: row.customerId,
    createdDate: row.createdDate,
    items: row.items.map(
      (item) =>
        new CartItem({
          id: item.id,
          cartId: item.cartId,
          productId: item.productId,
          quantity: item.quantity,
          product: new Product({
            id: item.product.id,
            merchantId: item.product.merchantId,
            merchantName: item.product.merchant.name,
            categoryId: item.product.categoryId,
            categoryName: item.product.category.categoryName,
            productName: item.product.productName,
            image: item.product.image,
            price: Number(item.product.price),
            availableQuantity: item.product.availableQuantity,
          }),
        }),
    ),
  });
}

@Injectable()
export class PrismaCartRepository implements CartRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateByCustomerId(customerId: number): Promise<ShoppingCart> {
    const row = await this.prisma.shoppingCart.upsert({
      where: { customerId },
      update: {},
      create: { customerId },
      include: cartInclude,
    });
    return mapCart(row);
  }

  async upsertItem(cartId: number, productId: number, quantity: number): Promise<ShoppingCart> {
    await this.prisma.cartItem.upsert({
      where: {
        cartId_productId: { cartId, productId },
      },
      update: { quantity },
      create: { cartId, productId, quantity },
    });

    const row = await this.prisma.shoppingCart.findUniqueOrThrow({
      where: { id: cartId },
      include: cartInclude,
    });
    return mapCart(row);
  }

  async findItemOwnership(cartItemId: number) {
    const item = await this.prisma.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: { select: { customerId: true } } },
    });
    if (!item) return null;
    return {
      id: item.id,
      cartId: item.cartId,
      customerId: item.cart.customerId,
      productId: item.productId,
      quantity: item.quantity,
    };
  }

  async updateItemQuantity(cartItemId: number, quantity: number): Promise<void> {
    await this.prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });
  }

  async removeItem(cartItemId: number): Promise<void> {
    await this.prisma.cartItem.delete({
      where: { id: cartItemId },
    });
  }

  async clearCart(cartId: number): Promise<void> {
    await this.prisma.cartItem.deleteMany({
      where: { cartId },
    });
  }
}
