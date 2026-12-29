import { AccountType, OrderStatus } from '@prisma/client';
import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import * as RequestDto from '../common/request.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: RequestDto.CreateOrderDto) {
    this.requireRole(user, AccountType.CUSTOMER);
    return this.orders.create(user.id, Number(body.addressId));
  }

  @Get('customer')
  byCustomer(@CurrentUser() user: AuthUser) {
    this.requireRole(user, AccountType.CUSTOMER);
    return this.orders.findByCustomer(user.id);
  }

  @Get('merchant')
  byMerchant(@CurrentUser() user: AuthUser) {
    this.requireRole(user, AccountType.MERCHANT);
    return this.orders.findByMerchant(user.id);
  }

  @Patch(':id/status')
  updateStatus(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() body: RequestDto.UpdateOrderStatusDto) {
    this.requireRole(user, AccountType.MERCHANT);
    if (
      body.status === OrderStatus.OUT_FOR_DELIVERY ||
      body.status === OrderStatus.DELIVERED
    ) {
      throw new BadRequestException('حالة التوصيل يحدّثها المندوب فقط');
    }
    return this.orders.updateStatus(user.id, id, body.status, body.rejectionReason);
  }

  private requireRole(user: AuthUser, role: AccountType) {
    if (user.role !== role) throw new ForbiddenException('Insufficient account role');
  }
}
