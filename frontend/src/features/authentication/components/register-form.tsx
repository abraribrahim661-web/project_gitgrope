import { useState } from 'react';
import type { FormEvent } from 'react';
import { validateRegisterPayload } from '../validation/auth-validation';
import type { RegisterPayload } from '../types/auth.types';

interface RegisterFormProps {
  onSubmit: (payload: RegisterPayload) => Promise<void>;
}

export function RegisterForm({ onSubmit }: RegisterFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload: RegisterPayload = {
      name,
      phone,
      email: email.trim() || undefined,
      password,
    };

    const validationError = validateRegisterPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="field">
        <label htmlFor="name">الاسم الكامل</label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="أدخل اسمك الكامل"
          autoComplete="name"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="phone">رقم الهاتف</label>
        <input
          id="phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="777123456"
          autoComplete="tel"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="email">البريد الإلكتروني (اختياري)</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          autoComplete="email"
        />
      </div>

      <div className="field">
        <label htmlFor="register-password">كلمة المرور</label>
        <input
          id="register-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="8 أحرف على الأقل"
          autoComplete="new-password"
          required
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? 'جارٍ إنشاء الحساب...' : 'إنشاء حساب عميل'}
      </button>
    </form>
  );
}
