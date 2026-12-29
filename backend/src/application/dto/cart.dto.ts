import type { ShoppingCart } from '../../domain/entities/shopping-cart.entity.js';

export interface CartItemResponseDto {
  id: number;
  cartId: number;
  productId: number;
  productName: string;
  image: string | null;
  unitPrice: number;
  availableQuantity: number;
  quantity: number;
  lineTotal: number;
  merchantId: number;
  merchantName: string;
  hasStockIssue: boolean;
}

export interface MerchantCartGroupResponseDto {
  merchantId: number;
  merchantName: string;
  subtotal: number;
  items: CartItemResponseDto[];
}

export interface CartResponseDto {
  id: number;
  customerId: number;
  createdDate: string;
  totalItems: number;
  totalAmount: number;
  hasStockIssues: boolean;
  items: CartItemResponseDto[];
  merchantGroups: MerchantCartGroupResponseDto[];
}

export function toCartResponseDto(cart: ShoppingCart): CartResponseDto {
  const items: CartItemResponseDto[] = cart.items.map((item) => ({
    id: item.id,
    cartId: item.cartId,
    productId: item.productId,
    productName: item.product.productName,
    image: item.product.image,
    unitPrice: item.product.price,
    availableQuantity: item.product.availableQuantity,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
    merchantId: item.product.merchantId,
    merchantName: item.product.merchantName ?? `تاجر #${item.product.merchantId}`,
    hasStockIssue: item.hasStockIssue,
  }));

  const merchantGroups: MerchantCartGroupResponseDto[] = cart.groupByMerchant().map((group) => ({
    merchantId: group.merchantId,
    merchantName: group.merchantName,
    subtotal: group.subtotal,
    items: group.items.map((item) => ({
      id: item.id,
      cartId: item.cartId,
      productId: item.productId,
      productName: item.product.productName,
      image: item.product.image,
      unitPrice: item.product.price,
      availableQuantity: item.product.availableQuantity,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      merchantId: item.product.merchantId,
      merchantName: group.merchantName,
      hasStockIssue: item.hasStockIssue,
    })),
  }));

  return {
    id: cart.id,
    customerId: cart.customerId,
    createdDate: cart.createdDate.toISOString(),
    totalItems: cart.totalItems,
    totalAmount: cart.totalAmount,
    hasStockIssues: items.some((i) => i.hasStockIssue),
    items,
    merchantGroups,
  };
}
