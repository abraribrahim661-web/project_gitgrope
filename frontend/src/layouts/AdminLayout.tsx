import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ROLE_LABELS_AR } from '@/features/auth/types/auth.types';

const NAV_ITEMS = [
  { to: '/admin', label: 'لوحة التحكم', end: true },
  { to: '/admin/users', label: 'المستخدمون', end: false },
  { to: '/admin/merchants', label: 'التجار', end: false },
  { to: '/admin/products', label: 'المنتجات', end: false },
  { to: '/admin/orders', label: 'الطلبات', end: false },
  { to: '/admin/deliveries', label: 'إدارة التوصيل', end: false },
  { to: '/admin/reports', label: 'التقارير', end: false },
];

export function AdminLayout() {
  const { account, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside
        className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar-open' : ''}`}
      >
        <div className="sidebar-brand">
          <Link to="/admin" onClick={() => setSidebarOpen(false)}>
            مرسال | الإدارة
          </Link>
        </div>

        <nav className="sidebar-nav" aria-label="قائمة الإدارة">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn-header sidebar-logout"
            onClick={handleLogout}
          >
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="admin-main-area">
        <header className="admin-topbar">
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="إظهار أو إخفاء القائمة"
          >
            ☰
          </button>
          <div className="topbar-title">منصة مرسال — إدارة المنصة (FR-12)</div>
          <div className="topbar-user">
            {account && (
              <span className="badge badge-success">
                {account.name} — {ROLE_LABELS_AR[account.accountType]}
              </span>
            )}
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
