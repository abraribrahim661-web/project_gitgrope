import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../authentication/hooks/use-auth';
import '../../payments-tracking.css';
import { formatYemeniRial } from '../../payments/validation/payment-validation';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../components/order-status-badge';
import { fetchOrdersList } from '../services/order-tracking-api';
import type { OrderStatus, OrderTrackingView } from '../types/order-tracking.types';
import {
  ORDER_LIFECYCLE_STAGES,
  ORDER_STATUS_LABELS,
} from '../types/order-tracking.types';

const POLL_INTERVAL_MS = 15_000;

export function OrdersListPage() {
  const { authorizedRequest } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [orders, setOrders] = useState<OrderTrackingView[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const loadOrders = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await fetchOrdersList(
          authorizedRequest,
          selectedStatus === 'ALL' ? undefined : selectedStatus,
        );
        setOrders(data);
        setLastSyncedAt(new Date());
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : 'تعذر تحميل قائمة الطلبات',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authorizedRequest, selectedStatus],
  );

  useEffect(() => {
    void loadOrders(false);
  }, [loadOrders]);

  // Real-time background synchronization while tab is visible and active orders exist
  useEffect(() => {
    const hasActiveOrders = orders.some(
      (o) => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED',
    );
    if (!hasActiveOrders) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadOrders(true);
      }
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [orders, loadOrders]);

  return (
    <div className="mt-shell">
      <header className="mt-header">
        <div className="mt-header-inner">
          <div className="mt-header-start">
            <Link to="/" className="mt-back-btn" aria-label="الرئيسية">
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
                arrow_forward
              </span>
            </Link>
            <div>
              <h1 className="mt-header-title">الطلبات ومتابعة الحالة</h1>
            </div>
          </div>

          <button
            type="button"
            className="mt-btn mt-btn-secondary mt-btn-sm"
            onClick={() => void loadOrders(true)}
            disabled={refreshing}
          >
            <span
              className={`material-symbols-outlined ${refreshing ? 'mt-spin-fast' : ''}`}
              style={{ fontSize: 16 }}
            >
              refresh
            </span>
            <span>تحديث</span>
          </button>
        </div>
      </header>

      <main className="mt-main">
        {/* Live Sync & Status Filter Bar */}
        <div className="mt-section-head" style={{ flexWrap: 'wrap' }}>
          <span className="mt-pill mt-pill-primary">
            <span className="mt-pulse-dot" />
            <span>
              تزامن فوري مع الخادم
              {lastSyncedAt
                ? ` • ${lastSyncedAt.toLocaleTimeString('ar-YE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
            </span>
          </span>
          <span className="mt-num">{orders.length} طلب</span>
        </div>

        <nav className="mt-chip-row" aria-label="تصفية حسب حالة الطلب">
          <button
            type="button"
            className={`mt-chip ${selectedStatus === 'ALL' ? 'is-active' : ''}`}
            onClick={() => setSelectedStatus('ALL')}
          >
            الكل
          </button>
          {ORDER_LIFECYCLE_STAGES.map((status) => (
            <button
              key={status}
              type="button"
              className={`mt-chip ${selectedStatus === status ? 'is-active' : ''}`}
              onClick={() => setSelectedStatus(status)}
            >
              {ORDER_STATUS_LABELS[status]}
            </button>
          ))}
        </nav>

        {error && (
          <div className="mt-banner mt-banner-error" role="alert">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              error
            </span>
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="mt-card mt-empty">
            <span
              className="material-symbols-outlined mt-spin-fast"
              style={{ fontSize: 32, color: 'var(--mt-primary)' }}
            >
              progress_activity
            </span>
            <span>جارٍ تحميل الطلبات وحالاتها...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-card mt-empty">
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 40, color: 'var(--mt-outline-variant)' }}
            >
              receipt_long
            </span>
            <strong style={{ color: 'var(--mt-on-surface)' }}>
              لا توجد طلبات مطابقة
            </strong>
            <span style={{ fontSize: 13 }}>
              {selectedStatus === 'ALL'
                ? 'لم يتم العثور على طلبات مرتبطة بحسابك حالياً.'
                : `لا توجد طلبات في حالة «${ORDER_STATUS_LABELS[selectedStatus]}».`}
            </span>
          </div>
        ) : (
          <div className="mt-orders-grid">
            {orders.map((order) => {
              const canPay =
                !order.isPaid &&
                order.orderStatus !== 'CANCELLED' &&
                order.orderStatus !== 'DELIVERED';

              return (
                <article key={order.id} className="mt-card mt-order-card">
                  <div className="mt-order-card-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 18, color: 'var(--mt-primary)' }}
                      >
                        receipt_long
                      </span>
                      <strong className="mt-num" dir="ltr">
                        #{order.orderNumber}
                      </strong>
                    </div>
                    <OrderStatusBadge status={order.orderStatus} showPulse />
                  </div>

                  <div
                    className="mt-card-soft"
                    style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                  >
                    <div className="mt-order-card-row">
                      <span
                        style={{
                          fontSize: 12,
                          color: 'var(--mt-on-surface-variant)',
                        }}
                      >
                        {order.district} • {order.items.length} أصناف
                      </span>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                    <div className="mt-order-card-row">
                      <span
                        className="mt-num"
                        style={{
                          fontSize: 11,
                          color: 'var(--mt-on-surface-variant)',
                        }}
                      >
                        {new Date(order.orderDate).toLocaleString('ar-YE')}
                      </span>
                      <strong
                        className="mt-num"
                        style={{ fontSize: 17, color: 'var(--mt-primary)' }}
                      >
                        {formatYemeniRial(order.orderTotal)}{' '}
                        <small style={{ fontSize: 11 }}>ر.ي</small>
                      </strong>
                    </div>
                  </div>

                  <div className="mt-actions-row">
                    <Link
                      to={`/orders/${order.id}`}
                      className="mt-btn mt-btn-secondary mt-btn-sm"
                      style={{ flex: 1 }}
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 16 }}
                      >
                        timeline
                      </span>
                      <span>متابعة الطلب</span>
                    </Link>

                    {canPay && (
                      <Link
                        to={`/payments/${order.id}`}
                        className="mt-btn mt-btn-primary mt-btn-sm"
                        style={{ flex: 1 }}
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 16 }}
                        >
                          account_balance_wallet
                        </span>
                        <span>الدفع الآن</span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
