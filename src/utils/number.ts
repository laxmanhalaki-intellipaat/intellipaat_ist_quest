/** percent(45, 50) → 90 (rounded). Returns 0 when total is 0. */
export function percent(value: number, total: number): number {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

/** formatScore(45, 50) → "45/50" */
export function formatScore(value: number, total: number): string {
  return `${value}/${total}`;
}

const SYMBOLS: Record<string, string> = { INR: '₹', USD: '$' };
/** 42500, 'INR' → "₹42,500"; decimals 2 → "₹42,500.00" (Indian digit grouping for INR) */
export function formatCurrency(
  amount: number,
  currency = 'INR',
  decimals = 0,
): string {
  const grouped = amount.toLocaleString(
    currency === 'INR' ? 'en-IN' : 'en-US',
    {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    },
  );
  return `${SYMBOLS[currency] ?? `${currency} `}${grouped}`;
}
