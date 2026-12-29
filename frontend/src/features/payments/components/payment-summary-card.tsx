import type { OrderPaymentSummary } from '../types/payment.types';
import { formatYemeniRial } from '../validation/payment-validation';

interface PaymentSummaryCardProps {
  summary: OrderPaymentSummary;
}

export function PaymentSummaryCard({ summary }: PaymentSummaryCardProps) {
  const isFailed = summary.paymentStatus === 'FAILED';
  const isPaid = summary.isPaid;

  return (
    <section className="mt-payment-hero" aria-label="ملخص مبلغ الطلب">
      <div className="mt-payment-hero-top">
        <span className="mt-order-chip">
          <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
            receipt_long
          </span>
          <span>طلب رقم</span>
          <strong dir="ltr">#{summary.orderNumber}</strong>
        </span>

        <span className={`mt-hero-status ${isFailed ? 'is-failed' : ''}`}>
          {isPaid ? (
            <span
              className="material-symbols-outlined mt-icon-fill"
              style={{ fontSize: 13 }}
            >
              verified
            </span>
          ) : (
            <span className="mt-pulse-dot" />
          )}
          <span>{summary.paymentStatusLabelAr}</span>
        </span>
      </div>

      <div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)' }}>
          المبلغ الإجمالي المطلوب سداده
        </div>
        <div className="mt-hero-amount mt-num">
          <strong>{formatYemeniRial(summary.orderTotal)}</strong>
          <span>ريال يمني</span>
        </div>
      </div>

      <div className="mt-hero-footer">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span
            className="material-symbols-outlined"
            style={{ fontSize: 16, color: '#a7f3d0' }}
          >
            shopping_bag
          </span>
          <span>{summary.itemCount} أصناف تموينية طازجة</span>
        </span>
        <span className="mt-hero-tag">{summary.district}</span>
      </div>
    </section>
  );
}
