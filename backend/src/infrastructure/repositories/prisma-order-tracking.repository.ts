import { Injectable } from '@nestjs/common';
import { OrderStatus as PrismaOrderStatus, Prisma } from '@prisma/client';
import {
  OrderTrackingRepository,
  UpdateOrderStatusData,
} from '../../application/interfaces/order-tracking-repository.interface';
import { OrderTracking } from '../../domain/entities/order-tracking.entity';
import { Payment } from '../../domain/entities/payment.entity';
import { AccountType } from '../../domain/enums/account-type.enum';
import { OrderStatus } from '../../domain/enums/order-status.enum';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import { InvalidOrderTransitionException } from '../../domain/exceptions/payment-tracking.exceptions';
import { PrismaService } from '../database/prisma.service';

const ORDER_INCLUDE = {
  customer: { select: { id: true, name: true, phone: true } },
  merchant: { select: { id: true, name: true, phone: true } },
  deliveryPerson: { select: { id: true, name: true, phone: true } },
  items: { orderBy: { id: 'asc' as const } },
  payments: { orderBy: { createdAt: 'desc' as const } },
  statusHistory: {
    include: { changedBy: { select: { name: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.CustomerOrderInclude;

type FullOrderRecord = Prisma.CustomerOrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

@Injectable()
export class PrismaOrderTrackingRepository implements OrderTrackingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(orderId: number): Promise<OrderTracking | null> {
    const record = await this.prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: ORDER_INCLUDE,
    });
    return record ? this.toDomain(record) : null;
  }

  async findForAccount(
    accountId: number,
    accountType: AccountType,
    statusFilter?: OrderStatus,
  ): Promise<OrderTracking[]> {
    const where: Prisma.CustomerOrderWhereInput = {};

    if (accountType === AccountType.CUSTOMER) {
      where.customerId = accountId;
    } else if (accountType === AccountType.MERCHANT) {
      where.merchantId = accountId;
    } else if (accountType === AccountType.DELIVERY_PERSON) {
      where.deliveryPersonId = accountId;
    }

    if (statusFilter) {
      where.orderStatus = statusFilter as PrismaOrderStatus;
    }

    const records = await this.prisma.customerOrder.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { orderDate: 'desc' },
    });

    return records.map((r) => this.toDomain(r));
  }

  async updateStatusWithHistory(
    data: UpdateOrderStatusData,
  ): Promise<OrderTracking> {
    const updated = await this.prisma.$transaction(async (tx) => {
      // Atomic conditional update guards against concurrent status transitions (e.g. accept vs cancel).
      const result = await tx.customerOrder.updateMany({
        where: {
          id: data.orderId,
          orderStatus: data.expectedCurrentStatus as PrismaOrderStatus,
        },
        data: {
          orderStatus: data.nextStatus as PrismaOrderStatus,
          ...(data.nextStatus === OrderStatus.CANCELLED
            ? { rejectionReason: data.rejectionReason }
            : {}),
        },
      });

      if (result.count !== 1) {
        throw new InvalidOrderTransitionException(
          'تم تعديل حالة الطلب بالتزامن، يرجى تحديث الصفحة والمحاولة مجدداً',
        );
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: data.orderId,
          status: data.nextStatus as PrismaOrderStatus,
          note: data.note,
          changedByAccountId: data.changedByAccountId,
        },
      });

      return tx.customerOrder.findUniqueOrThrow({
        where: { id: data.orderId },
        include: ORDER_INCLUDE,
      });
    });

    return this.toDomain(updated);
  }

  private toDomain(record: FullOrderRecord): OrderTracking {
    return new OrderTracking({
      id: record.id,
      orderNumber: record.orderNumber,
      customerId: record.customerId,
      merchantId: record.merchantId,
      deliveryPersonId: record.deliveryPersonId,
      customer: record.customer,
      merchant: record.merchant,
      deliveryPerson: record.deliveryPerson,
      addressDetails: record.addressDetails,
      district: record.district,
      orderDate: record.orderDate,
      orderStatus: record.orderStatus as OrderStatus,
      orderTotal: Number(record.orderTotal),
      deliveryFee: Number(record.deliveryFee),
      rejectionReason: record.rejectionReason,
      updatedAt: record.updatedAt,
      items: record.items.map((item) => ({
        id: item.id,
        productName: item.productName,
        categoryName: item.categoryName,
        unitSpec: item.unitSpec,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
      payments: record.payments.map(
        (p) =>
          new Payment({
            id: p.id,
            orderId: p.orderId,
            amount: Number(p.amount),
            paymentMethod: p.paymentMethod as PaymentMethod,
            walletPhone: p.walletPhone,
            transactionRef: p.transactionRef,
            paymentStatus: p.paymentStatus as PaymentStatus,
            providerMessage: p.providerMessage,
            verifiedAt: p.verifiedAt,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
          }),
      ),
      statusHistory: record.statusHistory.map((h) => ({
        id: h.id,
        status: h.status as OrderStatus,
        note: h.note,
        changedByName: h.changedBy?.name ?? null,
        createdAt: h.createdAt,
      })),
    });
  }
}
