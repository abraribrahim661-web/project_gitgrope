import { Link, Route, Routes } from 'react-router-dom';
import { AddressesPage } from '@/features/addresses/components/AddressesPage';
import { AdminMerchantsPage } from '@/features/admin/components/AdminMerchantsPage';
import { AdminOrdersPage } from '@/features/admin/components/AdminOrdersPage';
import { AdminProductsPage } from '@/features/admin/components/AdminProductsPage';
import { AdminReportsPage } from '@/features/admin/components/AdminReportsPage';
import { AdminUsersPage } from '@/features/admin/components/AdminUsersPage';
import { LoginPage } from '@/features/auth/components/LoginPage';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  getHomePathForRole,
  ROLE_LABELS_AR,
} from '@/features/auth/types/auth.types';
import { AdminDashboardPage } from '@/features/dashboard/components/AdminDashboardPage';
import { AdminDeliveryAssignmentPage } from '@/features/delivery/components/AdminDeliveryAssignmentPage';
import { DeliveryDashboardPage } from '@/features/delivery/components/DeliveryDashboardPage';
import { DeliveryDetailsPage } from '@/features/delivery/components/DeliveryDetailsPage';
import { AdminLayout } from '../layouts/AdminLayout';
import { MainLayout } from '../layouts/MainLayout';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<FoundationHome />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* FR-10: Customer Address Management */}
        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route path="/addresses" element={<AddressesPage />} />
        </Route>

        {/* FR-10: Delivery Personnel Dashboard & Details */}
        <Route element={<ProtectedRoute allowedRoles={['DELIVERY_PERSON']} />}>
          <Route path="/delivery" element={<DeliveryDashboardPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'DELIVERY_PERSON']} />
          }
        >
          <Route
            path="/delivery/:deliveryId"
            element={<DeliveryDetailsPage />}
          />
        </Route>
      </Route>

      {/* FR-12: Admin Layout & Pages (ADMIN only) */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="merchants" element={<AdminMerchantsPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="deliveries" element={<AdminDeliveryAssignmentPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

function FoundationHome() {
  const { isAuthenticated, account } = useAuth();

  return (
    <section className="foundation-card">
      <h1>منصة مرسال — إدارة التوصيل والمنصة</h1>
      <p>
        كل احتياجات بيتك تصل إلى بابك. سجّل الدخول للوصول إلى لوحة التحكم الخاصة
        بدورك.
      </p>

      {isAuthenticated && account ? (
        <div className="home-cta">
          <span className="status-text">
            مسجل الدخول كـ: {account.name} (
            {ROLE_LABELS_AR[account.accountType]})
          </span>
          <Link
            to={getHomePathForRole(account.accountType)}
            className="btn-primary inline-btn"
          >
            الانتقال إلى لوحة التحكم
          </Link>
        </div>
      ) : (
        <div className="home-cta">
          <Link to="/login" className="btn-primary inline-btn">
            تسجيل الدخول
          </Link>
        </div>
      )}

      <div className="scope-grid">
        <div className="scope-item">
          <h2>FR-10</h2>
          <p>إدارة التوصيل وعناوين العملاء (مفعّل بالكامل)</p>
        </div>
        <div className="scope-item">
          <h2>FR-12</h2>
          <p>إدارة المنصة ولوحة التحكم والتقارير (مفعّل بالكامل)</p>
        </div>
      </div>
    </section>
  );
}

function UnauthorizedPage() {
  return (
    <section className="foundation-card status-card">
      <h1>غير مصرح بالوصول</h1>
      <p>ليس لديك الصلاحية المطلوبة لعرض هذه الصفحة.</p>
      <Link to="/" className="btn-primary inline-btn">
        العودة إلى الرئيسية
      </Link>
    </section>
  );
}
