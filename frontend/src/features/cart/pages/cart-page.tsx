import { AlertTriangle, LogIn, ShoppingBasket, Store, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ActiveUser } from '../../../services/api/http-client';
import { formatCurrency } from '../../../utils/format';
import { CartItemRow } from '../components/cart-item-row';
import { CheckoutPanel } from '../components/checkout-panel';
import type { CartDto } from '../types/cart.types';
import type { CheckoutFormState } from '../validation/checkout.validation';

interface CartPageProps {
  user: ActiveUser | null;
  cart: CartDto | null;
  loading: boolean;
  error: string | null;
  onUpdateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  onRemoveItem: (cartItemId: number) => Promise<void>;
  onClearCart: () => Promise<void>;
  onCreateOrder: (payload: {
    addressId?: number;
    addressDetails?: string;
    contactPhone?: string;
    paymentMethod: CheckoutFormState['paymentMethod'];
  }) => Promise<void>;
  onBrowseProducts: () => void;
  onRequestLogin: () => void;
}

export function CartPage({
  user,
  cart,
  loading,
  error,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCreateOrder,
  onBrowseProducts,
  onRequestLogin,
}: CartPageProps) {
  const [busy, setBusy] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  if (!user) {
    return (
      <div className="card empty-state commerce-screen cart-screen">
        <ShoppingBasket size={46} />
        <h3>سجّل دخولك للوصول إلى سلة المشتريات</h3>
        <p>سلة المشتريات وإرسال الطلبات محمية وتتطلب تسجيل الدخول بحساب عميل.</p>
        <button type="button" className="btn btn-primary" onClick={onRequestLogin}>
          <LogIn size={17} />
          <span>تسجيل الدخول / إنشاء حساب</span>
        </button>
      </div>
    );
  }

  if (user.role !== 'CUSTOMER') {
    return (
      <div className="card empty-state commerce-screen cart-screen">
        <ShoppingBasket size={44} />
        <h3>سلة المشتريات مخصصة للعملاء</h3>
        <p>أنت مسجل حالياً بحساب {user.accountTypeLabel}. لإرسال طلب شراء، يرجى الدخول بحساب عميل.</p>
      </div>
    );
  }

  async function runBusy(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckout(payload: {
    addressId?: number;
    addressDetails?: string;
    contactPhone?: string;
    paymentMethod: CheckoutFormState['paymentMethod'];
  }) {
    setSubmittingOrder(true);
    try {
      await onCreateOrder(payload);
    } finally {
      setSubmittingOrder(false);
    }
  }

  return (
    <section className="commerce-screen cart-screen">
      <div className="page-header">
        <div>
          <div className="cart-page-title">
            <h2 className="page-title">سلة المشتريات</h2>
            {cart && cart.items.length > 0 && (
              <span className="cart-count-badge">{cart.totalItems} منتجات</span>
            )}
          </div>
          <p className="page-desc">راجع المنتجات والكميات والإجمالي المحسوب تلقائياً ثم أتمم الطلب.</p>
        </div>

        {cart && cart.items.length > 0 && (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            disabled={busy || submittingOrder}
            onClick={() => void runBusy(onClearCart)}
          >
            <Trash2 size={15} />
            <span>إفراغ السلة</span>
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && !cart ? (
        <div className="card empty-state">
          <p>جاري تحميل سلة المشتريات...</p>
        </div>
      ) : !cart || cart.items.length === 0 ? (
        <div className="card empty-state">
          <ShoppingBasket size={46} />
          <h3>سلة المشتريات فارغة</h3>
          <p>تصفح المنتجات الغذائية والمنزلية وأضف ما تحتاجه إلى السلة.</p>
          <button type="button" className="btn btn-primary" onClick={onBrowseProducts}>
            تصفح المنتجات الآن
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          <div>
            {cart.hasStockIssues && (
              <div className="alert alert-warning">
                <AlertTriangle size={18} />
                <span>بعض المنتجات في سلتك تجاوزت الكمية المتاحة لدى التاجر. يرجى تعديل الكميات قبل إرسال الطلب.</span>
              </div>
            )}

            {cart.merchantGroups.map((group) => (
              <div key={group.merchantId} className="card merchant-group">
                <div className="merchant-group-header">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Store size={17} color="var(--primary)" />
                    {group.merchantName}
                  </span>
                  <span style={{ color: 'var(--primary)' }}>
                    مجموع التاجر: {formatCurrency(group.subtotal)}
                  </span>
                </div>

                {group.items.map((item) => (
                  <CartItemRow
                    key={item.id}
                    item={item}
                    busy={busy || submittingOrder}
                    onUpdateQuantity={(id, qty) => runBusy(() => onUpdateQuantity(id, qty))}
                    onRemove={(id) => runBusy(() => onRemoveItem(id))}
                  />
                ))}
              </div>
            ))}
          </div>

          <CheckoutPanel
            user={user}
            cart={cart}
            submitting={submittingOrder}
            onSubmitOrder={handleCheckout}
          />
        </div>
      )}
    </section>
  );
}
