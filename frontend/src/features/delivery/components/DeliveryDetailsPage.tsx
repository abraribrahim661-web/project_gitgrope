import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  getDeliveryDetailsApi,
  updateDeliveryStatusApi,
} from '../services/deliveryService';
import {
  DELIVERY_STATUS_LABELS,
  getDeliveryBadgeClass,
  ORDER_STATUS_LABELS,
  type DeliveryDetails,
  type DeliveryStatus,
} from '../types/delivery.types';

export function DeliveryDetailsPage() {
  const { deliveryId } = useParams<{ deliveryId: string }>();
  const { token, account } = useAuth();
  const [delivery, setDelivery] = useState<DeliveryDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const numericId = Number(deliveryId);
  const backPath =
    account?.accountType === 'ADMIN' ? '/admin/deliveries' : '/delivery';

  const loadDetails = useCallback(async () => {
    if (!token || !Number.isInteger(numericId) || numericId < 1) {
      setError('رقم التوصيل غير صالح.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await getDeliveryDetailsApi(token, numericId);
      setDelivery(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل تفاصيل التوصيل.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [token, numericId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  async function handleStatusUpdate(nextStatus: DeliveryStatus) {
    if (!token || !delivery) return;
    setError(null);
    setSuccess(null);
    setIsUpdating(true);
    try {
      const updated = await updateDeliveryStatusApi(
        token,
        delivery.deliveryId,
        nextStatus,
      );
      setDelivery(updated);
      setSuccess(
        `تم تحديث الحالة إلى "${DELIVERY_STATUS_LABELS[nextStatus]}" ومزامنة حالة الطلب بنجاح.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحديث حالة التوصيل.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>تفاصيل التوصيل والطلب</h1>
          {delivery && (
            <p className="muted-text">
              توصيل #{delivery.deliveryId} — طلب #{delivery.orderId}
            </p>
          )}
        </div>
        <Link to={backPath} className="btn-outline">
          العودة إلى القائمة
        </Link>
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

      {isLoading ? (
        <div className="panel-card">
          <p className="muted-text">جاري تحميل التفاصيل...</p>
        </div>
      ) : !delivery ? (
        <div className="panel-card empty-state">تعذر العثور على هذا التوصيل.</div>
      ) : (
        <>
          <div className="details-grid">
            <div className="panel-card">
              <h2 className="panel-title">حالة التوصيل والطلب</h2>
              <div className="detail-row">
                <span className="field-label">حالة التوصيل:</span>
                <span className={getDeliveryBadgeClass(delivery.deliveryStatus)}>
                  {DELIVERY_STATUS_LABELS[delivery.deliveryStatus]}
                </span>
              </div>
              <div className="detail-row">
                <span className="field-label">حالة الطلب:</span>
                <span className="badge badge-neutral">
                  {ORDER_STATUS_LABELS[delivery.order.orderStatus] ??
                    delivery.order.orderStatus}
                </span>
              </div>
              <div className="detail-row">
                <span className="field-label">تاريخ الطلب:</span>
                <span>{delivery.order.orderDate}</span>
              </div>
              <div className="detail-row">
                <span className="field-label">تاريخ التسليم:</span>
                <span>{delivery.deliveryDate ?? 'لم يتم التسليم بعد'}</span>
              </div>
              <div className="detail-row">
                <span className="field-label">مسؤول التوصيل:</span>
                <span>
                  {delivery.deliveryPerson.name} (
                  <span dir="ltr">{delivery.deliveryPerson.phone}</span>)
                </span>
              </div>
            </div>

            <div className="panel-card">
              <h2 className="panel-title">بيانات العميل وعنوان التوصيل</h2>
              <div className="detail-row">
                <span className="field-label">اسم العميل:</span>
                <span>{delivery.customer.name}</span>
              </div>
              <div className="detail-row">
                <span className="field-label">رقم الهاتف:</span>
                <span dir="ltr">{delivery.customer.phone}</span>
              </div>
              <div className="detail-row">
                <span className="field-label">التاجر:</span>
                <span>{delivery.merchant.name}</span>
              </div>
              <div className="address-box">
                <span className="field-label">عنوان التوصيل:</span>
                <p>{delivery.address.addressDetails}</p>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <h2 className="panel-title">محتويات الطلب</h2>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>المنتج</th>
                    <th>الكمية</th>
                    <th>سعر الوحدة</th>
                    <th>الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {delivery.items.map((item) => (
                    <tr key={item.orderDetailId}>
                      <td>{item.productName}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unitPrice.toLocaleString('ar-YE')} ر.ي</td>
                      <td>{item.lineTotal.toLocaleString('ar-YE')} ر.ي</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="total-label">
                      إجمالي الطلب
                    </td>
                    <td className="total-value">
                      {delivery.order.orderTotal.toLocaleString('ar-YE')} ر.ي
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {(delivery.deliveryStatus === 'ASSIGNED' ||
            delivery.deliveryStatus === 'OUT_FOR_DELIVERY') && (
            <div className="panel-card">
              <h2 className="panel-title">تحديث حالة التوصيل</h2>
              <div className="action-bar">
                {delivery.deliveryStatus === 'ASSIGNED' && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={isUpdating}
                    onClick={() => void handleStatusUpdate('OUT_FOR_DELIVERY')}
                  >
                    {isUpdating ? 'جاري التحديث...' : 'بدء التوصيل (خرج للتوصيل)'}
                  </button>
                )}

                {delivery.deliveryStatus === 'OUT_FOR_DELIVERY' && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={isUpdating}
                    onClick={() => void handleStatusUpdate('DELIVERED')}
                  >
                    {isUpdating ? 'جاري التأكيد...' : 'تأكيد التسليم'}
                  </button>
                )}

                <button
                  type="button"
                  className="btn-danger"
                  disabled={isUpdating}
                  onClick={() => void handleStatusUpdate('CANCELLED')}
                >
                  إلغاء التوصيل
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
