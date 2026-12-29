import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { getDashboardStatsApi } from '@/features/admin/services/adminService';
import type { AdminDashboardStats } from '@/features/admin/types/admin.types';
import {
  DELIVERY_STATUS_LABELS,
  getDeliveryBadgeClass,
  ORDER_STATUS_LABELS,
} from '@/features/delivery/types/delivery.types';

const STATUS_COLORS: Record<string, string> = {
  PENDING_REVIEW: '#6b7280',
  ACCEPTED: '#2563eb',
  PREPARING: '#d97706',
  OUT_FOR_DELIVERY: '#0891b2',
  DELIVERED: '#059669',
  CANCELLED: '#dc2626',
};

export function AdminDashboardPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      setStats(await getDashboardStatsApi(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الإحصائيات.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  if (isLoading) {
    return (
      <div className="panel-card">
        <p className="muted-text">جاري تحميل إحصائيات لوحة التحكم...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="alert-error" role="alert">
        {error ?? 'لا توجد بيانات متاحة.'}
      </div>
    );
  }

  const maxOrderCount = Math.max(
    1,
    ...stats.orders.byStatus.map((item) => item.count),
  );
  const totalDeliveries = Math.max(1, stats.deliveries.total);
  const completedPct = Math.round(
    (stats.deliveries.completed / totalDeliveries) * 100,
  );
  const pendingPct = Math.round(
    (stats.deliveries.pending / totalDeliveries) * 100,
  );

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>لوحة التحكم الرئيسية</h1>
          <p className="muted-text">
            إحصائيات مباشرة من قاعدة بيانات PostgreSQL لمنصة مرسال.
          </p>
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => void loadStats()}
        >
          تحديث
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">إجمالي المستخدمين</span>
          <strong className="stat-value">{stats.users.total}</strong>
        </div>
        <div className="stat-card stat-info">
          <span className="stat-label">العملاء</span>
          <strong className="stat-value">{stats.users.customers}</strong>
        </div>
        <div className="stat-card stat-warning">
          <span className="stat-label">التجار</span>
          <strong className="stat-value">{stats.users.merchants}</strong>
        </div>
        <div className="stat-card stat-success">
          <span className="stat-label">مسؤولو التوصيل</span>
          <strong className="stat-value">
            {stats.users.deliveryPersonnel}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">إجمالي المنتجات</span>
          <strong className="stat-value">{stats.products.total}</strong>
        </div>
        <div className="stat-card stat-info">
          <span className="stat-label">إجمالي الطلبات</span>
          <strong className="stat-value">{stats.orders.total}</strong>
        </div>
        <div className="stat-card stat-success">
          <span className="stat-label">التوصيلات المكتملة</span>
          <strong className="stat-value">{stats.deliveries.completed}</strong>
        </div>
        <div className="stat-card stat-warning">
          <span className="stat-label">التوصيلات الجارية</span>
          <strong className="stat-value">{stats.deliveries.pending}</strong>
        </div>
      </div>

      <div className="charts-grid">
        <div className="panel-card">
          <h2 className="panel-title">توزيع الطلبات حسب الحالة</h2>
          {stats.orders.byStatus.length === 0 ? (
            <div className="empty-state">لا توجد طلبات مسجلة بعد.</div>
          ) : (
            <div className="bar-chart">
              {stats.orders.byStatus.map((item) => {
                const widthPct = Math.round((item.count / maxOrderCount) * 100);
                const color = STATUS_COLORS[item.status] ?? '#0f766e';
                const isActive = hoveredStatus === item.status;
                return (
                  <div
                    key={item.status}
                    className={`bar-row ${isActive ? 'bar-row-active' : ''}`}
                    onMouseEnter={() => setHoveredStatus(item.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                  >
                    <span className="bar-label">
                      {ORDER_STATUS_LABELS[item.status] ?? item.status}
                    </span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${widthPct}%`, backgroundColor: color }}
                      />
                    </div>
                    <strong className="bar-count">{item.count}</strong>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel-card">
          <h2 className="panel-title">نسبة إنجاز التوصيلات</h2>
          <div className="donut-wrapper">
            <div
              className="donut-chart"
              style={{
                background: `conic-gradient(#059669 0% ${completedPct}%, #d97706 ${completedPct}% ${
                  completedPct + pendingPct
                }%, #e5e7eb ${completedPct + pendingPct}% 100%)`,
              }}
              aria-label={`مكتمل ${completedPct}%، جاري ${pendingPct}%`}
            >
              <div className="donut-center">
                <strong>{completedPct}%</strong>
                <span>مكتمل</span>
              </div>
            </div>
            <div className="donut-legend">
              <div className="legend-item">
                <span className="dot dot-green" /> مكتملة:{' '}
                <strong>{stats.deliveries.completed}</strong>
              </div>
              <div className="legend-item">
                <span className="dot dot-amber" /> جارية (مسند/خرج):{' '}
                <strong>{stats.deliveries.pending}</strong>
              </div>
              <div className="legend-item">
                <span className="dot dot-gray" /> ملغاة:{' '}
                <strong>{stats.deliveries.cancelled}</strong>
              </div>
              <div className="legend-item">
                إجمالي قيمة الطلبات:{' '}
                <strong>
                  {stats.orders.totalRevenue.toLocaleString('ar-YE')} ر.ي
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="section-title-row">
          <h2 className="panel-title">أحدث الطلبات</h2>
          <Link to="/admin/orders" className="btn-outline btn-sm">
            عرض جميع الطلبات
          </Link>
        </div>
        {stats.recentOrders.length === 0 ? (
          <div className="empty-state">لا توجد طلبات حتى الآن.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الطلب</th>
                  <th>العميل</th>
                  <th>التاجر</th>
                  <th>التاريخ</th>
                  <th>الإجمالي</th>
                  <th>حالة الطلب</th>
                  <th>حالة التوصيل</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((o) => (
                  <tr key={o.orderId}>
                    <td>#{o.orderId}</td>
                    <td>{o.customerName}</td>
                    <td>{o.merchantName}</td>
                    <td>{o.orderDate}</td>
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
