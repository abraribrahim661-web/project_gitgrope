import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AdminCategoryOption,
  AdminDashboardStats,
  AdminMerchantDetails,
  AdminMerchantSummary,
  AdminOrderDetails,
  AdminOrderFilter,
  AdminOrderSummary,
  AdminProductFilter,
  AdminProductSummary,
  AdminReportsData,
  AdminUserFilter,
  AdminUserSummary,
  DateRangeFilter,
  IAdminRepository,
  UpdateAdminProductInput,
  UpdateAdminUserInput,
} from '@domain/repositories/admin.repository.interface';
import {
  AccountType,
  isAccountType,
} from '@domain/value-objects/account-type.enum';
import {
  DeliveryStatus,
  isDeliveryStatus,
  OrderStatus,
} from '@domain/value-objects/delivery-status.enum';
import { PrismaService } from '../database/prisma.service';

const userSelect = {
  accountId: true,
  name: true,
  phone: true,
  email: true,
  accountType: true,
  _count: {
    select: {
      addresses: true,
      products: true,
      customerOrders: true,
      merchantOrders: true,
      deliveries: true,
    },
  },
} satisfies Prisma.AccountSelect;

const orderSummaryInclude = {
  customer: { select: { accountId: true, name: true, phone: true } },
  merchant: { select: { accountId: true, name: true, phone: true } },
  address: { select: { addressDetails: true } },
  orderDetails: { select: { orderDetailId: true } },
  delivery: {
    include: {
      deliveryPerson: { select: { accountId: true, name: true, phone: true } },
    },
  },
} satisfies Prisma.CustomerOrderInclude;

const productInclude = {
  merchant: { select: { name: true } },
  category: { select: { categoryName: true } },
  _count: {
    select: {
      orderDetails: true,
      cartItems: true,
    },
  },
} satisfies Prisma.ProductInclude;

type UserRow = Prisma.AccountGetPayload<{ select: typeof userSelect }>;
type OrderRow = Prisma.CustomerOrderGetPayload<{
  include: typeof orderSummaryInclude;
}>;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

