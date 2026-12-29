import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';

export function AdminDashboardPlaceholder() {
  const { account } = useAuth();

  return (
    <section className="foundation-card">
      <h1>لوحة تحكم مدير المنصة (Admin Dashboard)</h1>
      <p>مرحبًا {account?.name}. تم تسجيل دخولك بنجاح بصلاحية مدير المنصة.</p>
      <div className="scope-item placeholder-note">
        <h2>FR-10 — إدارة وإسناد التوصيل جاهزة</h2>
        <p>يمكنك الآن إسناد الطلبات لمسؤولي التوصيل ومتابعة جميع التوصيلات.</p>
        <Link to="/admin/deliveries" className="btn-primary inline-btn">
          الانتقال إلى إدارة التوصيل
        </Link>
      </div>
      <div className="scope-item placeholder-note">
        <h2>FR-12 — قيد التجهيز</h2>
        <p>
          بقية وظائف لوحة التحكم الإدارية الكاملة (إدارة المستخدمين والتجار
          والمنتجات والتقارير) سيتم تنفيذها في المرحلة القادمة.
        </p>
      </div>
    </section>
  );
}
