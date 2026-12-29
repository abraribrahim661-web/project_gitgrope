import { useState, type FormEvent } from 'react';

interface RejectOrderModalProps {
  orderNumber: string;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function RejectOrderModal({
  orderNumber,
  submitting,
  onClose,
  onConfirm,
}: RejectOrderModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError('يرجى كتابة سبب واضح لرفض الطلب (3 أحرف على الأقل).');
      return;
    }
    setError(null);
    await onConfirm(reason.trim());
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reject-title">
      <div className="modal-card">
        <h3 id="reject-title" style={{ margin: '0 0 6px' }}>
          رفض الطلب {orderNumber}
        </h3>
        <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          وفق متطلبات النظام (FR-07)، يجب توضيح سبب رفض الطلب ليظهر للعميل.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="form-field">
            <label className="form-label" htmlFor="reject-reason">
              سبب الرفض
            </label>
            <textarea
              id="reject-reason"
              className="textarea"
              rows={3}
              placeholder="مثال: نفذت الكمية المطلوبة من أحد المنتجات حالياً."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              {submitting ? 'جاري الرفض...' : 'تأكيد الرفض'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
