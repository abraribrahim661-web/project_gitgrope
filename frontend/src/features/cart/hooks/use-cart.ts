import { useCallback, useEffect, useState } from 'react';
import type { ActiveUser } from '../../../services/api/http-client';
import {
  addCartItem,
  clearCartApi,
  fetchCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/cart-api';
import type { CartDto } from '../types/cart.types';

export function useCart(user: ActiveUser | null) {
  const [cart, setCart] = useState<CartDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    if (!user || user.role !== 'CUSTOMER') {
      setCart(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCart();
      setCart(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل سلة المشتريات.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const addItem = useCallback(async (productId: number, quantity: number) => {
    const updated = await addCartItem(productId, quantity);
    setCart(updated);
    return updated;
  }, []);

  const updateQuantity = useCallback(async (cartItemId: number, quantity: number) => {
    const updated = await updateCartItemQuantity(cartItemId, quantity);
    setCart(updated);
    return updated;
  }, []);

  const removeItem = useCallback(async (cartItemId: number) => {
    const updated = await removeCartItem(cartItemId);
    setCart(updated);
    return updated;
  }, []);

  const clearCart = useCallback(async () => {
    const updated = await clearCartApi();
    setCart(updated);
    return updated;
  }, []);

  return {
    cart,
    loading,
    error,
    loadCart,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    setCart,
  };
}
