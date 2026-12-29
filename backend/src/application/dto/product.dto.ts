import type { Product } from '../../domain/entities/product.entity.js';

export interface ProductResponseDto {
  id: number;
  merchantId: number;
  merchantName: string;
  categoryId: number;
  categoryName: string;
  productName: string;
  image: string | null;
  price: number;
  availableQuantity: number;
}

export function toProductResponseDto(product: Product): ProductResponseDto {
  return {
    id: product.id,
    merchantId: product.merchantId,
    merchantName: product.merchantName ?? `تاجر #${product.merchantId}`,
    categoryId: product.categoryId,
    categoryName: product.categoryName ?? '',
    productName: product.productName,
    image: product.image,
    price: product.price,
    availableQuantity: product.availableQuantity,
  };
}
