import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';

export class GetMerchantOrdersUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(merchantId: number): Promise<OrderResponseDto[]> {
    const orders = await this.orderRepository.findByMerchantId(merchantId);
    return orders.map(toOrderResponseDto);
  }
}
