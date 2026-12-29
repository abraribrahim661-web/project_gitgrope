import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';

/**
 * Foundation Phase routing shell.
 * Feature routes for FR-10 (delivery, addresses) and FR-12 (admin, dashboard)
 * will be registered here in the implementation phase.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<FoundationHome />} />
      </Route>
    </Routes>
  );
}

function FoundationHome() {
  return (
    <section className="foundation-card">
      <h1>منصة مرسال — المرحلة التأسيسية (Foundation Phase)</h1>
      <p>
        تم إعداد البنية المعمارية للواجهة الأمامية (React + TypeScript + Vite)
        باستخدام Feature-Based Architecture، والربط مع الواجهة الخلفية (NestJS +
        Prisma + PostgreSQL) بنمط Clean Architecture.
      </p>
      <div className="scope-grid">
        <div className="scope-item">
          <h2>FR-10</h2>
          <p>إدارة التوصيل وعناوين العملاء (Delivery &amp; Addresses)</p>
        </div>
        <div className="scope-item">
          <h2>FR-12</h2>
          <p>إدارة المنصة ولوحة التحكم (Admin &amp; Dashboard)</p>
        </div>
      </div>
    </section>
  );
}
