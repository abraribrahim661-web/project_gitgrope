import { ValidationDomainException } from '../exceptions/domain.exception.js';
import type { Product } from './product.entity.js';

export interface CartItemProps {
  id: number;
  cartId: number;
  productId: number;
  quantity: number;
  product: Product;
}

export class CartItem {
  constructor(private readonly props: CartItemProps) {
    if (!Number.isInteger(props.quantity) || props.quantity <= 0) {
      throw new ValidationDomainException('يجب أن تكون كمية المنتج أكبر من صفر.');
    }
  }

  get id(): number {
    return this.props.id;
  }

  get cartId(): number {
    return this.props.cartId;
  }

  get productId(): number {
    return this.props.productId;
  }

  get quantity(): number {
    return this.props.quantity;
  }

  get product(): Product {
    return this.props.product;
  }

  get lineTotal(): number {
    return Number((this.props.quantity * this.props.product.price).toFixed(2));
  }

  get hasStockIssue(): boolean {
    return this.props.quantity > this.props.product.availableQuantity;
  }
}
