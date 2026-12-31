import { Link } from 'react-router-dom';
import { formatYemeniRial } from '../../payments/validation/payment-validation';
import type { OrderTrackingView } from '../types/order-tracking.types';
import { PaymentStatusBadge } from './order-status-badge';

interface OrderItemsCardProps {
  order: OrderTrackingView;
}

export function OrderItemsCard({ order }: OrderItemsCardProps) {
  const itemsSubtotal = order.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const canNavigateToPayment =
    !order.isPaid &&
    order.orderStatus !== 'CANCELLED' &&
    order.orderStatus !== 'DELIVERED';

  return (
    <>
      <section className="mt-card" aria-label="تفاصيل أصناف الطلب">
        <div className="mt-section-head" style={{ marginBottom: 12 }}>
          <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 19, color: 'var(--mt-primary)' }}
            >
              shopping_bag
            </span>
            <span>محتويات الطلب</span>
          </h2>
          <span className="mt-pill mt-pill-neutral">
            {order.items.length} أصناف
          </span>
        </div>

        {order.items.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--mt-on-surface-variant)' }}>
            لا توجد تفاصيل أصناف مسجلة لهذا الطلب.
          </p>
        ) : (
          <div className="mt-table-wrap">
            <table className="mt-table">
              <thead>
                <tr>
                  <th>المنتج والتصنيف</th>
                  <th>الكمية</th>
                  <th>سعر الوحدة</th>
                  <th>الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.productName}</div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--mt-on-surface-variant)',
                        }}
                      >
                        {item.categoryName} • {item.unitSpec}
                      </div>
                    </td>
                    <td>
                      <span className="mt-pill mt-pill-neutral mt-num">
                        {item.quantity}
                      </span>
                    </td>
                    <td className="mt-num">
                      {formatYemeniRial(item.unitPrice)} ر.ي
                    </td>
                    <td
                      className="mt-num"
                      style={{ fontWeight: 700, color: 'var(--mt-primary)' }}
                    >
                      {formatYemeniRial(item.lineTotal)} ر.ي
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-divider" />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="mt-summary-row">
            <span>إجمالي المنتجات</span>
            <span className="mt-num">{formatYemeniRial(itemsSubtotal)} ر.ي</span>
          </div>
          <div className="mt-summary-row">
            <span>رسوم التوصيل ({order.district})</span>
            <span
              className="mt-num"
              style={{
                color: order.deliveryFee === 0 ? 'var(--mt-primary)' : undefined,
                fontWeight: order.deliveryFee === 0 ? 600 : undefined,
              }}
            >
              {order.deliveryFee === 0
                ? 'مجاني (0 ر.ي)'
                : `${formatYemeniRial(order.deliveryFee)} ر.ي`}
            </span>
          </div>
          <div className="mt-divider" />
          <div className="mt-summary-total">
            <span>الإجمالي النهائي للطلب</span>
            <span className="mt-total-value mt-num">
              {formatYemeniRial(order.orderTotal)}{' '}
              <small style={{ fontSize: 12, fontWeight: 600 }}>ر.ي</small>
            </span>
          </div>
        </div>
      </section>

      {/* Electronic Payment Details Card (Stitch 7) */}
      <section className="mt-card" aria-label="تفاصيل السداد الإلكتروني">
        <div className="mt-section-head" style={{ marginBottom: 12 }}>
          <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              className="material-symbols-outlined mt-icon-fill"
              style={{ fontSize: 19, color: 'var(--mt-primary)' }}
            >
              account_balance_wallet
            </span>
            <span>تفاصيل السداد الإلكتروني</span>
          </h2>
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>

        {order.latestPayment ? (
          <div
            className="mt-card-soft"
            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <strong style={{ fontSize: 14 }}>
                {order.latestPayment.paymentMethodLabelAr}
              </strong>
              <span
                className="mt-num"
                style={{ fontWeight: 700, color: 'var(--mt-primary)' }}
              >
                {formatYemeniRial(order.latestPayment.amount)} ر.ي
              </span>
            </div>
            <div
              className="mt-num"
              style={{ fontSize: 12, color: 'var(--mt-on-surface-variant)' }}
            >
              رقم العملية المرجعي:{' '}
              <strong dir="ltr">#{order.latestPayment.transactionRef}</strong>
            </div>
            <div
              className="mt-num"
              style={{ fontSize: 12, color: 'var(--mt-on-surface-variant)' }}
            >
              حساب المحفظة: <span dir="ltr">{order.latestPayment.walletPhone}</span>
            </div>
            {order.latestPayment.verifiedAt && (
              <div
                className="mt-num"
                style={{ fontSize: 11, color: 'var(--mt-on-surface-variant)' }}
              >
                وقت التحقق:{' '}
                {new Date(order.latestPayment.verifiedAt).toLocaleString('ar-YE')}
              </div>
            )}
            {order.latestPayment.providerMessage && (
              <div style={{ fontSize: 12, color: 'var(--mt-on-surface)' }}>
                {order.latestPayment.providerMessage}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-banner mt-banner-warning">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              payments
            </span>
            <p>
              لم يتم تسجيل معاملة دفع إلكتروني لهذا الطلب بعد. يرجى إتمام السداد
              عبر المحافظ الرقمية المعتمدة قبل تنفيذ الطلب.
            </p>
          </div>
        )}

        {canNavigateToPayment && (
          <div style={{ marginTop: 12 }}>
            <Link
              to={`/payments/${order.id}`}
              className="mt-btn mt-btn-primary mt-btn-block"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                lock
              </span>
              <span className="mt-num">
                {order.paymentStatus === 'FAILED'
                  ? 'إعادة المحاولة للدفع الإلكتروني'
                  : `الدفع الإلكتروني (${formatYemeniRial(order.orderTotal)} ر.ي)`}
              </span>
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
