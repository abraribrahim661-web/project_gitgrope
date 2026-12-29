import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Delivery } from '@domain/entities/delivery.entity';
import {
  AssignableOrderView,
  DeliveryDetailsView,
  DeliveryPersonSummaryView,
  DeliveryStatsView,
  IDeliveryRepository,
  OrderForAssignmentRecord,
  UpdateDeliveryStatusParams,
} from '@domain/repositories/delivery.repository.interface';
import { AccountType } from '@domain/value-objects/account-type.enum';
import {
  DeliveryStatus,
  isDeliveryStatus,
} from '@domain/value-objects/delivery-status.enum';
import { PrismaService } from '../database/prisma.service';

const deliveryDetailsInclude = {
  deliveryPerson: {
    select: { accountId: true, name: true, phone: true },
  },
  order: {
    include: {
      customer: { select: { accountId: true, name: true, phone: true } },
      merchant: { select: { accountId: true, name: true, phone: true } },
      address: { select: { addressId: true, addressDetails: true } },
      orderDetails: {
        include: {
          product: { select: { productId: true, productName: true } },
        },
        orderBy: { orderDetailId: 'asc' as const },
      },
    },
  },
} satisfies Prisma.DeliveryInclude;

type DeliveryWithRelations = Prisma.DeliveryGetPayload<{
  include: typeof deliveryDetailsInclude;
}>;

