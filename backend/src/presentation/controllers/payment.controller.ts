import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseFilters,
} from '@nestjs/common';
import { GetOrderPaymentUseCase } from '../../application/use-cases/get-order-payment.use-case';
import { InitiatePaymentUseCase } from '../../application/use-cases/initiate-payment.use-case';
import { VerifyPaymentUseCase } from '../../application/use-cases/verify-payment.use-case';
import { DIGITAL_WALLET_METHODS } from '../../domain/enums/payment-method.enum';
import { AuthenticatedUser } from '../../infrastructure/security/jwt.strategy';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Public } from '../decorators/public.decorator';
import {
  InitiatePaymentRequestDto,
  VerifyPaymentRequestDto,
} from '../dto/payment-tracking-request.dto';
import { PaymentTrackingExceptionFilter } from '../filters/payment-tracking-exception.filter';

@Controller('payments')
@UseFilters(PaymentTrackingExceptionFilter)
export class PaymentController {
  constructor(
    private readonly initiatePaymentUseCase: InitiatePaymentUseCase,
    private readonly verifyPaymentUseCase: VerifyPaymentUseCase,
    private readonly getOrderPaymentUseCase: GetOrderPaymentUseCase,
  ) {}

  @Public()
  @Get('methods')
  listMethods() {
    return DIGITAL_WALLET_METHODS;
  }

  @Get('orders/:orderId')
  getOrderPayments(
    @Param('orderId', ParseIntPipe) orderId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.getOrderPaymentUseCase.execute(orderId, user.id, user.accountType);
  }

  @Post('initiate')
  @HttpCode(HttpStatus.CREATED)
  initiate(
    @Body() body: InitiatePaymentRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.initiatePaymentUseCase.execute({
      orderId: body.orderId,
      paymentMethod: body.paymentMethod,
      walletPhone: body.walletPhone,
      transactionRef: body.transactionRef,
      actorId: user.id,
      actorRole: user.accountType,
    });
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  verify(
    @Body() body: VerifyPaymentRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.verifyPaymentUseCase.execute({
      transactionRef: body.transactionRef,
      actorId: user.id,
      actorRole: user.accountType,
    });
  }
}
