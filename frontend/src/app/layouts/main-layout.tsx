import { ClipboardList, LogIn, LogOut, Package, ShoppingBasket, Store, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useActiveUser } from '../providers/user-context';
import type { AppTab } from '../router/types';

interface MainLayoutProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  cartCount: number;
  children: ReactNode;
}

export function MainLayout({ activeTab, onTabChange, cartCount, children }: MainLayoutProps) {
  const { user, logout, openAuthModal, openProfileModal } = useActiveUser();

  return (
    <div
      className={`app-shell ${['cart', 'orders', 'merchant'].includes(activeTab) ? 'commerce-app-shell' : ''}`}
    >
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <ShoppingBasket size={22} />
            </div>
            <div>
              <h1 className="brand-title">مرسال</h1>
              <p className="brand-subtitle">كل احتياجات بيتك تصل إلى بابك</p>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="التنقل الرئيسي">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'catalog' ? 'active' : ''}`}
              onClick={() => onTabChange('catalog')}
            >
              <Package size={17} />
              <span>المنتجات</span>
            </button>

            {(!user || user.role === 'CUSTOMER') && (
              <button
                type="button"
                className={`nav-tab ${activeTab === 'cart' ? 'active' : ''}`}
                onClick={() => onTabChange('cart')}
              >
                <ShoppingBasket size={17} />
                <span>السلة</span>
                {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
              </button>
            )}

            {user?.role === 'CUSTOMER' && (
              <button
                type="button"
                className={`nav-tab ${activeTab === 'orders' ? 'active' : ''}`}
                onClick={() => onTabChange('orders')}
              >
                <ClipboardList size={17} />
                <span>طلباتي</span>
              </button>
            )}

            {(user?.role === 'MERCHANT' || user?.role === 'ADMIN') && (
              <button
                type="button"
                className={`nav-tab ${activeTab === 'merchant' ? 'active' : ''}`}
                onClick={() => onTabChange('merchant')}
              >
                <Store size={17} />
                <span>طلبات التاجر</span>
              </button>
            )}
          </nav>

          <div className="account-switcher">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={openProfileModal}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '6px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-muted)',
                    color: 'var(--text)',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                  }}
                  title="إدارة الحساب الشخصي"
                >
                  <User size={15} color="var(--primary)" />
                  <span>{user.name}</span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      fontSize: '0.73rem',
                    }}
                  >
                    {user.accountTypeLabel}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    logout();
                    onTabChange('catalog');
                  }}
                >
                  <LogOut size={15} />
                  <span>خروج</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openAuthModal('login')}
              >
                <LogIn size={15} />
                <span>دخول / حساب جديد</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">{children}</main>
    </div>
  );
}
