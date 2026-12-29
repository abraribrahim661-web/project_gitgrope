import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ROLE_LABELS_AR } from '@/features/auth/types/auth.types';
import { ORDER_STATUS_LABELS } from '@/features/delivery/types/delivery.types';
import { getAdminReportsApi } from '../services/adminService';
import type { AdminReportsData } from '../types/admin.types';

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csv], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminReportsPage() {
  const { token } = useAuth();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<AdminReportsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(
    async (fromDate = from, toDate = to) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        setReport(
          await getAdminReportsApi(token, {
            from: fromDate || undefined,
            to: toDate || undefined,
          }),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تحميل التقارير.');
      } finally {
        setIsLoading(false);
      }
    },
    [token, from, to],
  );

  useEffect(() => {
    void loadReports('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function handleExportOrdersCsv() {
    if (!report) return;
    downloadCsv(
      'mersal-orders-report.csv',
      ['الحالة', 'عدد الطلبات', 'إجمالي المبلغ (ر.ي)'],
      report.ordersReport.byStatus.map((item) => [
        ORDER_STATUS_LABELS[item.status] ?? item.status,
        String(item.count),
        String(item.totalAmount),
      ]),
    );
  }

  function handleExportDeliveryCsv() {
    if (!report) return;
    downloadCsv(
      'mersal-delivery-performance.csv',
      ['المندوب', 'الهاتف', 'الإجمالي', 'مسند', 'خرج للتوصيل', 'تم التسليم', 'ملغي', 'نسبة الإنجاز %'],
      report.deliveryPerformanceReport.map((p) => [
        p.deliveryPersonName,
        p.phone,
        String(p.totalAssigned),
        String(p.assigned),
        String(p.outForDelivery),
        String(p.delivered),
        String(p.cancelled),
        String(p.completionRate),
      ]),
    );
  }

  return (
    <section className="page-container">
      <div className="page-header no-print">
        <div>
          <h1>التقارير والإحصائيات</h1>
          <p className="muted-text">
            تقارير المستخدمين والتجار والطلبات وأداء التوصيل المحسوبة مباشرة من
            قاعدة البيانات (مع دعم الطباعة والتصدير CSV كميزة مساندة).
          </p>
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => window.print()}
        >
          طباعة التقرير
        </button>
      </div>

      <div className="panel-card no-print">
        <div className="filter-bar">
          <div className="inline-date">
            <label htmlFor="from-date">من:</label>
            <input
              id="from-date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="inline-date">
            <label htmlFor="to-date">إلى:</label>
            <input
              id="to-date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => void loadReports(from, to)}
          >
            تطبيق الفلتر
          </button>
          <button
            type="button"
            className="btn-outline btn-sm"
            onClick={() => {
              setFrom('');
              setTo('');
              void loadReports('', '');
            }}
          >
            إعادة ضبط
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      {isLoading || !report ? (
        <div className="panel-card">
          <p className="muted-text">جاري تحميل التقارير...</p>
        </div>
      ) : (
        <>
          <div className="panel-card">
            <h2 className="panel-title">تقرير المستخدمين حسب الدور</h2>
            <div className="stats-grid">
              {report.usersReport.map((item) => (
                <div key={item.accountType} className="stat-card">
                  <span className="stat-label">
                    {ROLE_LABELS_AR[item.accountType]}
                  </span>
                  <strong className="stat-value">{item.count}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <div className="section-title-row">
              <h2 className="panel-title">تقرير الطلبات</h2>
              <button
                type="button"
                className="btn-outline btn-sm no-print"
                onClick={handleExportOrdersCsv}
              >
                تصدير CSV
              </button>
            </div>
            <p className="muted-text" style={{ marginBottom: '1rem' }}>
              إجمالي الطلبات: <strong>{report.ordersReport.totalOrders}</strong>{' '}
              | إجمالي القيمة:{' '}
              <strong>
                {report.ordersReport.totalRevenue.toLocaleString('ar-YE')} ر.ي
              </strong>{' '}
              | قيمة الطلبات المسلّمة:{' '}
              <strong>
                {report.ordersReport.deliveredRevenue.toLocaleString('ar-YE')}{' '}
                ر.ي
              </strong>
            </p>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الحالة</th>
                    <th>عدد الطلبات</th>
                    <th>إجمالي المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {report.ordersReport.byStatus.map((item) => (
                    <tr key={item.status}>
                      <td>{ORDER_STATUS_LABELS[item.status] ?? item.status}</td>
                      <td>{item.count}</td>
                      <td>{item.totalAmount.toLocaleString('ar-YE')} ر.ي</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel-card">
            <h2 className="panel-title">تقرير التجار</h2>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>التاجر</th>
                    <th>المنتجات</th>
                    <th>الطلبات</th>
                    <th>الطلبات المسلّمة</th>
                    <th>إجمالي المبيعات</th>
                  </tr>
                </thead>
                <tbody>
                  {report.merchantsReport.map((m) => (
                    <tr key={m.merchantId}>
                      <td>{m.merchantName}</td>
                      <td>{m.productsCount}</td>
                      <td>{m.ordersCount}</td>
                      <td>{m.deliveredOrdersCount}</td>
                      <td>{m.totalRevenue.toLocaleString('ar-YE')} ر.ي</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel-card">
            <div className="section-title-row">
              <h2 className="panel-title">تقرير أداء التوصيل</h2>
              <button
                type="button"
                className="btn-outline btn-sm no-print"
                onClick={handleExportDeliveryCsv}
              >
                تصدير CSV
              </button>
            </div>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>مسؤول التوصيل</th>
                    <th>الهاتف</th>
                    <th>الإجمالي</th>
                    <th>مسند</th>
                    <th>خرج للتوصيل</th>
                    <th>مكتمل</th>
                    <th>ملغي</th>
                    <th>نسبة الإنجاز</th>
                  </tr>
                </thead>
                <tbody>
                  {report.deliveryPerformanceReport.map((p) => (
                    <tr key={p.deliveryPersonId}>
                      <td>{p.deliveryPersonName}</td>
                      <td dir="ltr">{p.phone}</td>
                      <td>{p.totalAssigned}</td>
                      <td>{p.assigned}</td>
                      <td>{p.outForDelivery}</td>
                      <td>{p.delivered}</td>
                      <td>{p.cancelled}</td>
                      <td>
                        <span className="badge badge-success">
                          {p.completionRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
