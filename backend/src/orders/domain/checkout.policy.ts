import { centsToMoneyString, calculateTotalCents } from './money.policy';

export interface CheckoutItem {
  productId: number;
  quantity: number;
  product: {
    name: string;
    merchantId: number;
    isActive: boolean;
    availableQuantity: number;
    price: { toString(): string };
  };
}

export class CheckoutPolicyError extends Error {}

export function validateCheckoutItems(items: readonly CheckoutItem[]): void {
  for (const item of items) {
    if (!item.product.isActive) {
      throw new CheckoutPolicyError(`المنتج ${item.product.name} غير متاح`);
    }
    if (item.quantity < 1 || item.quantity > item.product.availableQuantity) {
      throw new CheckoutPolicyError(`الكمية المطلوبة من ${item.product.name} غير متوفرة`);
    }
  }
}

export function groupCheckoutItemsByMerchant<T extends CheckoutItem>(
  items: readonly T[],
): Map<number, T[]> {
  const grouped = new Map<number, T[]>();
  for (const item of items) {
    const merchantItems = grouped.get(item.product.merchantId) ?? [];
    merchantItems.push(item);
    grouped.set(item.product.merchantId, merchantItems);
  }
  return grouped;
}

export function calculateCheckoutTotal(items: readonly CheckoutItem[]): string {
  return centsToMoneyString(
    calculateTotalCents(
      items.map((item) => ({
        price: item.product.price,
        quantity: item.quantity,
      })),
    ),
  );
}