@Injectable()
export class PrismaAdminRepository implements IAdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toAccountType(raw: string): AccountType {
    if (!isAccountType(raw)) {
      throw new Error(`Unsupported Account_Type value: ${raw}`);
    }
    return raw;
  }

  private toDeliveryStatus(raw: string | null | undefined): DeliveryStatus | null {
    if (!raw) return null;
    if (!isDeliveryStatus(raw)) {
      throw new Error(`Unsupported Delivery_Status value: ${raw}`);
    }
    return raw;
  }

  private mapUser(row: UserRow): AdminUserSummary {
    return {
      accountId: row.accountId,
      name: row.name,
      phone: row.phone,
      email: row.email,
      accountType: this.toAccountType(row.accountType),
      counts: row._count,
    };
  }

  private mapProduct(row: ProductRow): AdminProductSummary {
    return {
      productId: row.productId,
      merchantId: row.merchantId,
      merchantName: row.merchant.name,
      categoryId: row.categoryId,
      categoryName: row.category.categoryName,
      productName: row.productName,
      image: row.image,
      price: Number(row.price),
      availableQuantity: row.availableQuantity,
      orderItemsCount: row._count.orderDetails,
      cartItemsCount: row._count.cartItems,
      isUsedInHistory:
        row._count.orderDetails > 0 || row._count.cartItems > 0,
    };
  }

  private mapOrderSummary(row: OrderRow): AdminOrderSummary {
    return {
      orderId: row.orderId,
      orderDate: row.orderDate.toISOString().slice(0, 10),
      orderStatus: row.orderStatus,
      orderTotal: Number(row.orderTotal),
      rejectionReason: row.rejectionReason,
      customerId: row.customer.accountId,
      customerName: row.customer.name,
      customerPhone: row.customer.phone,
      merchantId: row.merchant.accountId,
      merchantName: row.merchant.name,
      addressDetails: row.address.addressDetails,
      itemsCount: row.orderDetails.length,
      deliveryId: row.delivery?.deliveryId ?? null,
      deliveryStatus: this.toDeliveryStatus(row.delivery?.deliveryStatus),
      deliveryPersonName: row.delivery?.deliveryPerson.name ?? null,
    };
  }

  async getDashboardStats(): Promise<AdminDashboardStats> {
    const [
      userGroups,
      productsCount,
      categoriesCount,
      orderGroups,
      orderSum,
      deliveryGroups,
      recentOrdersRows,
    ] = await Promise.all([
      this.prisma.account.groupBy({
        by: ['accountType'],
        _count: { accountId: true },
      }),
      this.prisma.product.count(),
      this.prisma.category.count(),
      this.prisma.customerOrder.groupBy({
        by: ['orderStatus'],
        _count: { orderId: true },
      }),
      this.prisma.customerOrder.aggregate({
        _sum: { orderTotal: true },
        _count: { orderId: true },
      }),
      this.prisma.delivery.groupBy({
        by: ['deliveryStatus'],
        _count: { deliveryId: true },
      }),
      this.prisma.customerOrder.findMany({
        include: orderSummaryInclude,
        orderBy: { orderId: 'desc' },
        take: 6,
      }),
    ]);

    const users = {
      total: 0,
      customers: 0,
      merchants: 0,
      deliveryPersonnel: 0,
      admins: 0,
    };
    for (const g of userGroups) {
      const c = g._count.accountId;
      users.total += c;
      if (g.accountType === AccountType.CUSTOMER) users.customers = c;
      if (g.accountType === AccountType.MERCHANT) users.merchants = c;
      if (g.accountType === AccountType.DELIVERY_PERSON)
        users.deliveryPersonnel = c;
      if (g.accountType === AccountType.ADMIN) users.admins = c;
    }

    const deliveries = {
      total: 0,
      completed: 0,
      pending: 0,
      assigned: 0,
      outForDelivery: 0,
      cancelled: 0,
    };
    for (const g of deliveryGroups) {
      const c = g._count.deliveryId;
      deliveries.total += c;
      if (g.deliveryStatus === DeliveryStatus.ASSIGNED) deliveries.assigned = c;
      if (g.deliveryStatus === DeliveryStatus.OUT_FOR_DELIVERY)
        deliveries.outForDelivery = c;
      if (g.deliveryStatus === DeliveryStatus.DELIVERED) {
        deliveries.completed = c;
      }
      if (g.deliveryStatus === DeliveryStatus.CANCELLED)
        deliveries.cancelled = c;
    }
    deliveries.pending = deliveries.assigned + deliveries.outForDelivery;

    return {
      users,
      products: {
        total: productsCount,
        totalCategories: categoriesCount,
      },
      orders: {
        total: orderSum._count.orderId,
        totalRevenue: Number(orderSum._sum.orderTotal ?? 0),
        byStatus: orderGroups.map((g) => ({
          status: g.orderStatus,
          count: g._count.orderId,
        })),
      },
      deliveries,
      recentOrders: recentOrdersRows.map((row) => this.mapOrderSummary(row)),
    };
  }

  async listUsers(filter: AdminUserFilter): Promise<AdminUserSummary[]> {
    const search = filter.search?.trim();
    const rows = await this.prisma.account.findMany({
      where: {
        ...(filter.accountType ? { accountType: filter.accountType } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: userSelect,
      orderBy: { accountId: 'asc' },
    });
    return rows.map((row) => this.mapUser(row));
  }

  async getUserById(accountId: number): Promise<AdminUserSummary | null> {
    const row = await this.prisma.account.findUnique({
      where: { accountId },
      select: userSelect,
    });
    return row ? this.mapUser(row) : null;
  }

  async existsOtherUserByPhone(
    phone: string,
    excludeAccountId: number,
  ): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: {
        phone,
        NOT: { accountId: excludeAccountId },
      },
    });
    return count > 0;
  }

  async existsOtherUserByEmail(
    email: string,
    excludeAccountId: number,
  ): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: {
        email,
        NOT: { accountId: excludeAccountId },
      },
    });
    return count > 0;
  }

  async updateUser(
    accountId: number,
    data: UpdateAdminUserInput,
  ): Promise<AdminUserSummary> {
    const row = await this.prisma.account.update({
      where: { accountId },
      data,
      select: userSelect,
    });
    return this.mapUser(row);
  }

  async listMerchants(search?: string): Promise<AdminMerchantSummary[]> {
    const term = search?.trim();
    const rows = await this.prisma.account.findMany({
      where: {
        accountType: AccountType.MERCHANT,
        ...(term
          ? {
              OR: [
                { name: { contains: term, mode: 'insensitive' } },
                { phone: { contains: term } },
                { email: { contains: term, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        accountId: true,
        name: true,
        phone: true,
        email: true,
        _count: {
          select: { products: true, merchantOrders: true },
        },
        merchantOrders: {
          select: { orderTotal: true },
        },
      },
      orderBy: { accountId: 'asc' },
    });

    return rows.map((row) => ({
      accountId: row.accountId,
      name: row.name,
      phone: row.phone,
      email: row.email,
      productCount: row._count.products,
      orderCount: row._count.merchantOrders,
      totalSales: row.merchantOrders.reduce(
        (sum, order) => sum + Number(order.orderTotal),
        0,
      ),
    }));
  }

  async getMerchantDetails(
    merchantId: number,
  ): Promise<AdminMerchantDetails | null> {
    const merchant = await this.prisma.account.findFirst({
      where: { accountId: merchantId, accountType: AccountType.MERCHANT },
      select: {
        accountId: true,
        name: true,
        phone: true,
        email: true,
      },
    });
    if (!merchant) return null;

    const [products, orders] = await Promise.all([
      this.prisma.product.findMany({
        where: { merchantId },
        include: productInclude,
        orderBy: { productId: 'desc' },
      }),
      this.prisma.customerOrder.findMany({
        where: { merchantId },
        include: orderSummaryInclude,
        orderBy: { orderId: 'desc' },
      }),
    ]);

    return {
      ...merchant,
      productCount: products.length,
      orderCount: orders.length,
      totalSales: orders.reduce((sum, o) => sum + Number(o.orderTotal), 0),
      products: products.map((p) => this.mapProduct(p)),
      orders: orders.map((o) => this.mapOrderSummary(o)),
    };
  }

  async listCategories(): Promise<AdminCategoryOption[]> {
    return this.prisma.category.findMany({
      orderBy: { categoryName: 'asc' },
    });
  }

  async categoryExists(categoryId: number): Promise<boolean> {
    const count = await this.prisma.category.count({ where: { categoryId } });
    return count > 0;
  }

  async listProducts(
    filter: AdminProductFilter,
  ): Promise<AdminProductSummary[]> {
    const search = filter.search?.trim();
    const rows = await this.prisma.product.findMany({
      where: {
        ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
        ...(filter.merchantId ? { merchantId: filter.merchantId } : {}),
        ...(search
          ? { productName: { contains: search, mode: 'insensitive' } }
          : {}),
      },
      include: productInclude,
      orderBy: { productId: 'desc' },
    });
    return rows.map((row) => this.mapProduct(row));
  }

  async getProductById(productId: number): Promise<AdminProductSummary | null> {
    const row = await this.prisma.product.findUnique({
      where: { productId },
      include: productInclude,
    });
    return row ? this.mapProduct(row) : null;
  }

  async updateProduct(
    productId: number,
    data: UpdateAdminProductInput,
  ): Promise<AdminProductSummary> {
    const row = await this.prisma.product.update({
      where: { productId },
      data,
      include: productInclude,
    });
    return this.mapProduct(row);
  }

  async deleteProduct(productId: number): Promise<void> {
    await this.prisma.product.delete({ where: { productId } });
  }

  async listOrders(filter: AdminOrderFilter): Promise<AdminOrderSummary[]> {
    const search = filter.search?.trim();
    const numericSearch = search ? Number(search) : NaN;
    const rows = await this.prisma.customerOrder.findMany({
      where: {
        ...(filter.status ? { orderStatus: filter.status } : {}),
        ...(search
          ? {
              OR: [
                ...(Number.isInteger(numericSearch) && numericSearch > 0
                  ? [{ orderId: numericSearch }]
                  : []),
                { customer: { name: { contains: search, mode: 'insensitive' } } },
                { customer: { phone: { contains: search } } },
                { merchant: { name: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: orderSummaryInclude,
      orderBy: { orderId: 'desc' },
    });
    return rows.map((row) => this.mapOrderSummary(row));
  }

  async getOrderDetails(orderId: number): Promise<AdminOrderDetails | null> {
    const row = await this.prisma.customerOrder.findUnique({
      where: { orderId },
      include: {
        ...orderSummaryInclude,
        orderDetails: {
          include: {
            product: { select: { productId: true, productName: true } },
          },
          orderBy: { orderDetailId: 'asc' },
        },
      },
    });
    if (!row) return null;

    return {
      ...this.mapOrderSummary(row),
      merchantPhone: row.merchant.phone,
      deliveryDate: row.delivery?.deliveryDate
        ? row.delivery.deliveryDate.toISOString().slice(0, 10)
        : null,
      deliveryPersonId: row.delivery?.deliveryPerson.accountId ?? null,
      deliveryPersonPhone: row.delivery?.deliveryPerson.phone ?? null,
      items: row.orderDetails.map((item) => {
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

  async updateOrderStatusTransaction(params: {
    orderId: number;
    nextOrderStatus: OrderStatus;
    linkedDeliveryId: number | null;
    nextDeliveryStatus: DeliveryStatus | null;
    deliveryDate: Date | null;
  }): Promise<AdminOrderDetails> {
    await this.prisma.$transaction(async (tx) => {
      await tx.customerOrder.update({
        where: { orderId: params.orderId },
        data: { orderStatus: params.nextOrderStatus },
      });

      if (params.linkedDeliveryId && params.nextDeliveryStatus) {
        await tx.delivery.update({
          where: { deliveryId: params.linkedDeliveryId },
          data: {
            deliveryStatus: params.nextDeliveryStatus,
            ...(params.deliveryDate ? { deliveryDate: params.deliveryDate } : {}),
          },
        });
      }
    });

    const updated = await this.getOrderDetails(params.orderId);
    if (!updated) {
      throw new Error('Failed to reload updated order.');
    }
    return updated;
  }

  async getReports(filter: DateRangeFilter): Promise<AdminReportsData> {
    const orderDateFilter: Prisma.DateTimeFilter | undefined =
      filter.from || filter.to
        ? {
            ...(filter.from ? { gte: filter.from } : {}),
            ...(filter.to ? { lte: filter.to } : {}),
          }
        : undefined;

    const [userGroups, merchants, ordersInRange, deliveryPeople] =
      await Promise.all([
        this.prisma.account.groupBy({
          by: ['accountType'],
          _count: { accountId: true },
        }),
        this.prisma.account.findMany({
          where: { accountType: AccountType.MERCHANT },
          select: {
            accountId: true,
            name: true,
            _count: { select: { products: true } },
            merchantOrders: {
              where: orderDateFilter ? { orderDate: orderDateFilter } : undefined,
              select: { orderStatus: true, orderTotal: true },
            },
          },
          orderBy: { accountId: 'asc' },
        }),
        this.prisma.customerOrder.findMany({
          where: orderDateFilter ? { orderDate: orderDateFilter } : undefined,
          select: { orderStatus: true, orderTotal: true },
        }),
        this.prisma.account.findMany({
          where: { accountType: AccountType.DELIVERY_PERSON },
          select: {
            accountId: true,
            name: true,
            phone: true,
            deliveries: {
              where: orderDateFilter
                ? { order: { orderDate: orderDateFilter } }
                : undefined,
              select: { deliveryStatus: true },
            },
          },
          orderBy: { accountId: 'asc' },
        }),
      ]);

    const statusBuckets = new Map<
      string,
      { status: string; count: number; totalAmount: number }
    >();
    let totalRevenue = 0;
    let deliveredRevenue = 0;

    for (const o of ordersInRange) {
      const amount = Number(o.orderTotal);
      totalRevenue += amount;
      if (o.orderStatus === OrderStatus.DELIVERED) {
        deliveredRevenue += amount;
      }
      const bucket = statusBuckets.get(o.orderStatus) ?? {
        status: o.orderStatus,
        count: 0,
        totalAmount: 0,
      };
      bucket.count += 1;
      bucket.totalAmount = Number((bucket.totalAmount + amount).toFixed(2));
      statusBuckets.set(o.orderStatus, bucket);
    }

    return {
      range: {
        from: filter.from ? filter.from.toISOString().slice(0, 10) : null,
        to: filter.to ? filter.to.toISOString().slice(0, 10) : null,
      },
      usersReport: userGroups.map((g) => ({
        accountType: this.toAccountType(g.accountType),
        count: g._count.accountId,
      })),
      merchantsReport: merchants.map((m) => ({
        merchantId: m.accountId,
        merchantName: m.name,
        productsCount: m._count.products,
        ordersCount: m.merchantOrders.length,
        deliveredOrdersCount: m.merchantOrders.filter(
          (o) => o.orderStatus === OrderStatus.DELIVERED,
        ).length,
        totalRevenue: m.merchantOrders.reduce(
          (sum, o) => sum + Number(o.orderTotal),
          0,
        ),
      })),
      ordersReport: {
        totalOrders: ordersInRange.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        deliveredRevenue: Number(deliveredRevenue.toFixed(2)),
        byStatus: Array.from(statusBuckets.values()),
      },
      deliveryPerformanceReport: deliveryPeople.map((p) => {
        const assigned = p.deliveries.filter(
          (d) => d.deliveryStatus === DeliveryStatus.ASSIGNED,
        ).length;
        const outForDelivery = p.deliveries.filter(
          (d) => d.deliveryStatus === DeliveryStatus.OUT_FOR_DELIVERY,
        ).length;
        const delivered = p.deliveries.filter(
          (d) => d.deliveryStatus === DeliveryStatus.DELIVERED,
        ).length;
        const cancelled = p.deliveries.filter(
          (d) => d.deliveryStatus === DeliveryStatus.CANCELLED,
        ).length;
        const totalAssigned = p.deliveries.length;
        const completionRate =
          totalAssigned > 0
            ? Math.round((delivered / totalAssigned) * 100)
            : 0;
        return {
          deliveryPersonId: p.accountId,
          deliveryPersonName: p.name,
          phone: p.phone,
          totalAssigned,
          assigned,
          outForDelivery,
          delivered,
          cancelled,
          completionRate,
        };
      }),
    };
  }
}
