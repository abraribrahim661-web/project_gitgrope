import { AlertTriangle, CheckCircle2, CreditCard, MapPin, Wallet } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { ActiveUser } from '../../../services/api/http-client';
import { formatCurrency } from '../../../utils/format';
import { fetchAddresses } from '../services/cart-api';
import type { AddressDto, CartDto } from '../types/cart.types';
import { validateCheckoutForm, type CheckoutFormState } from '../validation/checkout.validation';

interface CheckoutPanelProps {
  user: ActiveUser;
  cart: CartDto;
  submitting: boolean;
  onSubmitOrder: (payload: {
    addressId?: number;
    addressDetails?: string;
    contactPhone?: string;
    paymentMethod: CheckoutFormState['paymentMethod'];
  }) => Promise<void>;
}

const PAYMENT_OPTIONS: Array<{
  value: CheckoutFormState['paymentMethod'];
  label: string;
  hint: string;
}> = [
  { value: 'JAIB_WALLET', label: 'محفظة جيب (دفع إلكتروني)', hint: 'لا يُعد الطلب مدفوعاً حتى تأكيد مزود الخدمة' },
  { value: 'DIGITAL_WALLET', label: 'محفظة إلكترونية أخرى', hint: 'تحويل عبر المحافظ الرقمية المدعومة' },
  { value: 'CASH_ON_DELIVERY', label: 'الدفع عند الاستلام', hint: 'الدفع نقداً لمسؤول التوصيل عند باب المنزل' },
];

export function CheckoutPanel({ user, cart, submitting, onSubmitOrder }: CheckoutPanelProps) {
  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [addressLoadError, setAddressLoadError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState<CheckoutFormState>({
    addressMode: 'new',
    addressDetails: '',
    contactPhone: user.phone ?? '',
    paymentMethod: 'JAIB_WALLET',
  });

  useEffect(() => {
    let active = true;
    fetchAddresses()
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        if (list.length > 0) {
          setForm((prev) => ({
            ...prev,
            addressMode: 'existing',
            addressId: list[0].id,
          }));
        }
      })
      .catch(() => {
        if (!active) return;
        setAddressLoadError('تعذر تحميل العناوين المحفوظة. يمكنك إدخال عنوان التوصيل يدوياً.');
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const error = validateCheckoutForm(form);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    await onSubmitOrder({
      addressId: form.addressMode === 'existing' ? form.addressId : undefined,
      addressDetails: form.addressMode === 'new' ? form.addressDetails.trim() : undefined,
      contactPhone: form.contactPhone.trim(),
      paymentMethod: form.paymentMethod,
    });
  }

  return (
    <aside className="card checkout-card commerce-checkout">
      <form className="card-body" onSubmit={(e) => void handleSubmit(e)}>
        <h3 className="checkout-title">ملخص السلة وإتمام الطلب</h3>

        <div className="summary-row">
          <span>عدد المنتجات</span>
          <strong>{cart.totalItems}</strong>
        </div>
        <div className="summary-row">
          <span>عدد الطلبات التي ستُنشأ</span>
          <strong>{cart.merchantGroups.length} {cart.merchantGroups.length === 1 ? 'طلب' : 'طلبات'}</strong>
        </div>
        <div className="summary-row summary-total checkout-total">
          <span>الإجمالي الكلي</span>
          <span style={{ color: 'var(--primary)' }}>{formatCurrency(cart.totalAmount)}</span>
        </div>

        {cart.merchantGroups.length > 1 && (
          <div className="alert alert-info" style={{ marginTop: 12 }}>
            <CheckCircle2 size={17} />
            <span>
              تحتوي سلتك على منتجات من أكثر من تاجر؛ سيتم إنشاء طلب منفصل لكل تاجر تلقائياً ليتابعه ويجهزه.
            </span>
          </div>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '16px 0' }} />

        <div className="form-field">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={16} />
            عنوان التوصيل
          </label>
          {addressLoadError && (
            <div className="alert alert-info" role="status" style={{ marginBottom: 8 }}>
              {addressLoadError}
            </div>
          )}
          {addresses.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${form.addressMode === 'existing' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setForm((prev) => ({ ...prev, addressMode: 'existing', addressId: addresses[0]?.id }))}
              >
                عنوان محفوظ
              </button>
              <button
                type="button"
                className={`btn btn-sm ${form.addressMode === 'new' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setForm((prev) => ({ ...prev, addressMode: 'new' }))}
              >
                عنوان جديد
              </button>
            </div>
          )}

          {form.addressMode === 'existing' && addresses.length > 0 ? (
            <select
              className="select"
              value={form.addressId ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, addressId: Number(e.target.value) }))}
            >
              {addresses.map((addr) => (
                <option key={addr.id} value={addr.id}>
                  {addr.addressDetails}
                </option>
              ))}
            </select>
          ) : (
            <textarea
              className="textarea"
              rows={2}
              placeholder="المدينة - الحي - الشارع - أقرب معلم - رقم الشقة"
              value={form.addressDetails}
              onChange={(e) => setForm((prev) => ({ ...prev, addressDetails: e.target.value }))}
            />
          )}
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="contact-phone">
            رقم الهاتف للتواصل
          </label>
          <input
            id="contact-phone"
            type="tel"
            className="input"
            placeholder="مثال: 777100001"
            value={form.contactPhone}
            onChange={(e) => setForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
          />
        </div>

        <div className="form-field">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Wallet size={16} />
            وسيلة الدفع
          </label>
          <div className="payment-options">
            {PAYMENT_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`payment-option ${form.paymentMethod === opt.value ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={form.paymentMethod === opt.value}
                  onChange={() => setForm((prev) => ({ ...prev, paymentMethod: opt.value }))}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{opt.label}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{opt.hint}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {validationError && (
          <div className="alert alert-danger">
            <AlertTriangle size={17} />
            <span>{validationError}</span>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={submitting || cart.hasStockIssues}
        >
          <CreditCard size={18} />
          <span>{submitting ? 'جاري إرسال الطلب...' : 'تأكيد وإرسال الطلب'}</span>
        </button>
      </form>
    </aside>
  );
}
