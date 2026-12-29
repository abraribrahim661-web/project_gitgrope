import { Module } from '@nestjs/common';
import {
  ORDER_TRACKING_REPOSITORY,
  OrderTrackingRepository,
} from './application/interfaces/order-tracking-repository.interface';
import {
  PAYMENT_PROVIDER_GATEWAY,
  PaymentProviderGateway,
} from './application/interfaces/payment-provider.interface';
import {
  PAYMENT_REPOSITORY,
  PaymentRepository,
} from './application/interfaces/payment-repository.interface';
import { GetOrderPaymentUseCase } from './application/use-cases/get-order-payment.use-case';
import { GetOrderTrackingUseCase } from './application/use-cases/get-order-tracking.use-case';
import { GetUserOrdersUseCase } from './application/use-cases/get-user-orders.use-case';
import { InitiatePaymentUseCase } from './application/use-cases/initiate-payment.use-case';
import { UpdateOrderStatusUseCase } from './application/use-cases/update-order-status.use-case';
import { VerifyPaymentUseCase } from './application/use-cases/verify-payment.use-case';
import { SandboxDigitalWalletAdapter } from './infrastructure/payment-providers/sandbox-wallet.adapter';
import { PrismaOrderTrackingRepository } from './infrastructure/repositories/prisma-order-tracking.repository';
import { PrismaPaymentRepository } from './infrastructure/repositories/prisma-payment.repository';
import { OrderTrackingController } from './presentation/controllers/order-tracking.controller';
import { PaymentController } from './presentation/controllers/payment.controller';

@Module({
  controllers: [PaymentController, OrderTrackingController],
  providers: [
    {
      provide: PAYMENT_REPOSITORY,
      useClass: PrismaPaymentRepository,
    },
    {
      provide: ORDER_TRACKING_REPOSITORY,
      useClass: PrismaOrderTrackingRepository,
    },
    {
      provide: PAYMENT_PROVIDER_GATEWAY,
      useClass: SandboxDigitalWalletAdapter,
    },
    {
      provide: InitiatePaymentUseCase,
      useFactory: (
        orderRepo: OrderTrackingRepository,
        paymentRepo: PaymentRepository,
        provider: PaymentProviderGateway,
      ) => new InitiatePaymentUseCase(orderRepo, paymentRepo, provider),
      inject: [
        ORDER_TRACKING_REPOSITORY,
        PAYMENT_REPOSITORY,
        PAYMENT_PROVIDER_GATEWAY,
      ],
    },
    {
      provide: VerifyPaymentUseCase,
      useFactory: (
        orderRepo: OrderTrackingRepository,
        paymentRepo: PaymentRepository,
        provider: PaymentProviderGateway,
      ) => new VerifyPaymentUseCase(orderRepo, paymentRepo, provider),
      inject: [
        ORDER_TRACKING_REPOSITORY,
        PAYMENT_REPOSITORY,
        PAYMENT_PROVIDER_GATEWAY,
      ],
    },
    {
      provide: GetOrderPaymentUseCase,
      useFactory: (
        orderRepo: OrderTrackingRepository,
        provider: PaymentProviderGateway,
      ) => new GetOrderPaymentUseCase(orderRepo, provider),
      inject: [ORDER_TRACKING_REPOSITORY, PAYMENT_PROVIDER_GATEWAY],
    },
    {
      provide: GetUserOrdersUseCase,
      useFactory: (orderRepo: OrderTrackingRepository) =>
        new GetUserOrdersUseCase(orderRepo),
      inject: [ORDER_TRACKING_REPOSITORY],
    },
    {
      provide: GetOrderTrackingUseCase,
      useFactory: (orderRepo: OrderTrackingRepository) =>
        new GetOrderTrackingUseCase(orderRepo),
      inject: [ORDER_TRACKING_REPOSITORY],
    },
    {
      provide: UpdateOrderStatusUseCase,
      useFactory: (orderRepo: OrderTrackingRepository) =>
        new UpdateOrderStatusUseCase(orderRepo),
      inject: [ORDER_TRACKING_REPOSITORY],
    },
  ],
})
export class PaymentTrackingModule {}
