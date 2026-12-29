import { Minus, Plus, ShoppingBasket, Store } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency } from '../../../utils/format';
import type { ProductDto } from '../types/product.types';

interface ProductCardProps {
  product: ProductDto;
  onAddToCart: (productId: number, quantity: number) => Promise<void>;
  disabled?: boolean;
}

export function ProductCard({ product, onAddToCart, disabled }: ProductCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const outOfStock = product.availableQuantity <= 0;

  async function handleAdd() {
    setSubmitting(true);
    try {
      await onAddToCart(product.id, quantity);
      setQuantity(1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="card product-card">
      <div className="product-image-wrap">
        {product.image ? (
          <img
            src={product.image}
            alt={product.productName}
            className="product-image"
            loading="lazy"
          />
        ) : null}
        <span className="product-category-pill">{product.categoryName}</span>
      </div>

      <div className="product-body">
        <h3 className="product-name">{product.productName}</h3>

        <div className="product-meta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Store size={14} />
            {product.merchantName}
          </span>
          <span style={{ color: outOfStock ? 'var(--danger)' : 'var(--text-muted)', fontWeight: outOfStock ? 700 : 500 }}>
            {outOfStock ? 'غير متوفر' : `المتاح: ${product.availableQuantity}`}
          </span>
        </div>

        <div className="product-price">{formatCurrency(product.price)}</div>

        <div className="product-actions">
          <div className="qty-control" aria-label="اختيار الكمية">
            <button
              type="button"
              className="qty-btn"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={outOfStock || quantity <= 1 || submitting}
              aria-label="إنقاص الكمية"
            >
              <Minus size={15} />
            </button>
            <span className="qty-val">{quantity}</span>
            <button
              type="button"
              className="qty-btn"
              onClick={() => setQuantity((q) => Math.min(product.availableQuantity, q + 1))}
              disabled={outOfStock || quantity >= product.availableQuantity || submitting}
              aria-label="زيادة الكمية"
            >
              <Plus size={15} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
            onClick={handleAdd}
            disabled={outOfStock || submitting || disabled}
          >
            <ShoppingBasket size={16} />
            <span>{submitting ? 'جاري الإضافة...' : 'أضف للسلة'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
