import { toOrderResponseDto, type OrderResponseDto } from '../../dto/order.dto.js';
import type { OrderRepository } from '../../interfaces/order.repository.interface.js';

export class GetCustomerOrdersUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(customerId: number): Promise<OrderResponseDto[]> {
    const orders = await this.orderRepository.findByCustomerId(customerId);
    return orders.map(toOrderResponseDto);
  }
}
