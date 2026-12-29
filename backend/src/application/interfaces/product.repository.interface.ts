import type { Product } from '../../domain/entities/product.entity.js';

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

export interface ProductFilter {
  search?: string;
  categoryId?: number;
  merchantId?: number;
}

export interface ProductRepository {
  findById(productId: number): Promise<Product | null>;
  findAll(filter?: ProductFilter): Promise<Product[]>;
}
