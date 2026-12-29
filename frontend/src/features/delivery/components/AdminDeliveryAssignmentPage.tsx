import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  assignDeliveryApi,
  getAllDeliveriesApi,
  getAssignableOrdersApi,
  getDeliveryPersonnelApi,
} from '../services/deliveryService';
import {
  DELIVERY_STATUS_LABELS,
  getDeliveryBadgeClass,
  ORDER_STATUS_LABELS,
  type AssignableOrder,
  type DeliveryDetails,
  type DeliveryPersonSummary,
} from '../types/delivery.types';

export function AdminDeliveryAssignmentPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<AssignableOrder[]>([]);
  const [personnel, setPersonnel] = useState<DeliveryPersonSummary[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryDetails[]>([]);
  const [selectedPersonByOrder, setSelectedPersonByOrder] = useState<
    Record<number, number>
  >({});

  const [isLoading, setIsLoading] = useState(true);
  const [assigningOrderId, setAssigningOrderId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [ordersRes, personnelRes, deliveriesRes] = await Promise.all([
        getAssignableOrdersApi(token),
        getDeliveryPersonnelApi(token),
        getAllDeliveriesApi(token),
      ]);
      setOrders(ordersRes);
      setPersonnel(personnelRes);
      setDeliveries(deliveriesRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل بيانات الإسناد.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleAssign(orderId: number) {
    if (!token) return;
    const deliveryPersonId = selectedPersonByOrder[orderId];
    if (!deliveryPersonId) {
      setError('يرجى اختيار مسؤول توصيل أولًا.');
      return;
    }

    setError(null);
    setSuccess(null);
    setAssigningOrderId(orderId);
    try {
      await assignDeliveryApi(token, orderId, deliveryPersonId);
      setSuccess(`تم إسناد الطلب #${orderId} لمسؤول التوصيل بنجاح.`);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر إسناد الطلب للتوصيل.',
      );
    } finally {
      setAssigningOrderId(null);
    }
  }

  const unassignedOrders = orders.filter(
    (order) =>
      !order.hasDelivery &&
      (order.orderStatus === 'ACCEPTED' || order.orderStatus === 'PREPARING'),
  );

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>إدارة وإسناد التوصيل</h1>
          <p className="muted-text">
            إسناد الطلبات المقبولة أو قيد التجهيز إلى مسؤولي التوصيل ومتابعة
            حالة كل عملية توصيل.
          </p>
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => void loadAll()}
          disabled={isLoading}
        >
          تحديث البيانات
        </button>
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
        <h2 className="panel-title">
          الطلبات الجاهزة للإسناد ({unassignedOrders.length})
        </h2>
        {isLoading ? (
          <p className="muted-text">جاري تحميل الطلبات...</p>
        ) : unassignedOrders.length === 0 ? (
          <div className="empty-state">
            لا توجد طلبات غير مسندة جاهزة للتوصيل حاليًا.
          </div>
        ) : (
          <div className="cards-list">
            {unassignedOrders.map((order) => {
              const isBusy = assigningOrderId === order.orderId;
              return (
                <article key={order.orderId} className="item-card">
                  <div className="item-card-body">
                    <div className="item-meta">
                      <strong>طلب #{order.orderId}</strong>
                      <span className="badge badge-neutral">
                        {ORDER_STATUS_LABELS[order.orderStatus] ??
                          order.orderStatus}
                      </span>
                      <span className="muted-text">
                        {order.orderTotal.toLocaleString('ar-YE')} ر.ي
                      </span>
                    </div>
                    <div className="delivery-summary-grid">
                      <div>
                        <span className="field-label">العميل:</span>{' '}
                        {order.customerName}
                      </div>
                      <div>
                        <span className="field-label">الهاتف:</span>{' '}
                        <span dir="ltr">{order.customerPhone}</span>
                      </div>
                      <div className="full-width">
                        <span className="field-label">العنوان:</span>{' '}
                        {order.addressDetails}
                      </div>
                    </div>
                  </div>

                  <div className="item-actions assign-controls">
                    <select
                      aria-label={`اختر مسؤول التوصيل للطلب ${order.orderId}`}
                      value={selectedPersonByOrder[order.orderId] ?? ''}
                      onChange={(e) =>
                        setSelectedPersonByOrder((prev) => ({
                          ...prev,
                          [order.orderId]: Number(e.target.value),
                        }))
                      }
                      disabled={isBusy}
                    >
                      <option value="">اختر مسؤول التوصيل...</option>
                      {personnel.map((person) => (
                        <option key={person.accountId} value={person.accountId}>
                          {person.name} ({person.activeDeliveriesCount} نشط)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      disabled={isBusy}
                      onClick={() => void handleAssign(order.orderId)}
                    >
                      {isBusy ? 'جاري الإسناد...' : 'إسناد الطلب'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="panel-card">
        <h2 className="panel-title">جميع التوصيلات ({deliveries.length})</h2>
        {isLoading ? (
          <p className="muted-text">جاري تحميل التوصيلات...</p>
        ) : deliveries.length === 0 ? (
          <div className="empty-state">لا توجد سجلات توصيل بعد.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>رقم التوصيل</th>
                  <th>الطلب</th>
                  <th>العميل</th>
                  <th>مسؤول التوصيل</th>
                  <th>حالة التوصيل</th>
                  <th>تاريخ التسليم</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.deliveryId}>
                    <td>#{d.deliveryId}</td>
                    <td>#{d.orderId}</td>
                    <td>{d.customer.name}</td>
                    <td>{d.deliveryPerson.name}</td>
                    <td>
                      <span className={getDeliveryBadgeClass(d.deliveryStatus)}>
                        {DELIVERY_STATUS_LABELS[d.deliveryStatus]}
                      </span>
                    </td>
                    <td>{d.deliveryDate ?? '—'}</td>
                    <td>
                      <Link
                        to={`/delivery/${d.deliveryId}`}
                        className="btn-outline btn-sm"
                      >
                        التفاصيل
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
