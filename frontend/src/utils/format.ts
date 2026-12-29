export function formatCurrency(amount: number): string {
  return `${Number(amount).toLocaleString('ar-YE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ر.ي`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-YE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
