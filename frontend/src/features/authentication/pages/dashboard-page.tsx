import { useAuth } from '../hooks/use-auth';
import { ACCOUNT_TYPE_LABELS } from '../types/auth.types';

export function DashboardPage() {
  const { account, logout } = useAuth();

  if (!account) {
    return null;
  }

  return (
    <main className="auth-shell">
      <section className="card card-wide">
        <div className="header-row">
          <div>
            <h1 className="brand">مرحبًا، {account.name}</h1>
            <p className="subtitle">تم تسجيل دخولك بنجاح باستخدام JWT.</p>
          </div>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => void logout()}
          >
            تسجيل الخروج
          </button>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">رقم الهاتف</span>
            <span className="info-value">{account.phone}</span>
          </div>
          <div className="info-item">
            <span className="info-label">البريد الإلكتروني</span>
            <span className="info-value">{account.email ?? 'غير مسجل'}</span>
          </div>
          <div className="info-item">
            <span className="info-label">نوع الحساب</span>
            <span className="info-value">{ACCOUNT_TYPE_LABELS[account.accountType]}</span>
          </div>
        </div>

        <p className="subtitle">الوحدات التالية المرتبطة بهذه الهوية:</p>
        <ul className="module-list">
          <li>الدفع الإلكتروني عبر المحافظ الرقمية (مثل جيب) — FR-09</li>
          <li>متابعة وتحديث حالة الطلب (6 حالات معتمدة) — FR-11</li>
        </ul>
      </section>
    </main>
  );
}
