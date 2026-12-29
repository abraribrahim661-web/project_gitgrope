const ARABIC_INDIC_DIGITS = /[٠-٩]/g;

export function normalizeWalletPhone(raw: string): string {
  return raw
    .trim()
    .replace(ARABIC_INDIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\s()-]/g, '');
}

export function validateWalletPhone(rawPhone: string): string | null {
  const normalized = normalizeWalletPhone(rawPhone);
  if (!/^\+?[0-9]{9,15}$/.test(normalized)) {
    return 'يرجى إدخال رقم محفظة صحيح (9 إلى 15 رقماً)';
  }
  return null;
}

export function formatYemeniRial(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount);
}
