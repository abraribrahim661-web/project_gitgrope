import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  getMyAssignedDeliveriesApi,
  getMyDeliveryHistoryApi,
  getMyDeliveryStatsApi,
  updateDeliveryStatusApi,
} from '../services/deliveryService';
import {
  DELIVERY_STATUS_LABELS,
  getDeliveryBadgeClass,
  type DeliveryDetails,
  type DeliveryStats,
  type DeliveryStatus,
} from '../types/delivery.types';

type Tab = 'assigned' | 'history';

export function DeliveryDashboardPage() {
  const { token, account } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('assigned');
  const [stats, setStats] = useState<DeliveryStats>({
    total: 0,
    assigned: 0,
    outForDelivery: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [assigned, setAssigned] = useState<DeliveryDetails[]>([]);
  const [history, setHistory] = useState<DeliveryDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, assignedRes, historyRes] = await Promise.all([
        getMyDeliveryStatsApi(token),
        getMyAssignedDeliveriesApi(token),
        getMyDeliveryHistoryApi(token),
      ]);
      setStats(statsRes);
      setAssigned(assignedRes);
      setHistory(historyRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل بيانات التوصيل.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleStatusChange(
    deliveryId: number,
    nextStatus: DeliveryStatus,
  ) {
    if (!token) return;
    setError(null);
    setSuccess(null);
    setUpdatingId(deliveryId);
    try {
      await updateDeliveryStatusApi(token, deliveryId, nextStatus);
      setSuccess(
        `تم تحديث حالة التوصيل إلى "${DELIVERY_STATUS_LABELS[nextStatus]}" ومزامنة حالة الطلب بنجاح.`,
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحديث حالة التوصيل.',
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const displayedList = activeTab === 'assigned' ? assigned : history;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>لوحة مسؤول التوصيل</h1>
          <p className="muted-text">
            مرحبًا {account?.name}. تابع الطلبات المسندة إليك وحدّث حالة التوصيل
            أولًا بأول.
          </p>
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => void loadData()}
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

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">إجمالي التوصيلات</span>
          <strong className="stat-value">{stats.total}</strong>
        </div>
        <div className="stat-card stat-info">
          <span className="stat-label">تم الإسناد</span>
          <strong className="stat-value">{stats.assigned}</strong>
        </div>
        <div className="stat-card stat-warning">
          <span className="stat-label">خرج للتوصيل</span>
          <strong className="stat-value">{stats.outForDelivery}</strong>
        </div>
        <div className="stat-card stat-success">
          <span className="stat-label">تم التسليم</span>
          <strong className="stat-value">{stats.delivered}</strong>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'assigned' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('assigned')}
        >
          الطلبات المسندة ({assigned.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'history' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          سجل التوصيلات المكتملة ({history.length})
        </button>
      </div>

      <div className="panel-card">
        {isLoading ? (
          <p className="muted-text">جاري تحميل الطلبات...</p>
        ) : displayedList.length === 0 ? (
          <div className="empty-state">
            {activeTab === 'assigned'
              ? 'لا توجد طلبات مسندة حاليًا.'
              : 'لا توجد توصيلات مكتملة أو ملغاة بعد.'}
          </div>
        ) : (
          <div className="cards-list">
            {displayedList.map((delivery) => {
              const isBusy = updatingId === delivery.deliveryId;
              return (
                <article key={delivery.deliveryId} className="item-card">
                  <div className="item-card-body">
                    <div className="item-meta">
                      <strong>طلب #{delivery.orderId}</strong>
                      <span className={getDeliveryBadgeClass(delivery.deliveryStatus)}>
                        {DELIVERY_STATUS_LABELS[delivery.deliveryStatus]}
                      </span>
                      <span className="muted-text">
                        التاريخ: {delivery.deliveryDate ?? delivery.order.orderDate}
                      </span>
                    </div>

                    <div className="delivery-summary-grid">
                      <div>
                        <span className="field-label">العميل:</span>{' '}
                        {delivery.customer.name}
                      </div>
                      <div>
                        <span className="field-label">الهاتف:</span>{' '}
                        <span dir="ltr">{delivery.customer.phone}</span>
                      </div>
                      <div>
                        <span className="field-label">الإجمالي:</span>{' '}
                        {delivery.order.orderTotal.toLocaleString('ar-YE')} ر.ي
                      </div>
                      <div className="full-width">
                        <span className="field-label">العنوان:</span>{' '}
                        {delivery.address.addressDetails}
                      </div>
                    </div>
                  </div>

                  <div className="item-actions">
                    <Link
                      to={`/delivery/${delivery.deliveryId}`}
                      className="btn-outline btn-sm"
                    >
                      عرض التفاصيل
                    </Link>

                    {delivery.deliveryStatus === 'ASSIGNED' && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={isBusy}
                        onClick={() =>
                          void handleStatusChange(
                            delivery.deliveryId,
                            'OUT_FOR_DELIVERY',
                          )
                        }
                      >
                        {isBusy ? 'جاري التحديث...' : 'بدء التوصيل'}
                      </button>
                    )}

                    {delivery.deliveryStatus === 'OUT_FOR_DELIVERY' && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={isBusy}
                        onClick={() =>
                          void handleStatusChange(
                            delivery.deliveryId,
                            'DELIVERED',
                          )
                        }
                      >
                        {isBusy ? 'جاري التأكيد...' : 'تأكيد التسليم'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
