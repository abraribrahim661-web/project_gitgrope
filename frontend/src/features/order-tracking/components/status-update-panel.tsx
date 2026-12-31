import { useState } from 'react';
import type { AccountType } from '../../authentication/types/auth.types';
import type { OrderStatus, OrderTrackingView } from '../types/order-tracking.types';
import {
  ORDER_STATUS_ICONS,
  ORDER_STATUS_LABELS,
} from '../types/order-tracking.types';

interface StatusUpdatePanelProps {
  order: OrderTrackingView;
  userRole: AccountType;
  updating: boolean;
  onUpdateStatus: (payload: {
    status: OrderStatus;
    note?: string;
    rejectionReason?: string;
  }) => Promise<boolean>;
  onCancelOrder: (reason?: string) => Promise<boolean>;
}

export function StatusUpdatePanel({
  order,
  userRole,
  updating,
  onUpdateStatus,
  onCancelOrder,
}: StatusUpdatePanelProps) {
  const [note, setNote] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const isStaff =
    userRole === 'MERCHANT' ||
    userRole === 'DELIVERY_PERSON' ||
    userRole === 'ADMIN';

  const forwardStatuses = order.allowedNextStatuses.filter(
    (s) => s !== 'CANCELLED',
  );
  const staffCanCancel =
    isStaff && order.allowedNextStatuses.includes('CANCELLED');
  const customerCanCancel =
    userRole === 'CUSTOMER' && order.canCustomerCancel;

  const hasActions =
    forwardStatuses.length > 0 || staffCanCancel || customerCanCancel;

  if (!hasActions) {
    return null;
  }

  async function handleConfirmCancel() {
    const trimmed = cancelReason.trim() || undefined;
    const succeeded =
      userRole === 'CUSTOMER'
        ? await onCancelOrder(trimmed)
        : await onUpdateStatus({
            status: 'CANCELLED',
            rejectionReason: trimmed ?? 'تم الإلغاء من قبل إدارة الطلب',
          });
    if (succeeded) {
      setCancelReason('');
      setShowCancelModal(false);
    }
  }

  return (
    <section className="mt-card" aria-label="إدارة وتحديث حالة الطلب">
      <div className="mt-section-head" style={{ marginBottom: 12 }}>
        <h2>
          {isStaff ? 'تحديث مرحلة الطلب' : 'إجراءات الطلب'}
        </h2>
        <span className="mt-pill mt-pill-neutral">مرتبط بالخادم</span>
      </div>

      {isStaff && forwardStatuses.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <label className="mt-label" htmlFor="status-update-note">
            ملاحظة التحديث (اختياري)
          </label>
          <input
            id="status-update-note"
            className="mt-input"
            type="text"
            placeholder="مثال: تم تغليف الأصناف وجاهزة للتسليم للمندوب"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={updating}
          />
        </div>
      )}

      {!order.isPaid && isStaff && forwardStatuses.length === 0 && (
        <div className="mt-banner mt-banner-warning" style={{ marginBottom: 12 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 19 }}>
            lock
          </span>
          <p>
            لا يمكن نقل الطلب إلى مرحلة القبول أو التجهيز قبل تأكيد نجاح الدفع
            الإلكتروني من مزود المحفظة.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {forwardStatuses.map((nextStatus) => (
          <button
            key={nextStatus}
            type="button"
            className="mt-btn mt-btn-primary mt-btn-block"
            disabled={updating}
            onClick={async () => {
              const succeeded = await onUpdateStatus({
                status: nextStatus,
                note: note.trim() || undefined,
              });
              if (succeeded) {
                setNote('');
              }
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 18 }}
            >
              {ORDER_STATUS_ICONS[nextStatus]}
            </span>
            <span>
              {updating
                ? 'جارٍ تحديث الحالة...'
                : `تحديث إلى: ${ORDER_STATUS_LABELS[nextStatus]}`}
            </span>
          </button>
        ))}

        {(staffCanCancel || customerCanCancel) && (
          <button
            type="button"
            className="mt-btn mt-btn-danger mt-btn-block"
            disabled={updating}
            onClick={() => setShowCancelModal(true)}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 18 }}
            >
              cancel
            </span>
            <span>{isStaff ? 'رفض / إلغاء الطلب' : 'إلغاء الطلب'}</span>
          </button>
        )}
      </div>

      {showCancelModal && (
        <div
          className="mt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          onClick={() => !updating && setShowCancelModal(false)}
        >
          <div className="mt-modal" onClick={(e) => e.stopPropagation()}>
            <h3 id="cancel-modal-title" style={{ margin: 0, fontSize: 16 }}>
              {isStaff ? 'تأكيد رفض أو إلغاء الطلب' : 'تأكيد إلغاء الطلب'}
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: 'var(--mt-on-surface-variant)',
              }}
            >
              سيتم تحديث حالة الطلب رقم{' '}
              <strong dir="ltr">#{order.orderNumber}</strong> إلى «ملغي».
            </p>
            <div>
              <label className="mt-label" htmlFor="cancel-reason-input">
                السبب {isStaff ? '(يُعرض للعميل)' : '(اختياري)'}
              </label>
              <input
                id="cancel-reason-input"
                className="mt-input"
                type="text"
                placeholder={
                  isStaff
                    ? 'مثال: أحد الأصناف غير متوفر حالياً'
                    : 'مثال: تغيير موعد الاستلام'
                }
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                disabled={updating}
              />
            </div>
            <div className="mt-actions-row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="mt-btn mt-btn-secondary mt-btn-sm"
                disabled={updating}
                onClick={() => setShowCancelModal(false)}
              >
                تراجع
              </button>
              <button
                type="button"
                className="mt-btn mt-btn-danger mt-btn-sm"
                disabled={updating}
                onClick={() => void handleConfirmCancel()}
              >
                {updating ? 'جارٍ الإلغاء...' : 'تأكيد الإلغاء'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
