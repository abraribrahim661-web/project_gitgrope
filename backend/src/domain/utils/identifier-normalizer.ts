const ARABIC_INDIC_DIGITS = /[٠-٩]/g;

export function normalizePhone(raw: string): string {
  return raw
    .trim()
    .replace(ARABIC_INDIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\s()-]/g, '');
}

export function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.includes('@') ? trimmed.toLowerCase() : normalizePhone(trimmed);
}
