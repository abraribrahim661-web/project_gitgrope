import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ORDER_STATUS_LABELS } from '@/features/delivery/types/delivery.types';
import {
  getAdminMerchantDetailsApi,
  listAdminMerchantsApi,
} from '../services/adminService';
import type {
  AdminMerchantDetails,
  AdminMerchantSummary,
} from '../types/admin.types';

export function AdminMerchantsPage() {
  const { token } = useAuth();
  const [merchants, setMerchants] = useState<AdminMerchantSummary[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminMerchantDetails | null>(null);

  const loadMerchants = useCallback(
    async (query = '') => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        setMerchants(await listAdminMerchantsApi(token, query));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تحميل التجار.');
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void loadMerchants('');
  }, [loadMerchants]);

  async function openDetails(merchantId: number) {
    if (!token) return;
    setError(null);
    try {
      setDetails(await getAdminMerchantDetailsApi(token, merchantId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل تفاصيل التاجر.',
      );
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>إدارة التجار</h1>
          <p className="muted-text">
            استعراض التجار المسجلين ومتابعة منتجاتهم وطلباتهم وإجمالي مبيعاتهم.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="panel-card">
        <div className="filter-bar">
          <input
            type="search"
            placeholder="بحث باسم التاجر أو الهاتف أو البريد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => void loadMerchants(search)}
          >
            بحث
          </button>
        </div>

        {isLoading ? (
          <p className="muted-text">جاري التحميل...</p>
        ) : merchants.length === 0 ? (
          <div className="empty-state">لا يوجد تجار مسجلون مطابقون.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>اسم التاجر</th>
                  <th>الهاتف</th>
                  <th>المنتجات</th>
                  <th>الطلبات</th>
                  <th>إجمالي المبيعات</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {merchants.map((m) => (
                  <tr key={m.accountId}>
                    <td>#{m.accountId}</td>
                    <td>{m.name}</td>
                    <td dir="ltr">{m.phone}</td>
                    <td>{m.productCount}</td>
                    <td>{m.orderCount}</td>
                    <td>{m.totalSales.toLocaleString('ar-YE')} ر.ي</td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => void openDetails(m.accountId)}
                      >
                        مراقبة المتجر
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
            <h2 className="panel-title">تفاصيل التاجر: {details.name}</h2>
            <p className="muted-text">
              الهاتف: <span dir="ltr">{details.phone}</span> | المنتجات:{' '}
              {details.productCount} | الطلبات: {details.orderCount}
            </p>

            <h3>المنتجات ({details.products.length})</h3>
            {details.products.length === 0 ? (
              <div className="empty-state">لا توجد منتجات لهذا التاجر.</div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>المنتج</th>
                      <th>القسم</th>
                      <th>السعر</th>
                      <th>الكمية</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.products.map((p) => (
                      <tr key={p.productId}>
                        <td>{p.productName}</td>
                        <td>{p.categoryName}</td>
                        <td>{p.price.toLocaleString('ar-YE')} ر.ي</td>
                        <td>{p.availableQuantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3>الطلبات ({details.orders.length})</h3>
            {details.orders.length === 0 ? (
              <div className="empty-state">لا توجد طلبات لهذا التاجر.</div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>الطلب</th>
                      <th>العميل</th>
                      <th>التاريخ</th>
                      <th>الإجمالي</th>
                      <th>الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.orders.map((o) => (
                      <tr key={o.orderId}>
                        <td>#{o.orderId}</td>
                        <td>{o.customerName}</td>
                        <td>{o.orderDate}</td>
                        <td>{o.orderTotal.toLocaleString('ar-YE')} ر.ي</td>
                        <td>
                          {ORDER_STATUS_LABELS[o.orderStatus] ?? o.orderStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="modal-actions">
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
