import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  canTransitionOrderStatus,
  restoresInventoryOnTransition,
} from './domain/order-status.policy';
import {
  calculateCheckoutTotal,
  CheckoutPolicyError,
  groupCheckoutItemsByMerchant,
  validateCheckoutItems,
} from './domain/checkout.policy';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(customerId: number, addressId: number) {
    const cart = await this.prisma.cart.findUnique({
      where: { customerId },
      include: { items: { include: { product: true } } },
    });
    if (!cart || cart.items.length === 0) throw new BadRequestException('السلة فارغة');

    const address = await this.prisma.address.findFirst({ where: { id: addressId, customerId } });
    if (!address) throw new BadRequestException('عنوان التوصيل غير صالح');

    try {
      validateCheckoutItems(cart.items);
    } catch (error) {
      if (error instanceof CheckoutPolicyError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }

    const grouped = groupCheckoutItemsByMerchant(cart.items);

    const orders = await this.prisma.$transaction(async (tx) => {
      const created: unknown[] = [];
      for (const [merchantId, items] of grouped) {
        const total = calculateCheckoutTotal(items);
        const orderNumber = `MRS-${randomUUID()}`;
        const order = await tx.customerOrder.create({
          data: {
            orderNumber,
            customerId,
            merchantId,
            addressId,
            orderTotal: new Prisma.Decimal(total),
            payments: {
              create: {
                amount: new Prisma.Decimal(total),
                paymentMethod: 'CASH_ON_DELIVERY',
                providerName: 'cash-on-delivery',
                providerTransactionId: `COD-${orderNumber}`,
                status: 'PENDING',
              },
            },
            details: {
              create: items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.product.price,
              })),
            },
          },
          include: { details: true, delivery: true, payments: true },
        });
        for (const item of items) {
          const updated = await tx.product.updateMany({
            where: {
              id: item.productId,
              isActive: true,
              availableQuantity: { gte: item.quantity },
            },
            data: { availableQuantity: { decrement: item.quantity } },
          });
          if (updated.count !== 1) {
            throw new BadRequestException(
              `الكمية المطلوبة من ${item.product.name} غير متوفرة`,
            );
          }
        }
        await tx.notification.create({
          data: {
            recipientId: merchantId,
            orderId: order.id,
            message: `طلب جديد ${order.orderNumber} — الإجمالي ${total}`,
          },
        });
        created.push(order);
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });

    return orders;
  }

  findByCustomer(customerId: number) {
    return this.prisma.customerOrder.findMany({
      where: { customerId },
      include: { details: { include: { product: true } }, delivery: true, payments: true, merchant: true },
      orderBy: { orderDate: 'desc' },
    });
  }

  findByMerchant(merchantId: number) {
    return this.prisma.customerOrder.findMany({
      where: { merchantId },
      include: { details: { include: { product: true } }, customer: true, address: true },
      orderBy: { orderDate: 'desc' },
    });
  }

  async updateStatus(
    merchantId: number,
    orderId: number,
    status: OrderStatus,
    rejectionReason?: string,
  ) {
    if (status === OrderStatus.REJECTED && !rejectionReason?.trim()) {
      throw new BadRequestException('سبب الرفض مطلوب');
    }

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.customerOrder.findFirst({
        where: { id: orderId, merchantId },
        include: { details: true },
      });
      if (!order) throw new NotFoundException('الطلب غير موجود');
      if (!canTransitionOrderStatus(order.status, status)) {
        throw new BadRequestException('حالة انتقال الطلب غير صالحة');
      }

      const updated = await tx.customerOrder.updateMany({
        where: { id: orderId, merchantId, status: order.status },
        data: { status, ...(rejectionReason ? { rejectionReason: rejectionReason.trim() } : {}) },
      });
      if (updated.count !== 1) throw new BadRequestException('تم تحديث الطلب مسبقًا');

      if (restoresInventoryOnTransition(status)) {
        for (const detail of order.details) {
          await tx.product.update({
            where: { id: detail.productId },
            data: { availableQuantity: { increment: detail.quantity } },
          });
        }
        await tx.payment.updateMany({
          where: { orderId, paymentMethod: 'CASH_ON_DELIVERY', status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
      }

      await tx.notification.create({
        data: {
          recipientId: order.customerId,
          orderId,
          message: `تم تحديث حالة الطلب ${order.orderNumber} إلى ${status}`,
        },
      });

      return tx.customerOrder.findUnique({
        where: { id: orderId },
        include: { details: { include: { product: true } }, payments: true, delivery: true },
      });
    });
  }
}
