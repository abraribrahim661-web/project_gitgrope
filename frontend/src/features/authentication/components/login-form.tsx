import { useState } from 'react';
import type { FormEvent } from 'react';
import { validateLoginPayload } from '../validation/auth-validation';
import type { LoginPayload } from '../types/auth.types';

interface LoginFormProps {
  onSubmit: (payload: LoginPayload) => Promise<void>;
}

export function LoginForm({ onSubmit }: LoginFormProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload: LoginPayload = { identifier, password };
    const validationError = validateLoginPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول');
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
        <label htmlFor="identifier">رقم الهاتف أو البريد الإلكتروني</label>
        <input
          id="identifier"
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="مثال: 777123456 أو user@example.com"
          autoComplete="username"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="password">كلمة المرور</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
          required
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}
      </button>
    </form>
  );
}
