import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseFilters,
} from '@nestjs/common';
import { GetOrderTrackingUseCase } from '../../application/use-cases/get-order-tracking.use-case';
import { GetUserOrdersUseCase } from '../../application/use-cases/get-user-orders.use-case';
import { UpdateOrderStatusUseCase } from '../../application/use-cases/update-order-status.use-case';
import { AccountType } from '../../domain/enums/account-type.enum';
import { OrderStatus } from '../../domain/enums/order-status.enum';
import { AuthenticatedUser } from '../../infrastructure/security/jwt.strategy';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import {
  CancelOrderRequestDto,
  UpdateOrderStatusRequestDto,
} from '../dto/payment-tracking-request.dto';
import { PaymentTrackingExceptionFilter } from '../filters/payment-tracking-exception.filter';

const VALID_STATUS_SET = new Set<string>(Object.values(OrderStatus));

@Controller('orders')
@UseFilters(PaymentTrackingExceptionFilter)
export class OrderTrackingController {
  constructor(
    private readonly getUserOrdersUseCase: GetUserOrdersUseCase,
    private readonly getOrderTrackingUseCase: GetOrderTrackingUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
  ) {}

  @Get()
  listOrders(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: string,
  ) {
    let statusFilter: OrderStatus | undefined;
    if (status && status.trim() !== '') {
      if (!VALID_STATUS_SET.has(status.trim())) {
        throw new BadRequestException('قيمة حالة الطلب غير صحيحة');
      }
      statusFilter = status.trim() as OrderStatus;
    }

    return this.getUserOrdersUseCase.execute(
      user.id,
      user.accountType,
      statusFilter,
    );
  }

  @Get(':orderId/tracking')
  getTracking(
    @Param('orderId', ParseIntPipe) orderId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.getOrderTrackingUseCase.execute(
      orderId,
      user.id,
      user.accountType,
    );
  }

  @Roles(AccountType.MERCHANT, AccountType.DELIVERY_PERSON, AccountType.ADMIN)
  @Patch(':orderId/status')
  updateStatus(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() body: UpdateOrderStatusRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.updateOrderStatusUseCase.execute({
      orderId,
      nextStatus: body.status,
      note: body.note,
      rejectionReason: body.rejectionReason,
      actorId: user.id,
      actorRole: user.accountType,
    });
  }

  @Post(':orderId/cancel')
  @HttpCode(HttpStatus.OK)
  cancelOrder(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() body: CancelOrderRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.updateOrderStatusUseCase.execute({
      orderId,
      nextStatus: OrderStatus.CANCELLED,
      rejectionReason: body.reason ?? 'تم الإلغاء بناءً على طلب العميل',
      actorId: user.id,
      actorRole: user.accountType,
    });
  }
}
