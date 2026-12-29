import { useCallback, useEffect, useState } from 'react';
import { MainLayout } from './app/layouts/main-layout';
import { UserProvider, useActiveUser } from './app/providers/user-context';
import type { AppTab } from './app/router/types';
import { ToastContainer, type ToastMessage } from './components/shared/toast';
import { AuthModal } from './features/auth/components/auth-modal';
import { ProfileModal } from './features/auth/components/profile-modal';
import type { LoginPayload, RegisterPayload } from './features/auth/types/auth.types';
import { useCart } from './features/cart/hooks/use-cart';
import { CartPage } from './features/cart/pages/cart-page';
import type { CheckoutFormState } from './features/cart/validation/checkout.validation';
import { CatalogPage } from './features/catalog/pages/catalog-page';
import { CustomerOrdersPage } from './features/orders/pages/customer-orders-page';
import { MerchantOrdersPage } from './features/orders/pages/merchant-orders-page';
import { createOrderApi } from './features/orders/services/order-api';

function MersalApp() {
  const {
    user,
    authLoading,
    login,
    register,
    updateProfile,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    profileModalOpen,
    closeProfileModal,
  } = useActiveUser();
  const [activeTab, setActiveTab] = useState<AppTab>('catalog');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const { cart, loading, error, addItem, updateQuantity, removeItem, clearCart, loadCart } =
    useCart(user);

  // Keep activeTab aligned with role changes (e.g., logging in as Merchant or logging out)
  useEffect(() => {
    if (!user && (activeTab === 'orders' || activeTab === 'merchant')) {
      setActiveTab('catalog');
    } else if (user?.role === 'MERCHANT' && (activeTab === 'cart' || activeTab === 'orders')) {
      setActiveTab('merchant');
    }
  }, [user, activeTab]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  async function handleLogin(payload: LoginPayload) {
    const signedIn = await login(payload);
    notify('success', `مرحباً ${signedIn.name}! تم تسجيل الدخول بنجاح.`);
    if (signedIn.role === 'MERCHANT' || signedIn.role === 'ADMIN') {
      setActiveTab('merchant');
    }
  }

  async function handleRegister(payload: RegisterPayload) {
    const created = await register(payload);
    notify('success', `أهلاً بك ${created.name}! تم إنشاء حسابك وتسجيل الدخول.`);
    if (created.role === 'MERCHANT') {
      setActiveTab('merchant');
    }
  }

  async function handleAddToCart(productId: number, quantity: number) {
    if (!user) {
      notify('error', 'يرجى تسجيل الدخول بحساب عميل لإضافة المنتجات إلى السلة.');
      openAuthModal('login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      notify('error', 'إضافة المنتجات إلى السلة متاحة لحسابات العملاء فقط.');
      return;
    }

    try {
      await addItem(productId, quantity);
      notify('success', 'تمت إضافة المنتج إلى سلة المشتريات.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذر إضافة المنتج إلى السلة.');
    }
  }

  async function handleUpdateQuantity(cartItemId: number, quantity: number) {
    try {
      await updateQuantity(cartItemId, quantity);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذر تحديث الكمية.');
    }
  }

  async function handleRemoveItem(cartItemId: number) {
    try {
      await removeItem(cartItemId);
      notify('success', 'تم حذف المنتج من السلة.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذر حذف المنتج.');
    }
  }

  async function handleClearCart() {
    try {
      await clearCart();
      notify('success', 'تم إفراغ سلة المشتريات.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذر إفراغ السلة.');
    }
  }

  async function handleCreateOrder(payload: {
    addressId?: number;
    addressDetails?: string;
    contactPhone?: string;
    paymentMethod: CheckoutFormState['paymentMethod'];
  }) {
    try {
      const created = await createOrderApi(payload);
      await loadCart();
      const orderNumbers = created.map((o) => o.orderNumber).join('، ');
      notify('success', `تم إنشاء الطلب بنجاح (${orderNumbers}) وإرساله إلى التاجر.`);
      setActiveTab('orders');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذر إرسال الطلب.');
    }
  }

  if (authLoading) {
    return (
      <div className="app-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <p style={{ color: 'var(--text-muted)', fontWeight: 700 }}>جاري التحقق من الجلسة...</p>
      </div>
    );
  }

  return (
    <MainLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      cartCount={cart?.totalItems ?? 0}
    >
      {activeTab === 'catalog' && (
        <CatalogPage
          onAddToCart={handleAddToCart}
          isMerchant={user?.role === 'MERCHANT'}
        />
      )}

      {activeTab === 'cart' && (
        <CartPage
          user={user}
          cart={cart}
          loading={loading}
          error={error}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onCreateOrder={handleCreateOrder}
          onBrowseProducts={() => setActiveTab('catalog')}
          onRequestLogin={() => openAuthModal('login')}
        />
      )}

      {activeTab === 'orders' && <CustomerOrdersPage user={user} onNotify={notify} />}

      {activeTab === 'merchant' && <MerchantOrdersPage user={user} onNotify={notify} />}

      {authModalOpen && (
        <AuthModal
          initialMode={authModalMode}
          onClose={closeAuthModal}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      )}

      {profileModalOpen && user && (
        <ProfileModal
          user={user}
          onClose={closeProfileModal}
          onUpdateProfile={async (payload) => {
            await updateProfile(payload);
            notify('success', 'تم تحديث بيانات حسابك بنجاح.');
          }}
        />
      )}

      <ToastContainer toasts={toasts} />
    </MainLayout>
  );
}

export default function App() {
  return (
    <UserProvider>
      <MersalApp />
    </UserProvider>
  );
}
