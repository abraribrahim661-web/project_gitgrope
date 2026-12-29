import { Injectable } from '@nestjs/common';
import {
  OrderStatus as PrismaOrderStatus,
  PaymentMethod as PrismaPaymentMethod,
  PaymentStatus as PrismaPaymentStatus,
} from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type {
  CreateOrderGroupInput,
  OrderRepository,
} from '../../application/interfaces/order.repository.interface.js';
import { CustomerOrder, OrderDetail } from '../../domain/entities/customer-order.entity.js';
import type { OrderStatus } from '../../domain/enums/order-status.enum.js';
import type { PaymentMethod, PaymentStatus } from '../../domain/enums/payment.enum.js';
import {
  EntityNotFoundException,
  InsufficientStockException,
} from '../../domain/exceptions/domain.exception.js';
import { PrismaService } from '../database/prisma.service.js';

const orderInclude = {
  customer: { select: { name: true, phone: true } },
  merchant: { select: { name: true } },
  address: { select: { addressDetails: true } },
  orderDetails: {
    include: {
      product: { select: { productName: true, image: true } },
    },
    orderBy: { id: 'asc' as const },
  },
  payment: true,
};

type PrismaOrderWithRelations = {
  id: number;
  customerId: number;
  merchantId: number;
  addressId: number;
  orderDate: Date;
  orderStatus: PrismaOrderStatus;
  orderTotal: unknown;
  rejectionReason: string | null;
  customer: { name: string; phone: string };
  merchant: { name: string };
  address: { addressDetails: string };
  orderDetails: Array<{
    id: number;
    orderId: number;
    productId: number;
    quantity: number;
    unitPrice: unknown;
    product: { productName: string; image: string | null };
  }>;
  payment: {
    id: number;
    amount: unknown;
    paymentMethod: PrismaPaymentMethod;
    paymentStatus: PrismaPaymentStatus;
  } | null;
};

