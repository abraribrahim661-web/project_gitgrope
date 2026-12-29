import { AccountType } from '../../../domain/enums/account-type.enum.js';
import { OrderStatus } from '../../../domain/enums/order-status.enum.js';
import {
  EntityNotFoundException,
  ForbiddenDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';
import { buildOrderStatusChangedMessage } from '../../services/order-notification.service.js';

export interface CancelOrderInput {
  orderId: number;
  customerId: number;
  userRole: AccountType;
  reason?: string;
}

export class CancelOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: CancelOrderInput): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
    }

    if (input.userRole !== AccountType.ADMIN && order.customerId !== input.customerId) {
      throw new ForbiddenDomainException('لا يمكنك إلغاء طلب يخص عميلاً آخر.');
    }

    const previousStatus = order.orderStatus;
    if (previousStatus !== OrderStatus.PENDING_REVIEW) {
      throw new ForbiddenDomainException(
        'لا يمكن للعميل إلغاء الطلب بعد أن بدأ التاجر في قبوله أو تجهيزه.',
      );
    }

    order.cancel(input.reason ?? 'تم إلغاء الطلب بناءً على رغبة العميل');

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