@Injectable()
export class PrismaDeliveryRepository implements IDeliveryRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toDeliveryStatus(raw: string): DeliveryStatus {
    if (!isDeliveryStatus(raw)) {
      throw new Error(`Unsupported Delivery_Status value: ${raw}`);
    }
    return raw;
  }

  private toDetailsView(row: DeliveryWithRelations): DeliveryDetailsView {
    return {
      deliveryId: row.deliveryId,
      orderId: row.orderId,
      deliveryStatus: this.toDeliveryStatus(row.deliveryStatus),
      deliveryDate: row.deliveryDate
        ? row.deliveryDate.toISOString().slice(0, 10)
        : null,
      deliveryPerson: row.deliveryPerson,
      order: {
        orderId: row.order.orderId,
        orderDate: row.order.orderDate.toISOString().slice(0, 10),
        orderStatus: row.order.orderStatus,
        orderTotal: Number(row.order.orderTotal),
      },
      customer: row.order.customer,
      merchant: row.order.merchant,
      address: row.order.address,
      items: row.order.orderDetails.map((item) => {
        const unitPrice = Number(item.unitPrice);
        return {
          orderDetailId: item.orderDetailId,
          productId: item.productId,
          productName: item.product.productName,
          quantity: item.quantity,
          unitPrice,
          lineTotal: Number((unitPrice * item.quantity).toFixed(2)),
        };
      }),
    };
  }

  async findById(deliveryId: number): Promise<Delivery | null> {
    const row = await this.prisma.delivery.findUnique({
      where: { deliveryId },
    });
    if (!row) return null;

    return Delivery.create({
      deliveryId: row.deliveryId,
      orderId: row.orderId,
      deliveryPersonId: row.deliveryPersonId,
      deliveryStatus: this.toDeliveryStatus(row.deliveryStatus),
      deliveryDate: row.deliveryDate,
    });
  }

  async findDetailsById(
    deliveryId: number,
  ): Promise<DeliveryDetailsView | null> {
    const row = await this.prisma.delivery.findUnique({
      where: { deliveryId },
      include: deliveryDetailsInclude,
    });
    return row ? this.toDetailsView(row) : null;
  }

  async findAllDetails(): Promise<DeliveryDetailsView[]> {
    const rows = await this.prisma.delivery.findMany({
      include: deliveryDetailsInclude,
      orderBy: { deliveryId: 'desc' },
    });
    return rows.map((row) => this.toDetailsView(row));
  }

  async findDetailsByDeliveryPerson(
    deliveryPersonId: number,
    statuses?: DeliveryStatus[],
  ): Promise<DeliveryDetailsView[]> {
    const rows = await this.prisma.delivery.findMany({
      where: {
        deliveryPersonId,
        ...(statuses && statuses.length > 0
          ? { deliveryStatus: { in: statuses } }
          : {}),
      },
      include: deliveryDetailsInclude,
      orderBy: { deliveryId: 'desc' },
    });
    return rows.map((row) => this.toDetailsView(row));
  }

  async getStatsByDeliveryPerson(
    deliveryPersonId: number,
  ): Promise<DeliveryStatsView> {
    const rows = await this.prisma.delivery.groupBy({
      by: ['deliveryStatus'],
      where: { deliveryPersonId },
      _count: { deliveryId: true },
    });

    const stats: DeliveryStatsView = {
      total: 0,
      assigned: 0,
      outForDelivery: 0,
      delivered: 0,
      cancelled: 0,
    };

    for (const row of rows) {
      const count = row._count.deliveryId;
      stats.total += count;
      if (row.deliveryStatus === DeliveryStatus.ASSIGNED) stats.assigned = count;
      if (row.deliveryStatus === DeliveryStatus.OUT_FOR_DELIVERY)
        stats.outForDelivery = count;
      if (row.deliveryStatus === DeliveryStatus.DELIVERED)
        stats.delivered = count;
      if (row.deliveryStatus === DeliveryStatus.CANCELLED)
        stats.cancelled = count;
    }

    return stats;
  }

  async findOrderForAssignment(
    orderId: number,
  ): Promise<OrderForAssignmentRecord | null> {
    const row = await this.prisma.customerOrder.findUnique({
      where: { orderId },
      select: {
        orderId: true,
        orderStatus: true,
        delivery: { select: { deliveryId: true } },
      },
    });
    if (!row) return null;

    return {
      orderId: row.orderId,
      orderStatus: row.orderStatus,
      hasDelivery: Boolean(row.delivery),
    };
  }

  async findAssignableOrders(): Promise<AssignableOrderView[]> {
    const rows = await this.prisma.customerOrder.findMany({
      include: {
        customer: { select: { name: true, phone: true } },
        merchant: { select: { name: true } },
        address: { select: { addressDetails: true } },
        delivery: {
          include: {
            deliveryPerson: { select: { name: true } },
          },
        },
      },
      orderBy: { orderId: 'desc' },
    });

    return rows.map((row) => ({
      orderId: row.orderId,
      orderDate: row.orderDate.toISOString().slice(0, 10),
      orderStatus: row.orderStatus,
      orderTotal: Number(row.orderTotal),
      customerName: row.customer.name,
      customerPhone: row.customer.phone,
      merchantName: row.merchant.name,
      addressDetails: row.address.addressDetails,
      hasDelivery: Boolean(row.delivery),
      deliveryId: row.delivery?.deliveryId ?? null,
      deliveryStatus: row.delivery
        ? this.toDeliveryStatus(row.delivery.deliveryStatus)
        : null,
      assignedDeliveryPersonName: row.delivery?.deliveryPerson.name ?? null,
    }));
  }

  async findDeliveryPersonnel(): Promise<DeliveryPersonSummaryView[]> {
    const rows = await this.prisma.account.findMany({
      where: { accountType: AccountType.DELIVERY_PERSON },
      select: {
        accountId: true,
        name: true,
        phone: true,
        email: true,
        deliveries: {
          where: {
            deliveryStatus: {
              in: [DeliveryStatus.ASSIGNED, DeliveryStatus.OUT_FOR_DELIVERY],
            },
          },
          select: { deliveryId: true },
        },
      },
      orderBy: { accountId: 'asc' },
    });

    return rows.map((row) => ({
      accountId: row.accountId,
      name: row.name,
      phone: row.phone,
      email: row.email,
      activeDeliveriesCount: row.deliveries.length,
    }));
  }

  async createAssignment(
    orderId: number,
    deliveryPersonId: number,
  ): Promise<DeliveryDetailsView> {
    const created = await this.prisma.$transaction(async (tx) => {
      return tx.delivery.create({
        data: {
          orderId,
          deliveryPersonId,
          deliveryStatus: DeliveryStatus.ASSIGNED,
          deliveryDate: null,
        },
        include: deliveryDetailsInclude,
      });
    });

    return this.toDetailsView(created);
  }

  async updateStatusTransaction(
    params: UpdateDeliveryStatusParams,
  ): Promise<DeliveryDetailsView> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const deliveryRow = await tx.delivery.update({
        where: { deliveryId: params.deliveryId },
        data: {
          deliveryStatus: params.newDeliveryStatus,
          ...(params.deliveryDate ? { deliveryDate: params.deliveryDate } : {}),
        },
        include: deliveryDetailsInclude,
      });

      if (params.newOrderStatus) {
        await tx.customerOrder.update({
          where: { orderId: params.orderId },
          data: { orderStatus: params.newOrderStatus },
        });
        deliveryRow.order.orderStatus = params.newOrderStatus;
      }

      return deliveryRow;
    });

    return this.toDetailsView(updated);
  }
}
