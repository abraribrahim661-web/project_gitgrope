import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ROLE_LABELS_AR } from '@/features/auth/types/auth.types';
import {
  listAdminUsersApi,
  updateAdminUserApi,
} from '../services/adminService';
import type { AdminUserSummary } from '../types/admin.types';

export function AdminUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<AdminUserSummary | null>(
    null,
  );
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadUsers = useCallback(
    async (query = search, role = roleFilter) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        setUsers(
          await listAdminUsersApi(token, { search: query, accountType: role }),
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'تعذر تحميل المستخدمين.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [token, search, roleFilter],
  );

  useEffect(() => {
    void loadUsers('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function openEditModal(user: AdminUserSummary) {
    setSelectedUser(user);
    setEditName(user.name);
    setEditPhone(user.phone);
    setEditEmail(user.email ?? '');
    setError(null);
    setSuccess(null);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!token || !selectedUser) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      await updateAdminUserApi(token, selectedUser.accountId, {
        name: editName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim() ? editEmail.trim() : null,
      });
      setSuccess('تم تحديث بيانات الحساب بنجاح.');
      setSelectedUser(null);
      await loadUsers(search, roleFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث المستخدم.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>إدارة المستخدمين ومسؤولي التوصيل</h1>
          <p className="muted-text">
            ملاحظة: نموذج <code>ACCOUNT</code> المعتمد لا يحتوي حاليًا على حقل
            تفعيل/تعطيل الحساب، وتغيير الصلاحية محظور لحماية النظام.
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
            placeholder="بحث بالاسم أو الهاتف أو البريد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={roleFilter}
            onChange={(e) => {
              const nextRole = e.target.value;
              setRoleFilter(nextRole);
              void loadUsers(search, nextRole);
            }}
          >
            <option value="">جميع الأدوار</option>
            <option value="CUSTOMER">عملاء</option>
            <option value="MERCHANT">تجار</option>
            <option value="DELIVERY_PERSON">مسؤولو التوصيل</option>
            <option value="ADMIN">مديرو المنصة</option>
          </select>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => void loadUsers(search, roleFilter)}
          >
            بحث
          </button>
        </div>

        {isLoading ? (
          <p className="muted-text">جاري التحميل...</p>
        ) : users.length === 0 ? (
          <div className="empty-state">لا توجد نتائج مطابقة.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>الاسم</th>
                  <th>الهاتف</th>
                  <th>البريد الإلكتروني</th>
                  <th>الدور</th>
                  <th>ملخص النشاط</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.accountId}>
                    <td>#{u.accountId}</td>
                    <td>{u.name}</td>
                    <td dir="ltr">{u.phone}</td>
                    <td dir="ltr">{u.email ?? '—'}</td>
                    <td>
                      <span className="badge badge-info">
                        {ROLE_LABELS_AR[u.accountType]}
                      </span>
                    </td>
                    <td className="muted-text">
                      {u.accountType === 'CUSTOMER' &&
                        `طلبات: ${u.counts.customerOrders} | عناوين: ${u.counts.addresses}`}
                      {u.accountType === 'MERCHANT' &&
                        `منتجات: ${u.counts.products} | طلبات: ${u.counts.merchantOrders}`}
                      {u.accountType === 'DELIVERY_PERSON' &&
                        `توصيلات: ${u.counts.deliveries}`}
                      {u.accountType === 'ADMIN' && 'مدير النظام'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => openEditModal(u)}
                      >
                        عرض / تعديل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedUser && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 className="panel-title">
              بيانات الحساب #{selectedUser.accountId} (
              {ROLE_LABELS_AR[selectedUser.accountType]})
            </h2>
            <form className="inline-form" onSubmit={handleSave}>
              <div className="form-group">
                <label>الاسم</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>رقم الهاتف</label>
                <input
                  dir="ltr"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>البريد الإلكتروني (اختياري)</label>
                <input
                  dir="ltr"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setSelectedUser(null)}
                  disabled={isSaving}
                >
                  إغلاق
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSaving}
                >
                  {isSaving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
