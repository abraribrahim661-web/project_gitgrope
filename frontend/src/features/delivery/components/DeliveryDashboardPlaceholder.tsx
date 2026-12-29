import { useAuth } from '@/features/auth/context/AuthContext';

export function DeliveryDashboardPlaceholder() {
  const { account } = useAuth();

  return (
    <section className="foundation-card">
      <h1>لوحة مسؤول التوصيل (Delivery Dashboard)</h1>
      <p>مرحبًا {account?.name}. تم تسجيل دخولك بنجاح بصلاحية مسؤول التوصيل.</p>
      <div className="scope-item placeholder-note">
        <h2>FR-10 — قيد التجهيز</h2>
        <p>
          هذه صفحة مبدئية لحماية المسار والتحقق من الصلاحيات. لم يتم تنفيذ وظائف
          إدارة التوصيل بعد.
        </p>
      </div>
    </section>
  );
}
