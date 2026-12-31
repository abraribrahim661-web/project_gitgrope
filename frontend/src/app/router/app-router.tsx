import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../../features/authentication/components/protected-route';
import { DashboardPage } from '../../features/authentication/pages/dashboard-page';
import { LoginPage } from '../../features/authentication/pages/login-page';
import { RegisterPage } from '../../features/authentication/pages/register-page';
import { OrdersListPage } from '../../features/order-tracking/pages/orders-list-page';
import { OrderTrackingPage } from '../../features/order-tracking/pages/order-tracking-page';
import { PaymentPage } from '../../features/payments/pages/payment-page';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrdersListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:orderId"
          element={
            <ProtectedRoute>
              <OrderTrackingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments/:orderId"
          element={
            <ProtectedRoute>
              <PaymentPage />
            </ProtectedRoute>
          }
        />
        <Route path="/payments" element={<Navigate to="/orders" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}