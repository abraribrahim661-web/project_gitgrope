import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../app/layouts/auth-layout';
import { RegisterForm } from '../components/register-form';
import { useAuth } from '../hooks/use-auth';
import type { RegisterPayload } from '../types/auth.types';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  async function handleRegister(payload: RegisterPayload) {
    await register(payload);
    navigate('/', { replace: true });
  }

  return (
    <AuthLayout title="مرسال" subtitle="إنشاء حساب عميل جديد">
      <RegisterForm onSubmit={handleRegister} />
      <p className="link-row">
        لديك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link>
      </p>
    </AuthLayout>
  );
}
