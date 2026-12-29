import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AcceptOrderUseCase } from '../../application/use-cases/orders/accept-order.use-case.js';
import type { GetMerchantOrdersUseCase } from '../../application/use-cases/orders/get-merchant-orders.use-case.js';
import type { RejectOrderUseCase } from '../../application/use-cases/orders/reject-order.use-case.js';
import type { UpdateOrderStatusUseCase } from '../../application/use-cases/orders/update-order-status.use-case.js';
import { AccountType } from '../../domain/enums/account-type.enum.js';
import { CurrentUser, type RequestUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import {
  RejectOrderRequestDto,
  UpdateOrderStatusRequestDto,
} from '../dto/order-request.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

export const MERCHANT_ORDER_USE_CASES = {
  LIST: Symbol('GET_MERCHANT_ORDERS_USE_CASE'),
  ACCEPT: Symbol('ACCEPT_ORDER_USE_CASE'),
  REJECT: Symbol('REJECT_ORDER_USE_CASE'),
  UPDATE_STATUS: Symbol('UPDATE_ORDER_STATUS_USE_CASE'),
};

@Controller('merchant/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountType.MERCHANT, AccountType.ADMIN)
export class MerchantOrderController {
  constructor(
    @Inject(MERCHANT_ORDER_USE_CASES.LIST)
    private readonly getMerchantOrdersUseCase: GetMerchantOrdersUseCase,
    @Inject(MERCHANT_ORDER_USE_CASES.ACCEPT)
    private readonly acceptOrderUseCase: AcceptOrderUseCase,
    @Inject(MERCHANT_ORDER_USE_CASES.REJECT)
    private readonly rejectOrderUseCase: RejectOrderUseCase,
    @Inject(MERCHANT_ORDER_USE_CASES.UPDATE_STATUS)
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
  ) {}

  @Get()
  listIncomingOrders(@CurrentUser() user: RequestUser) {
    return this.getMerchantOrdersUseCase.execute(user.id);
  }

  @Post(':id/accept')
  acceptOrder(@CurrentUser() user: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.acceptOrderUseCase.execute({
      orderId: id,
      merchantId: user.id,
      userRole: user.role,
    });
  }

  @Post(':id/reject')
  rejectOrder(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RejectOrderRequestDto,
  ) {
    return this.rejectOrderUseCase.execute({
      orderId: id,
      merchantId: user.id,
      userRole: user.role,
      reason: body.reason,
    });
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderStatusRequestDto,
  ) {
    return this.updateOrderStatusUseCase.execute({
      orderId: id,
      actorId: user.id,
      userRole: user.role,
      status: body.status,
    });
  }
}
