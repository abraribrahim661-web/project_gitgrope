import { AlertTriangle, Minus, Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../../utils/format';
import type { CartItemDto } from '../types/cart.types';

interface CartItemRowProps {
  item: CartItemDto;
  busy: boolean;
  onUpdateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  onRemove: (cartItemId: number) => Promise<void>;
}

export function CartItemRow({ item, busy, onUpdateQuantity, onRemove }: CartItemRowProps) {
  return (
    <div className={`cart-item-row commerce-cart-item ${item.hasStockIssue ? 'has-stock-issue' : ''}`}>
      {item.image ? (
        <img src={item.image} alt={item.productName} className="cart-item-img" />
      ) : (
        <div className="cart-item-img" />
      )}

      <div className="cart-item-info">
        <h4>{item.productName}</h4>
        <div className="cart-item-sub">
          <span>سعر الوحدة: {formatCurrency(item.unitPrice)}</span>
          <span>المتاح: {item.availableQuantity}</span>
        </div>
        {item.hasStockIssue && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 700, marginTop: 4 }}>
            <AlertTriangle size={14} />
            <span>الكمية المطلوبة أكبر من المتاح حالياً. يرجى تعديلها أو حذف المنتج.</span>
          </div>
        )}
      </div>

      <div className="cart-item-controls">
        <div className="qty-control">
          <button
            type="button"
            className="qty-btn"
            disabled={busy || item.quantity <= 1}
            onClick={() => void onUpdateQuantity(item.id, item.quantity - 1)}
            aria-label="إنقاص الكمية"
          >
            <Minus size={14} />
          </button>
          <span className="qty-val">{item.quantity}</span>
          <button
            type="button"
            className="qty-btn"
            disabled={busy || item.quantity >= item.availableQuantity}
            onClick={() => void onUpdateQuantity(item.id, item.quantity + 1)}
            aria-label="زيادة الكمية"
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="cart-line-total">{formatCurrency(item.lineTotal)}</div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--danger)' }}
          disabled={busy}
          onClick={() => void onRemove(item.id)}
          aria-label="حذف المنتج من السلة"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
