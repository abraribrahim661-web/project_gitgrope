import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  createAddressApi,
  deleteAddressApi,
  listAddressesApi,
  updateAddressApi,
} from '../services/addressService';
import type { CustomerAddress } from '../types/address.types';

export function AddressesPage() {
  const { token } = useAuth();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [newAddress, setNewAddress] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const loadAddresses = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const items = await listAddressesApi(token);
      setAddresses(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل العناوين.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setSuccess(null);

    const cleaned = newAddress.trim();
    if (cleaned.length < 5) {
      setError('يجب أن يحتوي تفاصيل العنوان على 5 أحرف على الأقل.');
      return;
    }

    setIsSaving(true);
    try {
      const created = await createAddressApi(token, cleaned);
      setAddresses((prev) => [created, ...prev]);
      setNewAddress('');
      setSuccess('تمت إضافة عنوان التوصيل بنجاح.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إضافة العنوان.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdate(addressId: number) {
    if (!token) return;
    setError(null);
    setSuccess(null);

    const cleaned = editingValue.trim();
    if (cleaned.length < 5) {
      setError('يجب أن يحتوي تفاصيل العنوان على 5 أحرف على الأقل.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateAddressApi(token, addressId, cleaned);
      setAddresses((prev) =>
        prev.map((item) => (item.addressId === addressId ? updated : item)),
      );
      setEditingId(null);
      setEditingValue('');
      setSuccess('تم تحديث العنوان بنجاح.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث العنوان.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(addressId: number) {
    if (!token) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      await deleteAddressApi(token, addressId);
      setAddresses((prev) =>
        prev.filter((item) => item.addressId !== addressId),
      );
      setSuccess('تم حذف العنوان بنجاح.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف العنوان.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>عناوين التوصيل الخاصة بي</h1>
          <p className="muted-text">
            أضف أو حدّث عناوين استلام الطلبات. العناوين المرتبطة بطلبات سابقة
            تبقى محفوظة لحماية سجل الطلبات.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert-success" role="status">
          {success}
        </div>
      )}

      <div className="panel-card">
        <h2 className="panel-title">إضافة عنوان جديد</h2>
        <form className="inline-form" onSubmit={handleCreate}>
          <textarea
            rows={2}
            placeholder="مثال: صنعاء - حي حدة - شارع صفر - عمارة النور، الدور الثاني"
            value={newAddress}
            onChange={(e) => setNewAddress(e.target.value)}
            disabled={isSaving}
          />
          <button type="submit" className="btn-primary" disabled={isSaving}>
            {isSaving ? 'جاري الحفظ...' : 'إضافة العنوان'}
          </button>
        </form>
      </div>

      <div className="panel-card">
        <h2 className="panel-title">العناوين المحفوظة ({addresses.length})</h2>
        {isLoading ? (
          <p className="muted-text">جاري تحميل العناوين...</p>
        ) : addresses.length === 0 ? (
          <div className="empty-state">لا توجد عناوين محفوظة بعد.</div>
        ) : (
          <div className="cards-list">
            {addresses.map((address) => {
              const isEditing = editingId === address.addressId;
              return (
                <div key={address.addressId} className="item-card">
                  <div className="item-card-body">
                    <div className="item-meta">
                      <span className="badge badge-neutral">
                        عنوان #{address.addressId}
                      </span>
                      <span className="muted-text">
                        تاريخ الإضافة: {address.createdDate}
                      </span>
                      {address.isUsedInOrders && (
                        <span className="badge badge-warning">
                          مرتبط بـ {address.orderCount} طلب (محفوظ تاريخيًا)
                        </span>
                      )}
                    </div>

                    {isEditing ? (
                      <textarea
                        rows={2}
                        className="edit-textarea"
                        value={editingValue}
                        onChange={(e) => setEditingValue(e.target.value)}
                        disabled={isSaving}
                      />
                    ) : (
                      <p className="item-text">{address.addressDetails}</p>
                    )}
                  </div>

                  <div className="item-actions">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          disabled={isSaving}
                          onClick={() => void handleUpdate(address.addressId)}
                        >
                          حفظ التعديل
                        </button>
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          disabled={isSaving}
                          onClick={() => {
                            setEditingId(null);
                            setEditingValue('');
                          }}
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          disabled={address.isUsedInOrders || isSaving}
                          onClick={() => {
                            setEditingId(address.addressId);
                            setEditingValue(address.addressDetails);
                          }}
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          disabled={address.isUsedInOrders || isSaving}
                          onClick={() => void handleDelete(address.addressId)}
                        >
                          حذف
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
