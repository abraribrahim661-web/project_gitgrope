import type { LoginPayload, RegisterPayload } from '../types/auth.types';

const ARABIC_INDIC_DIGITS = /[٠-٩]/g;

function normalizePhone(raw: string): string {
  return raw
    .trim()
    .replace(ARABIC_INDIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\s()-]/g, '');
}

export function validateRegisterPayload(payload: RegisterPayload): string | null {
  if (payload.name.trim().length < 2) {
    return 'الاسم يجب أن يكون حرفين على الأقل';
  }
  if (!/^\+?[0-9]{9,15}$/.test(normalizePhone(payload.phone))) {
    return 'رقم الهاتف غير صحيح (9 إلى 15 رقماً، مع إمكانية البدء بـ +)';
  }
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())) {
    return 'صيغة البريد الإلكتروني غير صحيحة';
  }
  if (payload.password.length < 8) {
    return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';
  }
  return null;
}

export function validateLoginPayload(payload: LoginPayload): string | null {
  if (payload.identifier.trim().length < 3) {
    return 'أدخل رقم الهاتف أو البريد الإلكتروني';
  }
  if (payload.password.length === 0) {
    return 'أدخل كلمة المرور';
  }
  return null;
}
