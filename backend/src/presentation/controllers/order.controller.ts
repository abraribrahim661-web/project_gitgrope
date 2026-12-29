import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { CancelOrderUseCase } from '../../application/use-cases/orders/cancel-order.use-case.js';
import type { CreateOrderUseCase } from '../../application/use-cases/orders/create-order.use-case.js';
import type { GetCustomerOrdersUseCase } from '../../application/use-cases/orders/get-customer-orders.use-case.js';
import type { GetOrderByIdUseCase } from '../../application/use-cases/orders/get-order-by-id.use-case.js';
import { AccountType } from '../../domain/enums/account-type.enum.js';
import { CurrentUser, type RequestUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { CancelOrderRequestDto, CreateOrderRequestDto } from '../dto/order-request.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

export const ORDER_USE_CASES = {
  CREATE: Symbol('CREATE_ORDER_USE_CASE'),
  LIST_CUSTOMER: Symbol('GET_CUSTOMER_ORDERS_USE_CASE'),
  GET_BY_ID: Symbol('GET_ORDER_BY_ID_USE_CASE'),
  CANCEL: Symbol('CANCEL_ORDER_USE_CASE'),
};

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrderController {
  constructor(
    @Inject(ORDER_USE_CASES.CREATE) private readonly createOrderUseCase: CreateOrderUseCase,
    @Inject(ORDER_USE_CASES.LIST_CUSTOMER)
    private readonly getCustomerOrdersUseCase: GetCustomerOrdersUseCase,
    @Inject(ORDER_USE_CASES.GET_BY_ID)
    private readonly getOrderByIdUseCase: GetOrderByIdUseCase,
    @Inject(ORDER_USE_CASES.CANCEL) private readonly cancelOrderUseCase: CancelOrderUseCase,
  ) {}

  @Post()
  @Roles(AccountType.CUSTOMER)
  createOrder(@CurrentUser() user: RequestUser, @Body() body: CreateOrderRequestDto) {
    return this.createOrderUseCase.execute({
      customerId: user.id,
      addressId: body.addressId,
      addressDetails: body.addressDetails,
      contactPhone: body.contactPhone,
      paymentMethod: body.paymentMethod,
    });
  }

  @Get()
  @Roles(AccountType.CUSTOMER)
  listMyOrders(@CurrentUser() user: RequestUser) {
    return this.getCustomerOrdersUseCase.execute(user.id);
  }

  @Get(':id')
  getOrder(@CurrentUser() user: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.getOrderByIdUseCase.execute({
      orderId: id,
      userId: user.id,
      userRole: user.role,
    });
  }

  @Post(':id/cancel')
  @Roles(AccountType.CUSTOMER)
  cancelOrder(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CancelOrderRequestDto,
  ) {
    return this.cancelOrderUseCase.execute({
      orderId: id,
      customerId: user.id,
      userRole: user.role,
      reason: body.reason,
    });
  }
}
