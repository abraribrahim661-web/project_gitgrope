import type { ShoppingCart } from '../../domain/entities/shopping-cart.entity.js';

export const CART_REPOSITORY = Symbol('CART_REPOSITORY');

export interface CartRepository {
  getOrCreateByCustomerId(customerId: number): Promise<ShoppingCart>;
  upsertItem(cartId: number, productId: number, quantity: number): Promise<ShoppingCart>;
  findItemOwnership(cartItemId: number): Promise<{ id: number; cartId: number; customerId: number; productId: number; quantity: number } | null>;
  updateItemQuantity(cartItemId: number, quantity: number): Promise<void>;
  removeItem(cartItemId: number): Promise<void>;
  clearCart(cartId: number): Promise<void>;
}
