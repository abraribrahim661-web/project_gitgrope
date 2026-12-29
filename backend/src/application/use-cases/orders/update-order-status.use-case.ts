import { AccountType } from '../../../domain/enums/account-type.enum.js';
import { OrderStatus } from '../../../domain/enums/order-status.enum.js';
import {
  EntityNotFoundException,
  ForbiddenDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';
import { buildOrderStatusChangedMessage } from '../../services/order-notification.service.js';

export interface UpdateOrderStatusInput {
  orderId: number;
  actorId: number;
  userRole: AccountType;
  status: OrderStatus;
}

export class UpdateOrderStatusUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: UpdateOrderStatusInput): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
    }

    const canUpdate =
      input.userRole === AccountType.ADMIN ||
      order.merchantId === input.actorId ||
      (input.userRole === AccountType.DELIVERY_PERSON &&
        (input.status === OrderStatus.OUT_FOR_DELIVERY || input.status === OrderStatus.DELIVERED));

    if (!canUpdate) {
      throw new ForbiddenDomainException('ليس لديك صلاحية تحديث حالة هذا الطلب.');
    }

    const previousStatus = order.orderStatus;
    order.updateStatus(input.status);

    const shouldRestoreStock =
      input.status === OrderStatus.CANCELLED &&
      (previousStatus === OrderStatus.ACCEPTED || previousStatus === OrderStatus.PREPARING);

    const updated = await this.orderRepository.updateOrderStatus({
      orderId: order.id,
      status: input.status,
      restoreStock: shouldRestoreStock,
      notificationMessage: buildOrderStatusChangedMessage(order.id, input.status),
    });
    return toOrderResponseDto(updated);
  }
}
