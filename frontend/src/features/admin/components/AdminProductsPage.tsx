import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  deleteAdminProductApi,
  listAdminCategoriesApi,
  listAdminMerchantsApi,
  listAdminProductsApi,
  updateAdminProductApi,
} from '../services/adminService';
import type {
  AdminCategoryOption,
  AdminMerchantSummary,
  AdminProductSummary,
} from '../types/admin.types';

export function AdminProductsPage() {
  const { token } = useAuth();
  const [products, setProducts] = useState<AdminProductSummary[]>([]);
  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [merchants, setMerchants] = useState<AdminMerchantSummary[]>([]);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [merchantId, setMerchantId] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminProductSummary | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editQty, setEditQty] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AdminProductSummary | null>(
    null,
  );

  const loadProducts = useCallback(
    async (
      q = search,
      cat = categoryId,
      mer = merchantId,
    ) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        setProducts(
          await listAdminProductsApi(token, {
            search: q,
            categoryId: cat ? Number(cat) : undefined,
            merchantId: mer ? Number(mer) : undefined,
          }),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تحميل المنتجات.');
      } finally {
        setIsLoading(false);
      }
    },
    [token, search, categoryId, merchantId],
  );

  useEffect(() => {
    if (!token) return;
    void Promise.all([
      listAdminCategoriesApi(token).then(setCategories),
      listAdminMerchantsApi(token).then(setMerchants),
      loadProducts('', '', ''),
    ]).catch((err) => {
      setError(err instanceof Error ? err.message : 'تعذر تحميل البيانات.');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function openEdit(product: AdminProductSummary) {
    setEditing(product);
    setEditName(product.productName);
    setEditCategoryId(String(product.categoryId));
    setEditPrice(String(product.price));
    setEditQty(String(product.availableQuantity));
    setError(null);
    setSuccess(null);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!token || !editing) return;
    setIsBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await updateAdminProductApi(token, editing.productId, {
        productName: editName.trim(),
        categoryId: Number(editCategoryId),
        price: Number(editPrice),
        availableQuantity: Number(editQty),
      });
      setSuccess('تم تحديث بيانات المنتج بنجاح.');
      setEditing(null);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث المنتج.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirmDelete() {
    if (!token || !deleteTarget) return;
    setIsBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteAdminProductApi(token, deleteTarget.productId);
      setSuccess('تم حذف المنتج بنجاح.');
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف المنتج.');
      setDeleteTarget(null);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>إدارة المنتجات</h1>
          <p className="muted-text">
            مراجعة وتصفية منتجات التجار. المنتجات المرتبطة بطلبات سابقة محمية من
            الحذف للحفاظ على سلامة السجلات.
          </p>
        </div>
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
            placeholder="بحث باسم المنتج..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={categoryId}
            onChange={(e) => {
              const next = e.target.value;
              setCategoryId(next);
              void loadProducts(search, next, merchantId);
            }}
          >
            <option value="">جميع الأقسام</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <select
            value={merchantId}
            onChange={(e) => {
              const next = e.target.value;
              setMerchantId(next);
              void loadProducts(search, categoryId, next);
            }}
          >
            <option value="">جميع التجار</option>
            {merchants.map((m) => (
              <option key={m.accountId} value={m.accountId}>
                {m.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => void loadProducts(search, categoryId, merchantId)}
          >
            تصفية
          </button>
        </div>

        {isLoading ? (
          <p className="muted-text">جاري تحميل المنتجات...</p>
        ) : products.length === 0 ? (
          <div className="empty-state">لا توجد منتجات مطابقة.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>المنتج</th>
                  <th>التاجر</th>
                  <th>القسم</th>
                  <th>السعر</th>
                  <th>الكمية</th>
                  <th>الحالة التاريخية</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.productId}>
                    <td>#{p.productId}</td>
                    <td>{p.productName}</td>
                    <td>{p.merchantName}</td>
                    <td>{p.categoryName}</td>
                    <td>{p.price.toLocaleString('ar-YE')} ر.ي</td>
                    <td>{p.availableQuantity}</td>
                    <td>
                      {p.isUsedInHistory ? (
                        <span className="badge badge-warning">
                          مرتبط بـ {p.orderItemsCount} طلب
                        </span>
                      ) : (
                        <span className="badge badge-neutral">غير مستخدم</span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          onClick={() => openEdit(p)}
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          disabled={p.isUsedInHistory || isBusy}
                          onClick={() => setDeleteTarget(p)}
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 className="panel-title">تعديل المنتج #{editing.productId}</h2>
            <form className="inline-form" onSubmit={handleSave}>
              <div className="form-group">
                <label>اسم المنتج</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>القسم</label>
                <select
                  value={editCategoryId}
                  onChange={(e) => setEditCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.categoryName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>السعر (ر.ي)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>الكمية المتاحة</label>
                <input
                  type="number"
                  min="0"
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  required
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setEditing(null)}
                  disabled={isBusy}
                >
                  إلغاء
                </button>
                <button type="submit" className="btn-primary" disabled={isBusy}>
                  {isBusy ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="تأكيد حذف المنتج"
        message={`هل أنت متأكد من حذف المنتج "${deleteTarget?.productName ?? ''}"؟`}
        confirmLabel="حذف المنتج"
        danger
        isBusy={isBusy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
