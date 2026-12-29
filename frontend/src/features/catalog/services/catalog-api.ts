import { apiRequest } from '../../../services/api/http-client';
import type { ProductDto } from '../types/product.types';

export function fetchProducts(search?: string): Promise<ProductDto[]> {
  const query = search && search.trim().length > 0
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<ProductDto[]>(`/products${query}`);
}
