import { toCartResponseDto, type CartResponseDto } from '../../dto/cart.dto.js';
import type { CartRepository } from '../../interfaces/cart.repository.interface.js';

export class ClearCartUseCase {
  constructor(private readonly cartRepository: CartRepository) {}

  async execute(customerId: number): Promise<CartResponseDto> {
    const cart = await this.cartRepository.getOrCreateByCustomerId(customerId);
    await this.cartRepository.clearCart(cart.id);
    const updatedCart = await this.cartRepository.getOrCreateByCustomerId(customerId);
    return toCartResponseDto(updatedCart);
  }
}
