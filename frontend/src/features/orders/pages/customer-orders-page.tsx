import { AlertTriangle, Bell, ClipboardList, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ActiveUser } from '../../../services/api/http-client';
import { formatDateTime } from '../../../utils/format';
import { OrderCard } from '../components/order-card';
import {
  cancelOrderApi,
  fetchCustomerOrders,
  fetchNotifications,
} from '../services/order-api';
import type { NotificationDto, OrderDto } from '../types/order.types';

interface CustomerOrdersPageProps {
  user: ActiveUser | null;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function CustomerOrdersPage({ user, onNotify }: CustomerOrdersPageProps) {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!user || user.role !== 'CUSTOMER') return;
    setLoading(true);
    setError(null);
    try {
      const [orderData, notifData] = await Promise.all([
        fetchCustomerOrders(),
        fetchNotifications(),
      ]);
      setOrders(orderData);
      setNotifications(notifData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الطلبات.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCancel(orderId: number) {
    setBusyId(orderId);
    try {
      await cancelOrderApi(orderId);
      onNotify('success', 'تم إلغاء الطلب بنجاح.');
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'تعذر إلغاء الطلب.');
    } finally {
      setBusyId(null);
    }
  }

  if (!user || user.role !== 'CUSTOMER') {
    return (
      <div className="card empty-state commerce-screen orders-screen">
        <ClipboardList size={44} />
        <h3>هذه الصفحة مخصصة لمتابعة طلبات العميل</h3>
        <p>يرجى تسجيل الدخول بحساب عميل لعرض طلباتك وحالاتها.</p>
      </div>
    );
  }

  return (
    <section className="commerce-screen orders-screen customer-orders-screen">
      <div className="page-header">
        <div>
          <h2 className="page-title">طلباتي</h2>
          <p className="page-desc">تابع آخر حالة مسجلة لطلباتك من المراجعة حتى التسليم.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>
          <RefreshCw size={15} />
          <span>تحديث الحالات</span>
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {notifications.length > 0 && (
        <div style={{ marginBottom: 22 }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '1rem', margin: '0 0 10px' }}>
            <Bell size={17} color="var(--primary)" />
            أحدث إشعارات الطلبات
          </h3>
          <div className="notif-list">
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="notif-item">
                <span>{n.message}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                  {formatDateTime(n.notificationDate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="card empty-state">
          <p>جاري تحميل الطلبات...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="card empty-state">
          <ClipboardList size={44} />
          <h3>لا توجد طلبات حتى الآن</h3>
          <p>عند تأكيد طلبك من السلة سيظهر هنا مع رقم خاص ومراحل المتابعة.</p>
        </div>
      ) : (
        <div className="orders-stack">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              viewMode="customer"
              actions={
                order.orderStatus === 'PENDING_REVIEW' ? (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    disabled={busyId === order.id}
                    onClick={() => void handleCancel(order.id)}
                  >
                    {busyId === order.id ? 'جاري الإلغاء...' : 'إلغاء الطلب'}
                  </button>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
