import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../authentication/hooks/use-auth';
import '../../payments-tracking.css';
import { formatYemeniRial } from '../../payments/validation/payment-validation';
import { OrderItemsCard } from '../components/order-items-card';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../components/order-status-badge';
import { OrderTimeline } from '../components/order-timeline';
import { StatusUpdatePanel } from '../components/status-update-panel';
import {
  cancelOrderApi,
  fetchOrderTracking,
  updateOrderStatusApi,
} from '../services/order-tracking-api';
import type { OrderStatus, OrderTrackingView } from '../types/order-tracking.types';
import { ORDER_STATUS_LABELS } from '../types/order-tracking.types';

const POLL_INTERVAL_MS = 15_000;

export function OrderTrackingPage() {
  const { orderId: orderIdParam } = useParams<{ orderId: string }>();
  const { account, authorizedRequest } = useAuth();
  const orderId = Number(orderIdParam);

  const [order, setOrder] = useState<OrderTrackingView | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!Number.isInteger(orderId) || orderId <= 0) {
        setError('رقم الطلب غير صحيح');
        setLoading(false);
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await fetchOrderTracking(authorizedRequest, orderId);
        setOrder(data);
        setLastSyncedAt(new Date());
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : 'تعذر تحميل تفاصيل متابعة الطلب',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authorizedRequest, orderId],
  );

  useEffect(() => {
    void loadOrder(false);
  }, [loadOrder]);

  // Real-time sync with backend while order is still active
  useEffect(() => {
    if (
      !order ||
      order.orderStatus === 'DELIVERED' ||
      order.orderStatus === 'CANCELLED'
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadOrder(true);
      }
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [order, loadOrder]);

  async function handleUpdateStatus(payload: {
    status: OrderStatus;
    note?: string;
    rejectionReason?: string;
  }): Promise<boolean> {
    if (!order) return false;
    setUpdating(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await updateOrderStatusApi(
        authorizedRequest,
        order.id,
        payload,
      );
      setOrder(updated);
      setLastSyncedAt(new Date());
      setFeedback(
        `تم تحديث حالة الطلب بنجاح إلى «${ORDER_STATUS_LABELS[updated.orderStatus]}».`,
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة الطلب');
      return false;
    } finally {
      setUpdating(false);
    }
  }

  async function handleCancelOrder(reason?: string): Promise<boolean> {
    if (!order) return false;
    setUpdating(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await cancelOrderApi(authorizedRequest, order.id, reason);
      setOrder(updated);
      setLastSyncedAt(new Date());
      setFeedback('تم إلغاء الطلب وتحديث حالته من الخادم.');
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إلغاء الطلب');
      return false;
    } finally {
      setUpdating(false);
    }
  }

  function handleCopyOrderNumber() {
    if (!order) return;
    void navigator.clipboard?.writeText(order.orderNumber).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="mt-shell">
      <header className="mt-header">
        <div className="mt-header-inner">
          <div className="mt-header-start">
            <Link to="/orders" className="mt-back-btn" aria-label="العودة للطلبات">
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
                arrow_forward
              </span>
            </Link>
            <h1 className="mt-header-title">
              {order ? `متابعة الطلب #${order.orderNumber}` : 'متابعة حالة الطلب'}
            </h1>
          </div>

          <div className="mt-actions-row">
            <span className="mt-pill mt-pill-primary">
              <span className="mt-pulse-dot" />
              <span>تحديث فوري</span>
            </span>
            <button
              type="button"
              className="mt-btn mt-btn-secondary mt-btn-sm"
              onClick={() => void loadOrder(true)}
              disabled={refreshing}
            >
              <span
                className={`material-symbols-outlined ${refreshing ? 'mt-spin-fast' : ''}`}
                style={{ fontSize: 16 }}
              >
                refresh
              </span>
              <span>مزامنة</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mt-main">
        {loading ? (
          <div className="mt-card mt-empty">
            <span
              className="material-symbols-outlined mt-spin-fast"
              style={{ fontSize: 32, color: 'var(--mt-primary)' }}
            >
              progress_activity
            </span>
            <span>جارٍ تحميل بيانات تتبع الطلب...</span>
          </div>
        ) : !order ? (
          <div className="mt-card mt-empty">
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 38, color: 'var(--mt-error)' }}
            >
              error
            </span>
            <span>{error ?? 'الطلب غير موجود'}</span>
            <Link to="/orders" className="mt-btn mt-btn-secondary mt-btn-sm">
              العودة إلى قائمة الطلبات
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-banner mt-banner-error" role="alert">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  warning
                </span>
                <p>{error}</p>
              </div>
            )}

            {feedback && (
              <div className="mt-banner mt-banner-success" role="status">
                <span
                  className="material-symbols-outlined mt-icon-fill"
                  style={{ fontSize: 20, color: 'var(--mt-primary-container)' }}
                >
                  check_circle
                </span>
                <p>{feedback}</p>
              </div>
            )}

            {/* Order Hero Summary Header (Stitch 1 & 7) */}
            <section className="mt-card">
              <div className="mt-order-card-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
                      طلب رقم <span dir="ltr">#{order.orderNumber}</span>
                    </h2>
                    <button
                      type="button"
                      className="mt-btn mt-btn-secondary mt-btn-sm"
                      style={{ height: 28, padding: '0 8px', fontSize: 11 }}
                      onClick={handleCopyOrderNumber}
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 14 }}
                      >
                        {copied ? 'check' : 'content_copy'}
                      </span>
                      <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                    <OrderStatusBadge status={order.orderStatus} showPulse />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                  <div
                    className="mt-num"
                    style={{ fontSize: 12, color: 'var(--mt-on-surface-variant)' }}
                  >
                    تاريخ الإنشاء:{' '}
                    {new Date(order.orderDate).toLocaleString('ar-YE')} •{' '}
                    {order.district}
                    {lastSyncedAt && (
                      <>
                        {' '}
                        • آخر مزامنة:{' '}
                        {lastSyncedAt.toLocaleTimeString('ar-YE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </>
                    )}
                  </div>
                </div>

                <div
                  className="mt-card-soft"
                  style={{ minWidth: 150, textAlign: 'center' }}
                >
                  <div
                    style={{ fontSize: 11, color: 'var(--mt-on-surface-variant)' }}
                  >
                    المبلغ الإجمالي
                  </div>
                  <strong
                    className="mt-num"
                    style={{ fontSize: 22, color: 'var(--mt-primary)' }}
                  >
                    {formatYemeniRial(order.orderTotal)}{' '}
                    <small style={{ fontSize: 12 }}>ر.ي</small>
                  </strong>
                </div>
              </div>

              {order.orderStatus === 'CANCELLED' && order.rejectionReason && (
                <div
                  className="mt-banner mt-banner-error"
                  style={{ marginTop: 14 }}
                >
                  <span
                    className="material-symbols-outlined mt-icon-fill"
                    style={{ fontSize: 20 }}
                  >
                    cancel
                  </span>
                  <div>
                    <h4>سبب إلغاء / رفض الطلب</h4>
                    <p>{order.rejectionReason}</p>
                  </div>
                </div>
              )}
            </section>

            {/* 6-Stage Responsive Timeline */}
            <OrderTimeline
              currentStatus={order.orderStatus}
              statusHistory={order.statusHistory}
              rejectionReason={order.rejectionReason}
            />

            {/* Two-Column Split Details Grid (Desktop matches Stitch 7) */}
            <div className="mt-tracking-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <OrderItemsCard order={order} />

                {/* Full Status History Audit Log */}
                <section className="mt-card" aria-label="سجل تغييرات حالة الطلب">
                  <div className="mt-section-head" style={{ marginBottom: 12 }}>
                    <h2
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 19, color: 'var(--mt-primary)' }}
                      >
                        history
                      </span>
                      <span>سجل تحديثات الحالة</span>
                    </h2>
                    <span className="mt-num">
                      {order.statusHistory.length} تحديثات
                    </span>
                  </div>

                  {order.statusHistory.length === 0 ? (
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13,
                        color: 'var(--mt-on-surface-variant)',
                      }}
                    >
                      لا توجد سجلات تاريخية بعد.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {order.statusHistory.map((entry) => (
                        <div key={entry.id} className="mt-card-soft">
                          <div className="mt-order-card-row">
                            <OrderStatusBadge status={entry.status} />
                            <span
                              className="mt-num"
                              style={{
                                fontSize: 11,
                                color: 'var(--mt-on-surface-variant)',
                              }}
                            >
                              {new Date(entry.createdAt).toLocaleString('ar-YE')}
                            </span>
                          </div>
                          {entry.note && (
                            <p style={{ margin: '6px 0 0', fontSize: 12 }}>
                              {entry.note}
                            </p>
                          )}
                          {entry.changedByName && (
                            <div
                              style={{
                                marginTop: 4,
                                fontSize: 11,
                                color: 'var(--mt-on-surface-variant)',
                              }}
                            >
                              بواسطة: {entry.changedByName}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Side Column: Parties, Address & Role-Based Status Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {account && (
                  <StatusUpdatePanel
                    order={order}
                    userRole={account.accountType}
                    updating={updating}
                    onUpdateStatus={handleUpdateStatus}
                    onCancelOrder={handleCancelOrder}
                  />
                )}

                <section className="mt-card" aria-label="بيانات العميل وعنوان التوصيل">
                  <div className="mt-section-head" style={{ marginBottom: 12 }}>
                    <h2
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span
                        className="material-symbols-outlined mt-icon-fill"
                        style={{ fontSize: 18, color: 'var(--mt-primary)' }}
                      >
                        location_on
                      </span>
                      <span>بيانات العميل والتوصيل</span>
                    </h2>
                  </div>

                  <div className="mt-party-row" style={{ marginBottom: 12 }}>
                    <div className="mt-avatar">{order.customer.name.charAt(0)}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {order.customer.name}
                      </div>
                      <div
                        className="mt-num"
                        dir="ltr"
                        style={{
                          fontSize: 12,
                          color: 'var(--mt-on-surface-variant)',
                          textAlign: 'right',
                        }}
                      >
                        {order.customer.phone}
                      </div>
                    </div>
                  </div>

                  <div className="mt-card-soft">
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--mt-primary)',
                        marginBottom: 4,
                      }}
                    >
                      عنوان التسليم — {order.district}
                    </div>
                    <div style={{ fontSize: 13 }}>{order.addressDetails}</div>
                  </div>
                </section>

                <section className="mt-card" aria-label="بيانات المتجر المورد">
                  <div className="mt-section-head" style={{ marginBottom: 10 }}>
                    <h2>بيانات المتجر</h2>
                    <span className="mt-pill mt-pill-neutral">معتمد</span>
                  </div>
                  <div className="mt-party-row">
                    <div className="mt-avatar is-green">
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 21 }}
                      >
                        storefront
                      </span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {order.merchant.name}
                      </div>
                      <div
                        className="mt-num"
                        dir="ltr"
                        style={{
                          fontSize: 12,
                          color: 'var(--mt-on-surface-variant)',
                          textAlign: 'right',
                        }}
                      >
                        {order.merchant.phone}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="mt-card" aria-label="بيانات مندوب التوصيل">
                  <div className="mt-section-head" style={{ marginBottom: 10 }}>
                    <h2>مندوب التوصيل</h2>
                    <span
                      className={`mt-pill ${order.deliveryPerson ? 'mt-pill-primary' : 'mt-pill-neutral'}`}
                    >
                      {order.deliveryPerson ? 'مخصص للطلب' : 'بانتظار الإسناد'}
                    </span>
                  </div>
                  {order.deliveryPerson ? (
                    <div className="mt-party-row">
                      <div className="mt-avatar is-green">
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 21 }}
                        >
                          two_wheeler
                        </span>
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {order.deliveryPerson.name}
                        </div>
                        <div
                          className="mt-num"
                          dir="ltr"
                          style={{
                            fontSize: 12,
                            color: 'var(--mt-on-surface-variant)',
                            textAlign: 'right',
                          }}
                        >
                          {order.deliveryPerson.phone}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13,
                        color: 'var(--mt-on-surface-variant)',
                      }}
                    >
                      سيظهر اسم ورقم مندوب التوصيل فور إسناد الطلب.
                    </p>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
