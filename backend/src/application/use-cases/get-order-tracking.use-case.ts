import { AccountType } from '../../domain/enums/account-type.enum';
import {
  OrderNotFoundException,
  PaymentAccessDeniedException,
} from '../../domain/exceptions/payment-tracking.exceptions';
import {
  OrderTrackingViewDto,
  toOrderTrackingView,
} from '../dto/payment-tracking.dto';
import { OrderTrackingRepository } from '../interfaces/order-tracking-repository.interface';
import { computeAllowedNextStatuses } from './get-user-orders.use-case';

export class GetOrderTrackingUseCase {
  constructor(private readonly orderRepository: OrderTrackingRepository) {}

  async execute(
    orderId: number,
    actorId: number,
    actorRole: AccountType,
  ): Promise<OrderTrackingViewDto> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new OrderNotFoundException();
    }

    const canView =
      actorRole === AccountType.ADMIN ||
      order.customerId === actorId ||
      order.merchantId === actorId ||
      order.deliveryPersonId === actorId;

    if (!canView) {
      throw new PaymentAccessDeniedException();
    }

    return toOrderTrackingView(order, computeAllowedNextStatuses(order, actorRole));
  }
}
