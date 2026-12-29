export interface CartItemDto {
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

export interface MerchantCartGroupDto {
  merchantId: number;
  merchantName: string;
  subtotal: number;
  items: CartItemDto[];
}

export interface CartDto {
  id: number;
  customerId: number;
  createdDate: string;
  totalItems: number;
  totalAmount: number;
  hasStockIssues: boolean;
  items: CartItemDto[];
  merchantGroups: MerchantCartGroupDto[];
}

export interface AddressDto {
  id: number;
  customerId: number;
  addressDetails: string;
  createdDate: string;
}
