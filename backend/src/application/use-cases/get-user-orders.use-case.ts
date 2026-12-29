import { AccountType } from '../../domain/enums/account-type.enum';
import {
  ALLOWED_STATUS_TRANSITIONS,
  ORDER_STATUS_REQUIRING_VERIFIED_PAYMENT,
  OrderStatus,
} from '../../domain/enums/order-status.enum';
import { OrderTracking } from '../../domain/entities/order-tracking.entity';
import {
  OrderTrackingViewDto,
  toOrderTrackingView,
} from '../dto/payment-tracking.dto';
import { OrderTrackingRepository } from '../interfaces/order-tracking-repository.interface';

export function computeAllowedNextStatuses(
  order: OrderTracking,
  actorRole: AccountType,
): OrderStatus[] {
  if (order.isTerminal()) {
    return [];
  }

  if (actorRole === AccountType.CUSTOMER) {
    return order.canCustomerCancel() ? [OrderStatus.CANCELLED] : [];
  }

  const base = ALLOWED_STATUS_TRANSITIONS[order.orderStatus];
  return base.filter((nextStatus) => {
    if (
      ORDER_STATUS_REQUIRING_VERIFIED_PAYMENT.has(nextStatus) &&
      !order.isPaid()
    ) {
      return false;
    }

    if (actorRole === AccountType.ADMIN) {
      return true;
    }

    if (actorRole === AccountType.MERCHANT) {
      return (
        nextStatus === OrderStatus.ACCEPTED ||
        nextStatus === OrderStatus.PREPARING ||
        nextStatus === OrderStatus.OUT_FOR_DELIVERY ||
        nextStatus === OrderStatus.CANCELLED
      );
    }

    if (actorRole === AccountType.DELIVERY_PERSON) {
      return (
        nextStatus === OrderStatus.OUT_FOR_DELIVERY ||
        nextStatus === OrderStatus.DELIVERED
      );
    }

    return false;
  });
}

export class GetUserOrdersUseCase {
  constructor(private readonly orderRepository: OrderTrackingRepository) {}

  async execute(
    actorId: number,
    actorRole: AccountType,
    statusFilter?: OrderStatus,
  ): Promise<OrderTrackingViewDto[]> {
    const orders = await this.orderRepository.findForAccount(
      actorId,
      actorRole,
      statusFilter,
    );

    return orders.map((order) =>
      toOrderTrackingView(order, computeAllowedNextStatuses(order, actorRole)),
    );
  }
}
