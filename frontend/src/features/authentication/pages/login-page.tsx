import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../app/layouts/auth-layout';
import { LoginForm } from '../components/login-form';
import { useAuth } from '../hooks/use-auth';
import type { LoginPayload } from '../types/auth.types';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleLogin(payload: LoginPayload) {
    await login(payload);
    navigate('/', { replace: true });
  }

  return (
    <AuthLayout title="مرسال" subtitle="تسجيل الدخول إلى حسابك">
      <LoginForm onSubmit={handleLogin} />
      <p className="link-row">
        ليس لديك حساب؟ <Link to="/register">إنشاء حساب جديد</Link>
      </p>
    </AuthLayout>
  );
}
