import { EntityNotFoundException, ValidationDomainException } from '../../../domain/exceptions/domain.exception.js';
import { toCartResponseDto, type CartResponseDto } from '../../dto/cart.dto.js';
import type { CartRepository } from '../../interfaces/cart.repository.interface.js';
import type { ProductRepository } from '../../interfaces/product.repository.interface.js';

export interface AddToCartInput {
  customerId: number;
  productId: number;
  quantity: number;
}

export class AddToCartUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  async execute(input: AddToCartInput): Promise<CartResponseDto> {
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      throw new ValidationDomainException('يجب أن تكون الكمية رقماً صحيحاً أكبر من صفر.');
    }

    const product = await this.productRepository.findById(input.productId);
    if (!product) {
      throw new EntityNotFoundException('المنتج المطلوب غير موجود.');
    }

    const cart = await this.cartRepository.getOrCreateByCustomerId(input.customerId);
    const existingItem = cart.items.find((item) => item.productId === input.productId);
    const newQuantity = (existingItem?.quantity ?? 0) + input.quantity;

    product.ensureStockAvailable(newQuantity);

    const updatedCart = await this.cartRepository.upsertItem(cart.id, product.id, newQuantity);
    return toCartResponseDto(updatedCart);
  }
}
