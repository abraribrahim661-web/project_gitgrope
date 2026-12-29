import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { AccountType } from '@/types/common';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  allowedRoles?: AccountType[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, account } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <section className="foundation-card status-card">
        <p>جاري التحقق من الجلسة...</p>
      </section>
    );
  }

  if (!isAuthenticated || !account) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(account.accountType)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
