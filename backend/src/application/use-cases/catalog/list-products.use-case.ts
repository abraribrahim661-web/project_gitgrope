import { toProductResponseDto, type ProductResponseDto } from '../../dto/product.dto.js';
import type { ProductFilter, ProductRepository } from '../../interfaces/product.repository.interface.js';

export class ListProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(filter?: ProductFilter): Promise<ProductResponseDto[]> {
    const products = await this.productRepository.findAll(filter);
    return products.map(toProductResponseDto);
  }
}
