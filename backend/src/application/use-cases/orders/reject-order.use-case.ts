import { AccountType } from '../../../domain/enums/account-type.enum.js';
import { OrderStatus } from '../../../domain/enums/order-status.enum.js';
import {
  EntityNotFoundException,
  ForbiddenDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';
import { buildOrderStatusChangedMessage } from '../../services/order-notification.service.js';

export interface RejectOrderInput {
  orderId: number;
  merchantId: number;
  userRole: AccountType;
  reason: string;
}

export class RejectOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: RejectOrderInput): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
    }

    if (input.userRole !== AccountType.ADMIN && order.merchantId !== input.merchantId) {
      throw new ForbiddenDomainException('ليس لديك صلاحية رفض هذا الطلب.');
    }

    order.reject(input.reason);

    const updated = await this.orderRepository.updateOrderStatus({
      orderId: order.id,
      status: OrderStatus.CANCELLED,
      rejectionReason: order.rejectionReason,
      restoreStock: false,
      notificationMessage: buildOrderStatusChangedMessage(
        order.id,
        OrderStatus.CANCELLED,
        order.rejectionReason,
      ),
    });
    return toOrderResponseDto(updated);
  }
}
