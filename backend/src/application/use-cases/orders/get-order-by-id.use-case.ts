import { AccountType } from '../../../domain/enums/account-type.enum.js';
import {
  EntityNotFoundException,
  ForbiddenDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';

export interface GetOrderByIdInput {
  orderId: number;
  userId: number;
  userRole: AccountType;
}

export class GetOrderByIdUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: GetOrderByIdInput): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      throw new EntityNotFoundException('الطلب المطلوب غير موجود.');
    }

    const isOwner = order.customerId === input.userId;
    const isMerchant = order.merchantId === input.userId;
    const isPrivileged =
      input.userRole === AccountType.ADMIN || input.userRole === AccountType.DELIVERY_PERSON;

    if (!isOwner && !isMerchant && !isPrivileged) {
      throw new ForbiddenDomainException('ليس لديك صلاحية عرض هذا الطلب.');
    }

    return toOrderResponseDto(order);
  }
}
