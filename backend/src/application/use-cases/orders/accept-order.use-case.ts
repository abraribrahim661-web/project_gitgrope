import { AccountType } from '../../../domain/enums/account-type.enum.js';
import { OrderStatus } from '../../../domain/enums/order-status.enum.js';
import {
  EntityNotFoundException,
  ForbiddenDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';
import { buildOrderStatusChangedMessage } from '../../services/order-notification.service.js';

export interface AcceptOrderInput {
  orderId: number;
  merchantId: number;
  userRole: AccountType;
}

export class AcceptOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: AcceptOrderInput): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
    }

    if (input.userRole !== AccountType.ADMIN && order.merchantId !== input.merchantId) {
      throw new ForbiddenDomainException('ليس لديك صلاحية قبول هذا الطلب.');
    }

    order.accept();

    const updated = await this.orderRepository.acceptOrderAndReserveStock(
      order.id,
      buildOrderStatusChangedMessage(order.id, OrderStatus.ACCEPTED),
    );
    return toOrderResponseDto(updated);
  }
}
