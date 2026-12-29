import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  DELIVERY_STATUS_LABELS,
  getDeliveryBadgeClass,
  ORDER_STATUS_LABELS,
} from '@/features/delivery/types/delivery.types';
import {
  getAdminOrderDetailsApi,
  listAdminOrdersApi,
  updateAdminOrderStatusApi,
} from '../services/adminService';
import {
  ORDER_TRANSITIONS,
  type AdminOrderDetails,
  type AdminOrderSummary,
} from '../types/admin.types';

export function AdminOrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminOrderDetails | null>(null);

  const loadOrders = useCallback(
    async (q = search, s = statusFilter) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        setOrders(await listAdminOrdersApi(token, { search: q, status: s }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تحميل الطلبات.');
      } finally {
        setIsLoading(false);
      }
    },
    [token, search, statusFilter],
  );

  useEffect(() => {
    void loadOrders('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function openOrder(orderId: number) {
    if (!token) return;
    setError(null);
    setSuccess(null);
    try {
      setDetails(await getAdminOrderDetailsApi(token, orderId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل تفاصيل الطلب.',
      );
    }
  }

  async function handleStatusChange(orderId: number, nextStatus: string) {
    if (!token) return;
    setIsBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateAdminOrderStatusApi(
        token,
        orderId,
        nextStatus,
      );
      setDetails(updated);
      setSuccess(
        `تم تحديث حالة الطلب #${orderId} إلى "${ORDER_STATUS_LABELS[nextStatus] ?? nextStatus}".`,
      );
      await loadOrders(search, statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة الطلب.');
    } finally {
      setIsBusy(false);
    }
  }

  const allowedNext = details
    ? (ORDER_TRANSITIONS[details.orderStatus] ?? [])
    : [];

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>إدارة الطلبات</h1>
          <p className="muted-text">
            مراقبة جميع طلبات العملاء، تحديث حالاتها وفق الانتقالات المعتمدة،
            والانتقال لإسناد التوصيل.
          </p>
        </div>
        <Link to="/admin/deliveries" className="btn-outline">
          إسناد التوصيل (FR-10)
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

      <div className="panel-card">
        <div className="filter-bar">
          <input
            type="search"
            placeholder="بحث برقم الطلب أو اسم العميل أو التاجر..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value;
              setStatusFilter(next);
              void loadOrders(search, next);
            }}
          >
            <option value="">جميع الحالات</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => void loadOrders(search, statusFilter)}
          >
            بحث
          </button>
        </div>

        {isLoading ? (
          <p className="muted-text">جاري تحميل الطلبات...</p>
        ) : orders.length === 0 ? (
          <div className="empty-state">لا توجد طلبات مطابقة.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الطلب</th>
                  <th>التاريخ</th>
                  <th>العميل</th>
                  <th>التاجر</th>
                  <th>الإجمالي</th>
                  <th>حالة الطلب</th>
                  <th>التوصيل</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.orderId}>
                    <td>#{o.orderId}</td>
                    <td>{o.orderDate}</td>
                    <td>{o.customerName}</td>
                    <td>{o.merchantName}</td>
                    <td>{o.orderTotal.toLocaleString('ar-YE')} ر.ي</td>
                    <td>
                      <span className="badge badge-neutral">
                        {ORDER_STATUS_LABELS[o.orderStatus] ?? o.orderStatus}
                      </span>
                    </td>
                    <td>
                      {o.deliveryStatus ? (
                        <span className={getDeliveryBadgeClass(o.deliveryStatus)}>
                          {DELIVERY_STATUS_LABELS[o.deliveryStatus]}
                        </span>
                      ) : (
                        <span className="muted-text">غير مسند</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => void openOrder(o.orderId)}
                      >
                        التفاصيل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {details && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-lg">
            <h2 className="panel-title">تفاصيل الطلب #{details.orderId}</h2>
            <div className="delivery-summary-grid">
              <div>
                <span className="field-label">العميل:</span>{' '}
                {details.customerName} (
                <span dir="ltr">{details.customerPhone}</span>)
              </div>
              <div>
                <span className="field-label">التاجر:</span>{' '}
                {details.merchantName}
              </div>
              <div>
                <span className="field-label">الحالة:</span>{' '}
                {ORDER_STATUS_LABELS[details.orderStatus] ?? details.orderStatus}
              </div>
              <div>
                <span className="field-label">التوصيل:</span>{' '}
                {details.deliveryStatus
                  ? `${DELIVERY_STATUS_LABELS[details.deliveryStatus]} (${details.deliveryPersonName ?? ''})`
                  : 'غير مسند بعد'}
              </div>
              <div className="full-width">
                <span className="field-label">العنوان:</span>{' '}
                {details.addressDetails}
              </div>
            </div>

            <h3>المنتجات</h3>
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
                  {details.items.map((item) => (
                    <tr key={item.orderDetailId}>
                      <td>{item.productName}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unitPrice.toLocaleString('ar-YE')} ر.ي</td>
                      <td>{item.lineTotal.toLocaleString('ar-YE')} ر.ي</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {allowedNext.length > 0 && (
              <div className="action-bar" style={{ marginTop: '1rem' }}>
                {allowedNext.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={
                      status === 'CANCELLED' ? 'btn-danger btn-sm' : 'btn-primary btn-sm'
                    }
                    disabled={isBusy}
                    onClick={() => void handleStatusChange(details.orderId, status)}
                  >
                    تحويل إلى: {ORDER_STATUS_LABELS[status] ?? status}
                  </button>
                ))}
              </div>
            )}

            <div className="modal-actions">
              {!details.deliveryId &&
                (details.orderStatus === 'ACCEPTED' ||
                  details.orderStatus === 'PREPARING') && (
                  <Link to="/admin/deliveries" className="btn-primary">
                    إسناد لمسؤول توصيل
                  </Link>
                )}
              <button
                type="button"
                className="btn-outline"
                onClick={() => setDetails(null)}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
