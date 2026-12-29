import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ROLE_LABELS_AR } from '@/features/auth/types/auth.types';

export function MainLayout() {
  const { isAuthenticated, account, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-start">
          <Link to="/" className="brand">
            مرسال | Mersal
          </Link>

          {isAuthenticated && account && (
            <nav className="header-nav" aria-label="التنقل الرئيسي">
              {account.accountType === 'CUSTOMER' && (
                <Link to="/addresses" className="nav-link">
                  عناوين التوصيل
                </Link>
              )}
              {account.accountType === 'DELIVERY_PERSON' && (
                <Link to="/delivery" className="nav-link">
                  لوحة التوصيل
                </Link>
              )}
              {account.accountType === 'ADMIN' && (
                <>
                  <Link to="/admin/deliveries" className="nav-link">
                    إدارة التوصيل
                  </Link>
                  <Link to="/admin" className="nav-link">
                    لوحة الإدارة
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>

        <div className="header-actions">
          {isAuthenticated && account ? (
            <>
              <span className="user-pill">
                {account.name} — {ROLE_LABELS_AR[account.accountType]}
              </span>
              <button
                type="button"
                className="btn-header"
                onClick={handleLogout}
              >
                تسجيل الخروج
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-header">
              تسجيل الدخول
            </Link>
          )}
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
