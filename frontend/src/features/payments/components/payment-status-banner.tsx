import { Link } from 'react-router-dom';
import type { PaymentView } from '../types/payment.types';
import { formatYemeniRial } from '../validation/payment-validation';

interface PaymentStatusBannerProps {
  orderId: number;
  payment: PaymentView;
  onRetry?: () => void;
}

export function PaymentStatusBanner({
  orderId,
  payment,
  onRetry,
}: PaymentStatusBannerProps) {
  if (payment.paymentStatus === 'SUCCESS') {
    return (
      <div className="mt-banner mt-banner-success" role="status">
        <span
          className="material-symbols-outlined mt-icon-fill"
          style={{ fontSize: 24, color: 'var(--mt-primary-container)' }}
        >
          check_circle
        </span>
        <div style={{ flex: 1 }}>
          <h4>تم الدفع بنجاح — {payment.paymentMethodLabelAr}</h4>
          <p>
            {payment.providerMessage ?? 'تم التحقق من العملية وتحديث حالة دفع الطلب.'}
          </p>
          <p style={{ marginTop: 6, fontWeight: 600 }} className="mt-num">
            المبلغ المؤكد: {formatYemeniRial(payment.amount)} ر.ي • المرجع:{' '}
            <span dir="ltr">#{payment.transactionRef}</span>
          </p>
          <div style={{ marginTop: 10 }}>
            <Link
              to={`/orders/${orderId}`}
              className="mt-btn mt-btn-primary mt-btn-sm"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                local_shipping
              </span>
              <span>الانتقال لمتابعة حالة الطلب</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (payment.paymentStatus === 'FAILED') {
    return (
      <div className="mt-banner mt-banner-error" role="alert">
        <span
          className="material-symbols-outlined mt-icon-fill"
          style={{ fontSize: 24, color: 'var(--mt-error)' }}
        >
          error
        </span>
        <div style={{ flex: 1 }}>
          <h4>فشل الدفع — لم يتم تأكيد العملية</h4>
          <p>
            {payment.providerMessage ??
              'تعذر إتمام عملية الدفع من مزود المحفظة. لم يتم احتساب الطلب كمدفوع.'}
          </p>
          <p style={{ marginTop: 4 }} className="mt-num">
            المرجع: <span dir="ltr">#{payment.transactionRef}</span>
          </p>
          {onRetry && (
            <div className="mt-actions-row" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="mt-btn mt-btn-secondary mt-btn-sm"
                onClick={onRetry}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  refresh
                </span>
                <span>إعادة المحاولة أو اختيار محفظة أخرى</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-banner mt-banner-warning" role="status">
      <span
        className="material-symbols-outlined"
        style={{ fontSize: 22, color: 'var(--mt-tertiary)' }}
      >
        hourglass_top
      </span>
      <div>
        <h4>بانتظار التحقق من نتيجة الدفع</h4>
        <p>
          {payment.providerMessage ??
            'تم إرسال الطلب إلى مزود المحفظة وبانتظار تأكيد المعاملة.'}
        </p>
      </div>
    </div>
  );
}
