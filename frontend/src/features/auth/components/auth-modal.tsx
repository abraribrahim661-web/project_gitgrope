import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  Store,
  UserRound,
  UserPlus,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { LoginPayload, RegisterPayload } from '../types/auth.types';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onLogin: (payload: LoginPayload) => Promise<void>;
  onRegister: (payload: RegisterPayload) => Promise<void>;
}

export function AuthModal({
  initialMode = 'login',
  onClose,
  onLogin,
  onRegister,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [accountType, setAccountType] = useState<'CUSTOMER' | 'MERCHANT'>('CUSTOMER');

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    if (!identifier.trim() || !loginPassword) {
      setError('يرجى إدخال رقم الهاتف أو البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onLogin({ identifier: identifier.trim(), password: loginPassword });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('يجب أن لا يقل الاسم عن حرفين.');
      return;
    }
    if (phone.trim().length < 6) {
      setError('يرجى إدخال رقم هاتف صحيح.');
      return;
    }
    if (registerPassword.length < 6) {
      setError('يجب أن لا تقل كلمة المرور عن 6 أحرف.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onRegister({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        password: registerPassword,
        accountType,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop auth-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-card auth-modal-card">
        <div className="auth-topbar">
          <span className="auth-location-pill">
            <MapPin size={15} />
            <span>صنعاء - حي الدائري</span>
            <span className="auth-location-dot" />
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm auth-close"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <div className="auth-hero">
          <div className="auth-hero-icon">
            {mode === 'login' ? <ShoppingBag size={29} /> : <Store size={29} />}
          </div>
          <h3 id="auth-modal-title">
            {mode === 'login' ? 'مرحباً بك مجدداً' : 'إنشاء حساب جديد'}
          </h3>
          <p>
            {mode === 'login'
              ? 'سجّل دخولك لمتابعة طلباتك وتسوق المواد الغذائية الطازجة'
              : 'انضم إلى منصة مرسال وتسوق المواد الغذائية بكل سهولة وسرعة'}
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertTriangle size={17} />
            <span>{error}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={(e) => void handleLoginSubmit(e)}>
            <div className="form-field">
              <label className="form-label" htmlFor="login-identifier">
                رقم الهاتف أو البريد الإلكتروني
              </label>
              <div className="auth-input-wrap">
                <Phone size={18} aria-hidden="true" />
                <input
                  id="login-identifier"
                  type="text"
                  className="input auth-input"
                  placeholder="7XXXXXXXX أو name@example.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="login-password">
                كلمة المرور
              </label>
              <div className="auth-input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input auth-input"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block auth-submit" disabled={submitting}>
              <LogIn size={17} />
              <span>{submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}</span>
            </button>

          </form>
        ) : (
          <form onSubmit={(e) => void handleRegisterSubmit(e)}>
            <div className="form-field">
              <span className="form-label">نوع الحساب</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className={`payment-option auth-account-choice ${accountType === 'CUSTOMER' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="accountType"
                    checked={accountType === 'CUSTOMER'}
                    onChange={() => setAccountType('CUSTOMER')}
                  />
                  <ShoppingBag size={16} />
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>عميل</span>
                </label>
                <label className={`payment-option auth-account-choice ${accountType === 'MERCHANT' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="accountType"
                    checked={accountType === 'MERCHANT'}
                    onChange={() => setAccountType('MERCHANT')}
                  />
                  <Store size={16} />
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>تاجر</span>
                </label>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-name">
                الاسم الكامل / اسم المحل
              </label>
              <div className="auth-input-wrap">
                <UserRound size={18} aria-hidden="true" />
                <input
                  id="reg-name"
                  type="text"
                  className="input auth-input"
                  placeholder={accountType === 'MERCHANT' ? 'مثال: تموينات النور' : 'مثال: سارة أحمد'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-phone">
                رقم الهاتف
              </label>
              <div className="auth-input-wrap">
                <Phone size={18} aria-hidden="true" />
                <input
                  id="reg-phone"
                  type="tel"
                  className="input auth-input"
                  placeholder="770 000 000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-email">
                البريد الإلكتروني (اختياري)
              </label>
              <div className="auth-input-wrap">
                <Mail size={18} aria-hidden="true" />
                <input
                  id="reg-email"
                  type="email"
                  className="input auth-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-password">
                كلمة المرور
              </label>
              <div className="auth-input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input auth-input"
                  placeholder="6 أحرف على الأقل"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block auth-submit" disabled={submitting}>
              <UserPlus size={17} />
              <span>{submitting ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}</span>
            </button>
          </form>
        )}

        <div className="auth-mode-switch">
          <span>{mode === 'login' ? 'ليس لديك حساب بعد؟' : 'لديك حساب بالفعل؟'}</span>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
              setShowPassword(false);
            }}
          >
            {mode === 'login' ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}
          </button>
        </div>

        <div className="auth-trust-card">
          <CheckCircle2 size={21} />
          <span>اتصال آمن ومشفّر | خدمة توصيل في حي الدائري، صنعاء</span>
        </div>
      </div>
    </div>
  );
}
