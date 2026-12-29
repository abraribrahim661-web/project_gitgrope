import { AlertTriangle, CheckCircle2, KeyRound, Save, User, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ActiveUser } from '../../../services/api/http-client';
import { changePasswordApi } from '../services/auth-api';

interface ProfileModalProps {
  user: ActiveUser;
  onClose: () => void;
  onUpdateProfile: (payload: { name: string; email?: string | null }) => Promise<void>;
}

export function ProfileModal({ user, onClose, onUpdateProfile }: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setProfileMessage({ type: 'error', text: 'يجب أن لا يقل الاسم عن حرفين.' });
      return;
    }
    setProfileSaving(true);
    setProfileMessage(null);
    try {
      await onUpdateProfile({
        name: name.trim(),
        email: email.trim() || null,
      });
      setProfileMessage({ type: 'success', text: 'تم تحديث بيانات الحساب بنجاح.' });
    } catch (err) {
      setProfileMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تحديث البيانات.',
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      setPasswordMessage({
        type: 'error',
        text: 'يرجى إدخال كلمة المرور الحالية وكلمة مرور جديدة (6 أحرف على الأقل).',
      });
      return;
    }
    setPasswordSaving(true);
    setPasswordMessage(null);
    try {
      const res = await changePasswordApi({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPasswordMessage({ type: 'success', text: res.message });
    } catch (err) {
      setPasswordMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور.',
      });
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div className="modal-card" style={{ maxWidth: 460 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 id="profile-modal-title" style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={19} color="var(--primary)" />
            إدارة الحساب الشخصي
          </h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => void handleProfileSubmit(e)} style={{ marginBottom: 18 }}>
          <div className="form-field">
            <label className="form-label" htmlFor="prof-name">
              الاسم
            </label>
            <input
              id="prof-name"
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="prof-email">
              البريد الإلكتروني
            </label>
            <input
              id="prof-email"
              type="email"
              className="input"
              placeholder="example@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
            رقم الهاتف: <strong>{user.phone}</strong> · نوع الحساب: <strong>{user.accountTypeLabel}</strong>
          </div>

          {profileMessage && (
            <div className={`alert ${profileMessage.type === 'success' ? 'alert-info' : 'alert-danger'}`}>
              {profileMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <span>{profileMessage.text}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-sm btn-block" disabled={profileSaving}>
            <Save size={15} />
            <span>{profileSaving ? 'جاري الحفظ...' : 'حفظ البيانات'}</span>
          </button>
        </form>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '14px 0' }} />

        <form onSubmit={(e) => void handlePasswordSubmit(e)}>
          <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <KeyRound size={16} color="var(--primary)" />
            تغيير كلمة المرور
          </h4>
          <div className="form-field">
            <label className="form-label" htmlFor="cur-pass">
              كلمة المرور الحالية
            </label>
            <input
              id="cur-pass"
              type="password"
              className="input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="new-pass">
              كلمة المرور الجديدة
            </label>
            <input
              id="new-pass"
              type="password"
              className="input"
              placeholder="6 أحرف على الأقل"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          {passwordMessage && (
            <div className={`alert ${passwordMessage.type === 'success' ? 'alert-info' : 'alert-danger'}`}>
              {passwordMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <span>{passwordMessage.text}</span>
            </div>
          )}

          <button type="submit" className="btn btn-secondary btn-sm btn-block" disabled={passwordSaving}>
            <KeyRound size={15} />
            <span>{passwordSaving ? 'جاري التحديث...' : 'تحديث كلمة المرور'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
