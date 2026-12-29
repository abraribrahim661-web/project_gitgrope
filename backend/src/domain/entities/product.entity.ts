import { InsufficientStockException, ValidationDomainException } from '../exceptions/domain.exception.js';

export interface ProductProps {
  id: number;
  merchantId: number;
  merchantName?: string;
  categoryId: number;
  categoryName?: string;
  productName: string;
  image: string | null;
  price: number;
  availableQuantity: number;
}

export class Product {
  constructor(private readonly props: ProductProps) {
    if (props.price < 0) {
      throw new ValidationDomainException('سعر المنتج لا يمكن أن يكون سالباً.');
    }
    if (props.availableQuantity < 0) {
      throw new ValidationDomainException('الكمية المتاحة لا يمكن أن تكون سالبة.');
    }
  }

  get id(): number {
    return this.props.id;
  }

  get merchantId(): number {
    return this.props.merchantId;
  }

  get merchantName(): string | undefined {
    return this.props.merchantName;
  }

  get categoryId(): number {
    return this.props.categoryId;
  }

  get categoryName(): string | undefined {
    return this.props.categoryName;
  }

  get productName(): string {
    return this.props.productName;
  }

  get image(): string | null {
    return this.props.image;
  }

  get price(): number {
    return this.props.price;
  }

  get availableQuantity(): number {
    return this.props.availableQuantity;
  }

  ensureStockAvailable(requestedQuantity: number): void {
    if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) {
      throw new ValidationDomainException('يجب أن تكون الكمية رقماً صحيحاً أكبر من صفر.');
    }
    if (requestedQuantity > this.props.availableQuantity) {
      throw new InsufficientStockException(
        this.props.productName,
        this.props.availableQuantity,
        requestedQuantity,
      );
    }
  }
}
