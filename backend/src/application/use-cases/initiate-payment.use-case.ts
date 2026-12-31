import { randomBytes } from 'crypto';
import { AccountType } from '../../domain/enums/account-type.enum';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import {
  DuplicateTransactionRefException,
  OrderCancelledException,
  OrderNotFoundException,
  PaymentAccessDeniedException,
  PaymentAlreadyCompletedException,
} from '../../domain/exceptions/payment-tracking.exceptions';
import { normalizePhone } from '../../domain/utils/identifier-normalizer';
import { PaymentViewDto, toPaymentView } from '../dto/payment-tracking.dto';
import { OrderTrackingRepository } from '../interfaces/order-tracking-repository.interface';
import { PaymentProviderGateway } from '../interfaces/payment-provider.interface';
import { PaymentRepository } from '../interfaces/payment-repository.interface';

export interface InitiatePaymentInput {
  orderId: number;
  paymentMethod: PaymentMethod;
  walletPhone: string;
  transactionRef?: string;
  actorId: number;
  actorRole: AccountType;
}

export class InitiatePaymentUseCase {
  constructor(
    private readonly orderRepository: OrderTrackingRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentProvider: PaymentProviderGateway,
  ) {}

  async execute(input: InitiatePaymentInput): Promise<PaymentViewDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new OrderNotFoundException();
    }

    if (
      input.actorRole !== AccountType.ADMIN &&
      order.customerId !== input.actorId
    ) {
      throw new PaymentAccessDeniedException();
    }

    if (order.isPaid()) {
      throw new PaymentAlreadyCompletedException();
    }

    if (order.isTerminal()) {
      throw new OrderCancelledException();
    }

    const walletPhone = normalizePhone(input.walletPhone);
    const customRef = input.transactionRef?.trim();
    const transactionRef =
      customRef ||
      `JEP-${order.id}-${randomBytes(4).toString('hex').toUpperCase()}`;

    if (customRef) {
      const existingPayment =
        await this.paymentRepository.findByTransactionRef(customRef);
      if (existingPayment) {
        throw new DuplicateTransactionRefException();
      }
    }

    // Always use the server-stored order total; never trust a client-submitted amount.
    const providerResult = await this.paymentProvider.initiatePayment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      amount: order.orderTotal,
      paymentMethod: input.paymentMethod,
      walletPhone,
      transactionRef,
    });

    const payment = await this.paymentRepository.create({
      orderId: order.id,
      amount: order.orderTotal,
      paymentMethod: input.paymentMethod,
      walletPhone,
      transactionRef: providerResult.transactionRef,
      paymentStatus: PaymentStatus.PENDING,
      providerMessage: providerResult.message,
    });

    return toPaymentView(payment);
  }
}
