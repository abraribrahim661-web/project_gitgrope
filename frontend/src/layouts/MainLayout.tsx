import { Outlet } from 'react-router-dom';

export function MainLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="brand">مرسال | Mersal</span>
        <span className="branch-badge">feature/shaimaa-delivery-admin</span>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
