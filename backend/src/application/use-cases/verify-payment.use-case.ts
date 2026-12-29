import { AccountType } from '../../domain/enums/account-type.enum';
import {
  OrderNotFoundException,
  PaymentAccessDeniedException,
  PaymentNotFoundException,
} from '../../domain/exceptions/payment-tracking.exceptions';
import { PaymentViewDto, toPaymentView } from '../dto/payment-tracking.dto';
import { OrderTrackingRepository } from '../interfaces/order-tracking-repository.interface';
import { PaymentProviderGateway } from '../interfaces/payment-provider.interface';
import { PaymentRepository } from '../interfaces/payment-repository.interface';

export interface VerifyPaymentInput {
  transactionRef: string;
  actorId: number;
  actorRole: AccountType;
}

export class VerifyPaymentUseCase {
  constructor(
    private readonly orderRepository: OrderTrackingRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentProvider: PaymentProviderGateway,
  ) {}

  async execute(input: VerifyPaymentInput): Promise<PaymentViewDto> {
    const trimmedRef = input.transactionRef.trim();
    const payment = await this.paymentRepository.findByTransactionRef(trimmedRef);
    if (!payment) {
      throw new PaymentNotFoundException();
    }

    const order = await this.orderRepository.findById(payment.orderId);
    if (!order) {
      throw new OrderNotFoundException();
    }

    if (
      input.actorRole !== AccountType.ADMIN &&
      order.customerId !== input.actorId
    ) {
      throw new PaymentAccessDeniedException();
    }

    // Idempotent: once verified as SUCCESS, never overwrite or re-charge.
    if (payment.isVerifiedSuccess()) {
      return toPaymentView(payment);
    }

    // FR-09: Only the external payment provider response determines SUCCESS vs FAILED.
    const verification = await this.paymentProvider.verifyTransaction({
      transactionRef: payment.transactionRef,
      paymentMethod: payment.paymentMethod,
      walletPhone: payment.walletPhone,
      amount: payment.amount,
    });

    const updated = await this.paymentRepository.updateResult(payment.id, {
      paymentStatus: verification.status,
      providerMessage: verification.message,
      verifiedAt: verification.verifiedAt,
    });

    return toPaymentView(updated);
  }
}
