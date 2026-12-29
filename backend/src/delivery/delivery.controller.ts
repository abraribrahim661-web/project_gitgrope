import { AccountType } from '@prisma/client';
import { Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import * as RequestDto from '../common/request.dto';
import { PrismaService } from '../prisma/prisma.service';

@Controller('deliveries')
@UseGuards(AuthGuard)
export class DeliveryController {
  constructor(private prisma: PrismaService) {}

  @Get('mine')
  async mine(@CurrentUser() user: AuthUser) {
    if (user.role !== AccountType.DELIVERY) {
      throw new ForbiddenException('Delivery account required');
    }
    return this.prisma.delivery.findMany({
      where: { deliveryPersonId: user.id },
      include: {
        order: {
          include: {
            customer: { select: { name: true, phone: true } },
            address: true,
            details: { include: { product: { select: { name: true } } } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  @Get('people')
  async people(@CurrentUser() user: AuthUser) {
    if (user.role !== AccountType.ADMIN) {
      throw new ForbiddenException('Administrator account required');
    }
    return this.prisma.account.findMany({
      where: { accountType: AccountType.DELIVERY },
      select: { id: true, name: true, phone: true },
      orderBy: { name: 'asc' },
    });
  }

  @Get('available-orders')
  async availableOrders(@CurrentUser() user: AuthUser) {
    if (user.role !== AccountType.ADMIN) {
      throw new ForbiddenException('Administrator account required');
    }
    return this.prisma.customerOrder.findMany({
      where: { status: 'PREPARING', delivery: null },
      select: {
        id: true,
        orderNumber: true,
        customer: { select: { name: true } },
        merchant: { select: { name: true } },
      },
      orderBy: { orderDate: 'asc' },
    });
  }

  @Post()
  async assign(@CurrentUser() user: AuthUser, @Body() body: RequestDto.AssignDeliveryDto) {
    if (user.role !== AccountType.ADMIN) {
      throw new ForbiddenException('Administrator account required');
    }
    const [order, deliveryPerson] = await Promise.all([
      this.prisma.customerOrder.findUnique({
        where: { id: Number(body.orderId) },
        select: {
          id: true,
          status: true,
          orderNumber: true,
          customerId: true,
          delivery: { select: { id: true } },
        },
      }),
      this.prisma.account.findFirst({
        where: { id: Number(body.deliveryPersonId), accountType: AccountType.DELIVERY },
        select: { id: true },
      }),
    ]);
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (order.status !== 'PREPARING') {
      throw new ForbiddenException('يجب أن يكون الطلب قيد التجهيز قبل إسناده للتوصيل');
    }
    if (order.delivery) throw new ConflictException('الطلب مسند بالفعل إلى مندوب');
    if (!deliveryPerson) throw new NotFoundException('موظف التوصيل غير موجود');
    return this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.upsert({
        where: { orderId: order.id },
        create: { orderId: order.id, deliveryPersonId: deliveryPerson.id },
        update: { deliveryPersonId: deliveryPerson.id },
      });
      await tx.notification.createMany({
        data: [
          {
            recipientId: order.customerId,
            orderId: order.id,
            message: `تم إسناد الطلب ${order.orderNumber} إلى مندوب التوصيل`,
          },
          {
            recipientId: deliveryPerson.id,
            orderId: order.id,
            message: `تم إسناد الطلب ${order.orderNumber} إليك`,
          },
        ],
      });
      return delivery;
    });
  }

  @Get('order/:orderId')
  async byOrder(@CurrentUser() user: AuthUser, @Param('orderId', ParseIntPipe) orderId: number) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { orderId },
      include: { order: { select: { customerId: true, merchantId: true } } },
    });
    if (!delivery) throw new NotFoundException('بيانات التوصيل غير موجودة');
    const permitted =
      user.role === AccountType.ADMIN ||
      (user.role === AccountType.CUSTOMER && delivery.order.customerId === user.id) ||
      (user.role === AccountType.MERCHANT && delivery.order.merchantId === user.id) ||
      (user.role === AccountType.DELIVERY && delivery.deliveryPersonId === user.id);
    if (!permitted) throw new ForbiddenException('لا تملك صلاحية عرض بيانات التوصيل');
    return delivery;
  }

  @Patch(':id/status')
  async updateStatus(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() body: RequestDto.UpdateDeliveryStatusDto) {
    if (user.role !== AccountType.DELIVERY && user.role !== AccountType.ADMIN) {
      throw new ForbiddenException('Delivery account required');
    }
    const delivery = await this.prisma.delivery.findUnique({ where: { id } });
    if (!delivery) throw new NotFoundException('بيانات التوصيل غير موجودة');
    if (user.role === AccountType.DELIVERY && delivery.deliveryPersonId !== user.id) {
      throw new ForbiddenException('التوصيل غير مسند إلى حسابك');
    }
    const allowed: Record<string, string[]> = {
      ASSIGNED: ['OUT_FOR_DELIVERY', 'CANCELLED'],
      OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
    };
    if (!allowed[delivery.status]?.includes(body.status)) {
      throw new ForbiddenException('حالة انتقال التوصيل غير صالحة');
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.delivery.updateMany({
        where: { id, status: delivery.status, ...(user.role === AccountType.DELIVERY ? { deliveryPersonId: user.id } : {}) },
        data: { status: body.status, deliveryDate: body.status === 'DELIVERED' ? new Date() : null },
      });
      if (updated.count !== 1) throw new ForbiddenException('حالة انتقال التوصيل غير صالحة');
      if (body.status === 'OUT_FOR_DELIVERY') {
        await tx.customerOrder.update({
          where: { id: delivery.orderId },
          data: { status: 'OUT_FOR_DELIVERY' },
        });
      }
      if (body.status === 'DELIVERED' || body.status === 'CANCELLED') {
        await tx.customerOrder.update({
          where: { id: delivery.orderId },
          data: { status: body.status === 'DELIVERED' ? 'DELIVERED' : 'CANCELLED' },
        });
        if (body.status === 'CANCELLED') {
          const cancelledOrder = await tx.customerOrder.findUniqueOrThrow({
            where: { id: delivery.orderId },
            include: { details: true },
          });
          for (const detail of cancelledOrder.details) {
            await tx.product.update({
              where: { id: detail.productId },
              data: { availableQuantity: { increment: detail.quantity } },
            });
          }
        }
        await tx.payment.updateMany({
          where: {
            orderId: delivery.orderId,
            paymentMethod: 'CASH_ON_DELIVERY',
            status: 'PENDING',
          },
          data: body.status === 'DELIVERED'
            ? { status: 'PAID', confirmedAt: new Date() }
            : { status: 'CANCELLED' },
        });
      }
      const order = await tx.customerOrder.findUniqueOrThrow({
        where: { id: delivery.orderId },
        select: { customerId: true, orderNumber: true },
      });
      await tx.notification.create({
        data: {
          recipientId: order.customerId,
          orderId: delivery.orderId,
          message: `تحديث التوصيل للطلب ${order.orderNumber}: ${body.status}`,
        },
      });
      return tx.delivery.findUnique({ where: { id } });
    });
  }
}
