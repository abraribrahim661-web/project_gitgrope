import { AccountType } from '../../domain/enums/account-type.enum';
import { ORDER_STATUS_LABELS_AR } from '../../domain/enums/order-status.enum';
import { PAYMENT_STATUS_LABELS_AR } from '../../domain/enums/payment-status.enum';
import {
  OrderNotFoundException,
  PaymentAccessDeniedException,
} from '../../domain/exceptions/payment-tracking.exceptions';
import {
  OrderPaymentSummaryDto,
  toPaymentView,
} from '../dto/payment-tracking.dto';
import { OrderTrackingRepository } from '../interfaces/order-tracking-repository.interface';
import { PaymentProviderGateway } from '../interfaces/payment-provider.interface';

export class GetOrderPaymentUseCase {
  constructor(
    private readonly orderRepository: OrderTrackingRepository,
    private readonly paymentProvider: PaymentProviderGateway,
  ) {}

  async execute(
    orderId: number,
    actorId: number,
    actorRole: AccountType,
  ): Promise<OrderPaymentSummaryDto> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new OrderNotFoundException();
    }

    const canAccess =
      actorRole === AccountType.ADMIN ||
      order.customerId === actorId ||
      order.merchantId === actorId ||
      order.deliveryPersonId === actorId;

    if (!canAccess) {
      throw new PaymentAccessDeniedException();
    }

    const latestPayment = order.latestPayment;
    const sortedAttempts = [...order.payments].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderTotal: order.orderTotal,
      deliveryFee: order.deliveryFee,
      district: order.district,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      orderStatus: order.orderStatus,
      orderStatusLabelAr: ORDER_STATUS_LABELS_AR[order.orderStatus],
      paymentStatus: order.paymentStatus,
      paymentStatusLabelAr: PAYMENT_STATUS_LABELS_AR[order.paymentStatus],
      isPaid: order.isPaid(),
      isSandboxProvider: this.paymentProvider.isSandbox,
      latestPayment: latestPayment ? toPaymentView(latestPayment) : null,
      attempts: sortedAttempts.map(toPaymentView),
    };
  }
}