function mapOrder(row: PrismaOrderWithRelations): CustomerOrder {
  return new CustomerOrder({
    id: row.id,
    customerId: row.customerId,
    customerName: row.customer.name,
    customerPhone: row.customer.phone,
    merchantId: row.merchantId,
    merchantName: row.merchant.name,
    addressId: row.addressId,
    addressDetails: row.address.addressDetails,
    orderDate: row.orderDate,
    orderStatus: row.orderStatus as unknown as OrderStatus,
    orderTotal: Number(row.orderTotal),
    rejectionReason: row.rejectionReason,
    details: row.orderDetails.map(
      (d) =>
        new OrderDetail({
          id: d.id,
          orderId: d.orderId,
          productId: d.productId,
          productName: d.product.productName,
          productImage: d.product.image,
          quantity: d.quantity,
          unitPrice: Number(d.unitPrice),
        }),
    ),
    payment: row.payment
      ? {
          id: row.payment.id,
          amount: Number(row.payment.amount),
          paymentMethod: row.payment.paymentMethod as unknown as PaymentMethod,
          paymentStatus: row.payment.paymentStatus as unknown as PaymentStatus,
        }
      : null,
  });
}

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createOrdersFromCart(
    cartId: number,
    orders: CreateOrderGroupInput[],
  ): Promise<CustomerOrder[]> {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created: CustomerOrder[] = [];

      for (const group of orders) {
        const createdOrder = await tx.customerOrder.create({
          data: {
            customerId: group.customerId,
            merchantId: group.merchantId,
            addressId: group.addressId,
            orderStatus: PrismaOrderStatus.PENDING_REVIEW,
            orderTotal: group.orderTotal,
            orderDetails: {
              create: group.items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
              })),
            },
            payment: {
              create: {
                amount: group.orderTotal,
                paymentMethod: group.paymentMethod as unknown as PrismaPaymentMethod,
                paymentStatus: PrismaPaymentStatus.PENDING,
              },
            },
          },
          include: orderInclude,
        });

        await tx.notification.create({
          data: {
            customerId: group.customerId,
            orderId: createdOrder.id,
            message: group.notificationMessage,
          },
        });

        created.push(mapOrder(createdOrder));
      }

      // Clear cart atomically once all merchant orders are persisted
      await tx.cartItem.deleteMany({ where: { cartId } });

      return created;
    });
  }

  async findById(orderId: number): Promise<CustomerOrder | null> {
    const row = await this.prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: orderInclude,
    });
    return row ? mapOrder(row) : null;
  }

  async findByCustomerId(customerId: number): Promise<CustomerOrder[]> {
    const rows = await this.prisma.customerOrder.findMany({
      where: { customerId },
      include: orderInclude,
      orderBy: { orderDate: 'desc' },
    });
    return rows.map(mapOrder);
  }

  async findByMerchantId(merchantId: number): Promise<CustomerOrder[]> {
    const rows = await this.prisma.customerOrder.findMany({
      where: { merchantId },
      include: orderInclude,
      orderBy: { orderDate: 'desc' },
    });
    return rows.map(mapOrder);
  }

  async acceptOrderAndReserveStock(
    orderId: number,
    notificationMessage: string,
  ): Promise<CustomerOrder> {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const order = await tx.customerOrder.findUnique({
        where: { id: orderId },
        include: {
          orderDetails: {
            include: { product: true },
          },
        },
      });

      if (!order) {
        throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
      }

      // Acceptance can be retried; do not decrement stock or create another
      // notification once the order has already left pending review.
      if (order.orderStatus !== PrismaOrderStatus.PENDING_REVIEW) {
        const unchangedOrder = await tx.customerOrder.findUnique({
          where: { id: orderId },
          include: orderInclude,
        });

        if (!unchangedOrder) {
          throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
        }

        return mapOrder(unchangedOrder);
      }

      // Verify and decrement stock atomically
      for (const detail of order.orderDetails) {
        const updated = await tx.product.updateMany({
          where: {
            id: detail.productId,
            availableQuantity: { gte: detail.quantity },
          },
          data: {
            availableQuantity: { decrement: detail.quantity },
          },
        });

        if (updated.count === 0) {
          throw new InsufficientStockException(
            detail.product.productName,
            detail.product.availableQuantity,
            detail.quantity,
          );
        }
      }

      const updatedOrder = await tx.customerOrder.update({
        where: { id: orderId },
        data: {
          orderStatus: PrismaOrderStatus.ACCEPTED,
          rejectionReason: null,
        },
        include: orderInclude,
      });

      await tx.notification.create({
        data: {
          customerId: order.customerId,
          orderId,
          message: notificationMessage,
        },
      });

      return mapOrder(updatedOrder);
    });
  }

  async updateOrderStatus(params: {
    orderId: number;
    status: OrderStatus;
    rejectionReason?: string | null;
    restoreStock?: boolean;
    notificationMessage: string;
  }): Promise<CustomerOrder> {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const existing = await tx.customerOrder.findUnique({
        where: { id: params.orderId },
        include: { orderDetails: true },
      });

      if (!existing) {
        throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
      }

      if (
        params.restoreStock &&
        existing.orderStatus === PrismaOrderStatus.ACCEPTED
      ) {
        for (const detail of existing.orderDetails) {
          await tx.product.update({
            where: { id: detail.productId },
            data: { availableQuantity: { increment: detail.quantity } },
          });
        }
      }

      const updatedOrder = await tx.customerOrder.update({
        where: { id: params.orderId },
        data: {
          orderStatus: params.status as unknown as PrismaOrderStatus,
          ...(params.rejectionReason !== undefined
            ? { rejectionReason: params.rejectionReason }
            : {}),
        },
        include: orderInclude,
      });

      await tx.notification.create({
        data: {
          customerId: existing.customerId,
          orderId: params.orderId,
          message: params.notificationMessage,
        },
      });

      return mapOrder(updatedOrder);
    });
  }
}
