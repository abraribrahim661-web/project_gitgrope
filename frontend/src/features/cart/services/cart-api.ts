import { apiRequest } from '../../../services/api/http-client';
import type { AddressDto, CartDto } from '../types/cart.types';

export function fetchCart(): Promise<CartDto> {
  return apiRequest<CartDto>('/cart');
}

export function addCartItem(productId: number, quantity: number): Promise<CartDto> {
  return apiRequest<CartDto>('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });
}

export function updateCartItemQuantity(
  cartItemId: number,
  quantity: number,
): Promise<CartDto> {
  return apiRequest<CartDto>(`/cart/items/${cartItemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export function removeCartItem(cartItemId: number): Promise<CartDto> {
  return apiRequest<CartDto>(`/cart/items/${cartItemId}`, { method: 'DELETE' });
}

export function clearCartApi(): Promise<CartDto> {
  return apiRequest<CartDto>('/cart', { method: 'DELETE' });
}

export function fetchAddresses(): Promise<AddressDto[]> {
  return apiRequest<AddressDto[]>('/addresses');
}
