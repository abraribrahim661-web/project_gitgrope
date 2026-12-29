import { AlertTriangle, Check, PackageCheck, RefreshCw, Store, Truck, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ActiveUser } from '../../../services/api/http-client';
import { OrderCard } from '../components/order-card';
import { RejectOrderModal } from '../components/reject-order-modal';
import {
  acceptOrderApi,
  fetchMerchantOrders,
  rejectOrderApi,
  updateOrderStatusApi,
} from '../services/order-api';
import type { OrderDto, OrderStatus } from '../types/order.types';

interface MerchantOrdersPageProps {
  user: ActiveUser | null;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function MerchantOrdersPage({ user, onNotify }: MerchantOrdersPageProps) {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<OrderDto | null>(null);

  const load = useCallback(async () => {
    if (!user || (user.role !== 'MERCHANT' && user.role !== 'ADMIN')) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMerchantOrders();
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل طلبات التاجر.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAccept(orderId: number) {
    setBusyId(orderId);
    try {
      await acceptOrderApi(orderId);
      onNotify('success', 'تم قبول الطلب وخصم الكميات المتاحة بنجاح.');
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'تعذر قبول الطلب.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(reason: string) {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await rejectOrderApi(rejectTarget.id, reason);
      onNotify('success', 'تم رفض الطلب وإبلاغ العميل بالسبب.');
      setRejectTarget(null);
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'تعذر رفض الطلب.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusUpdate(orderId: number, status: OrderStatus, successText: string) {
    setBusyId(orderId);
    try {
      await updateOrderStatusApi(orderId, status);
      onNotify('success', successText);
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'تعذر تحديث حالة الطلب.');
    } finally {
      setBusyId(null);
    }
  }

  if (!user || (user.role !== 'MERCHANT' && user.role !== 'ADMIN')) {
    return (
      <div className="card empty-state commerce-screen orders-screen">
        <Store size={44} />
        <h3>لوحة إدارة طلبات التاجر</h3>
        <p>يرجى تسجيل الدخول بحساب تاجر لمراجعة الطلبات الواردة وقبولها أو رفضها.</p>
      </div>
    );
  }

  return (
    <section className="commerce-screen orders-screen merchant-orders-screen">
      <div className="page-header">
        <div>
          <h2 className="page-title">الطلبات الواردة — {user.name}</h2>
          <p className="page-desc">راجع الطلبات الجديدة واقبلها أو ارفضها مع توضيح السبب، وحدّث مراحل التجهيز والتوصيل.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>
          <RefreshCw size={15} />
          <span>تحديث الطلبات</span>
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="card empty-state">
          <p>جاري تحميل الطلبات الواردة...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="card empty-state">
          <Store size={44} />
          <h3>لا توجد طلبات واردة حالياً</h3>
          <p>عندما يرسل عميل طلباً يحتوي على منتجاتك سيظهر هنا فوراً.</p>
        </div>
      ) : (
        <div className="orders-stack">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              viewMode="merchant"
              actions={
                <>
                  {order.orderStatus === 'PENDING_REVIEW' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === order.id}
                        onClick={() => void handleAccept(order.id)}
                      >
                        <Check size={16} />
                        <span>قبول الطلب</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        disabled={busyId === order.id}
                        onClick={() => setRejectTarget(order)}
                      >
                        <X size={16} />
                        <span>رفض مع ذكر السبب</span>
                      </button>
                    </>
                  )}
                  {order.orderStatus === 'ACCEPTED' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === order.id}
                      onClick={() =>
                        void handleStatusUpdate(order.id, 'PREPARING', 'تم تحويل الطلب إلى «قيد التجهيز».')
                      }
                    >
                      <PackageCheck size={16} />
                      <span>بدء التجهيز</span>
                    </button>
                  )}
                  {order.orderStatus === 'PREPARING' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === order.id}
                      onClick={() =>
                        void handleStatusUpdate(order.id, 'OUT_FOR_DELIVERY', 'تم تحديث الطلب إلى «خرج للتوصيل».')
                      }
                    >
                      <Truck size={16} />
                      <span>خرج للتوصيل</span>
                    </button>
                  )}
                  {order.orderStatus === 'OUT_FOR_DELIVERY' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === order.id}
                      onClick={() =>
                        void handleStatusUpdate(order.id, 'DELIVERED', 'تم تأكيد تسليم الطلب للعميل.')
                      }
                    >
                      <Check size={16} />
                      <span>تم التسليم</span>
                    </button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}

      {rejectTarget && (
        <RejectOrderModal
          orderNumber={rejectTarget.orderNumber}
          submitting={busyId === rejectTarget.id}
          onClose={() => setRejectTarget(null)}
          onConfirm={handleReject}
        />
      )}
    </section>
  );
}
