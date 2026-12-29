import {
  EntityNotFoundException,
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception.js';
import { toCartResponseDto, type CartResponseDto } from '../../dto/cart.dto.js';
import type { CartRepository } from '../../interfaces/cart.repository.interface.js';
import type { ProductRepository } from '../../interfaces/product.repository.interface.js';

export interface UpdateCartItemQuantityInput {
  customerId: number;
  cartItemId: number;
  quantity: number;
}

export class UpdateCartItemQuantityUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  async execute(input: UpdateCartItemQuantityInput): Promise<CartResponseDto> {
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      throw new ValidationDomainException('يجب أن تكون الكمية رقماً صحيحاً أكبر من صفر.');
    }

    const ownership = await this.cartRepository.findItemOwnership(input.cartItemId);
    if (!ownership) {
      throw new EntityNotFoundException('العنصر غير موجود في سلة المشتريات.');
    }
    if (ownership.customerId !== input.customerId) {
      throw new ForbiddenDomainException('لا يمكنك تعديل سلة مشتريات عميل آخر.');
    }

    const product = await this.productRepository.findById(ownership.productId);
    if (!product) {
      throw new EntityNotFoundException('المنتج المرتبط بالعنصر لم يعد متوفراً.');
    }

    product.ensureStockAvailable(input.quantity);

    await this.cartRepository.updateItemQuantity(input.cartItemId, input.quantity);
    const updatedCart = await this.cartRepository.getOrCreateByCustomerId(input.customerId);
    return toCartResponseDto(updatedCart);
  }
}
