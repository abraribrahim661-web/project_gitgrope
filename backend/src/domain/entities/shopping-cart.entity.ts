import { EmptyCartException } from '../exceptions/domain.exception.js';
import type { CartItem } from './cart-item.entity.js';

export interface ShoppingCartProps {
  id: number;
  customerId: number;
  createdDate: Date;
  items: CartItem[];
}

export interface MerchantCartGroup {
  merchantId: number;
  merchantName: string;
  items: CartItem[];
  subtotal: number;
}

export class ShoppingCart {
  constructor(private readonly props: ShoppingCartProps) {}

  get id(): number {
    return this.props.id;
  }

  get customerId(): number {
    return this.props.customerId;
  }

  get createdDate(): Date {
    return this.props.createdDate;
  }

  get items(): CartItem[] {
    return [...this.props.items];
  }

  get totalAmount(): number {
    const sum = this.props.items.reduce((acc, item) => acc + item.lineTotal, 0);
    return Number(sum.toFixed(2));
  }

  get totalItems(): number {
    return this.props.items.reduce((acc, item) => acc + item.quantity, 0);
  }

  isEmpty(): boolean {
    return this.props.items.length === 0;
  }

  ensureNotEmpty(): void {
    if (this.isEmpty()) {
      throw new EmptyCartException();
    }
  }

  /**
   * Groups basket items by merchant so each generated CUSTOMER_ORDER
   * strictly references a single Merchant_ID as defined in 02-ERD.md.
   */
  groupByMerchant(): MerchantCartGroup[] {
    const groups = new Map<number, MerchantCartGroup>();
    for (const item of this.props.items) {
      const merchantId = item.product.merchantId;
      const existing = groups.get(merchantId);
      if (existing) {
        existing.items.push(item);
        existing.subtotal = Number((existing.subtotal + item.lineTotal).toFixed(2));
      } else {
        groups.set(merchantId, {
          merchantId,
          merchantName: item.product.merchantName ?? `تاجر #${merchantId}`,
          items: [item],
          subtotal: item.lineTotal,
        });
      }
    }
    return Array.from(groups.values());
  }
}
