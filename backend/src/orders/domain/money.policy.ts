export interface PricedQuantity {
  price: { toString(): string };
  quantity: number;
}

function priceToCents(price: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(price);
  if (!match) throw new RangeError('Price must be a non-negative decimal with at most two places');
  const whole = BigInt(match[1]);
  const fraction = BigInt((match[2] ?? '').padEnd(2, '0') || '0');
  return whole * 100n + fraction;
}

export function calculateTotalCents(items: readonly PricedQuantity[]): bigint {
  return items.reduce(
    (total, item) => total + priceToCents(item.price.toString()) * BigInt(item.quantity),
    0n,
  );
}

export function centsToMoneyString(cents: bigint): string {
  if (cents < 0n) throw new RangeError('Total cannot be negative');
  const whole = cents / 100n;
  const fraction = (cents % 100n).toString().padStart(2, '0');
  return `${whole}.${fraction}`;
}
