import { AccountType } from '@prisma/client';
import { BadRequestException, Body, Controller, ForbiddenException, NotFoundException, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import * as RequestDto from '../common/request.dto';
import { PrismaService } from '../prisma/prisma.service';

@Controller('payments')
@UseGuards(AuthGuard)
export class PaymentsController {
  constructor(private prisma: PrismaService) {}

  @Post()
  async pay(@CurrentUser() user: AuthUser, @Body() body: RequestDto.PaymentDto) {
    if (user.role !== AccountType.CUSTOMER) {
      throw new ForbiddenException('Customer account required');
    }
    const order = await this.prisma.customerOrder.findFirst({
      where: { id: Number(body.orderId), customerId: user.id },
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (order.status === 'REJECTED' || order.status === 'CANCELLED') {
      throw new BadRequestException('لا يمكن تسجيل التحصيل لطلب ملغي أو مرفوض');
    }
    return this.prisma.payment.upsert({
      where: {
        providerName_providerTransactionId: {
          providerName: 'cash-on-delivery',
          providerTransactionId: `COD-${order.orderNumber}`,
        },
      },
      create: {
        orderId: order.id,
        amount: order.orderTotal,
        paymentMethod: 'CASH_ON_DELIVERY',
        providerName: 'cash-on-delivery',
        providerTransactionId: `COD-${order.orderNumber}`,
        status: 'PENDING',
      },
      update: {},
    });
  }
}
