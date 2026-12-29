import {
  EntityNotFoundException,
  ForbiddenDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toCartResponseDto, type CartResponseDto } from '../../dto/cart.dto.js';
import type { CartRepository } from '../../interfaces/cart.repository.interface.js';

export interface RemoveCartItemInput {
  customerId: number;
  cartItemId: number;
}

export class RemoveCartItemUseCase {
  constructor(private readonly cartRepository: CartRepository) {}

  async execute(input: RemoveCartItemInput): Promise<CartResponseDto> {
    const ownership = await this.cartRepository.findItemOwnership(input.cartItemId);
    if (!ownership) {
      throw new EntityNotFoundException('العنصر غير موجود في سلة المشتريات.');
    }
    if (ownership.customerId !== input.customerId) {
      throw new ForbiddenDomainException('لا يمكنك حذف عنصر من سلة مشتريات عميل آخر.');
    }

    await this.cartRepository.removeItem(input.cartItemId);
    const updatedCart = await this.cartRepository.getOrCreateByCustomerId(input.customerId);
    return toCartResponseDto(updatedCart);
  }
}
