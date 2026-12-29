export interface ProductDto {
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
