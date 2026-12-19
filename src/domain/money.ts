/**
 * Money helpers. Amounts are stored as integers in the currency's minor unit,
 * and totals are never converted between currencies (no exchange-rate API).
 */

const digitsCache = new Map<string, number>();

/** Number of decimal places a currency uses (2 for USD, 0 for JPY, 3 for KWD). */
export function currencyDigits(currency: string): number {
  const cached = digitsCache.get(currency);
  if (cached !== undefined) return cached;
  let digits = 2;
  try {
    digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  } catch {
    digits = 2;
  }
  digitsCache.set(currency, digits);
  return digits;
}

export function toMinor(major: number, currency: string): number {
  return Math.round(major * 10 ** currencyDigits(currency));
}

export function toMajor(minor: number, currency: string): number {
  return minor / 10 ** currencyDigits(currency);
}

/**
 * "USD 1,200" style, as used across the design: ISO code, a space, grouped
 * digits. Decimals are shown only when the amount has them.
 */
export function formatMoney(minor: number, currency: string, opts: { compact?: boolean } = {}): string {
  const digits = currencyDigits(currency);
  const major = minor / 10 ** digits;
  const hasFraction = minor % 10 ** digits !== 0;
  let n: string;
  if (opts.compact && Math.abs(major) >= 100_000) {
    n = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(major);
  } else {
    n = new Intl.NumberFormat('en', {
      minimumFractionDigits: hasFraction ? digits : 0,
      maximumFractionDigits: digits,
    }).format(major);
  }
  return `${currency} ${n}`;
}

/** Grouped digits only, for the amount field. */
export function formatAmountInput(raw: string, currency: string): string {
  const digits = currencyDigits(currency);
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const [intPartRaw, ...rest] = cleaned.split('.');
  const intPart = intPartRaw.replace(/^0+(?=\d)/, '');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (digits === 0 || rest.length === 0) return grouped;
  const frac = rest.join('').slice(0, digits);
  return `${grouped || '0'}.${frac}`;
}

export function parseAmountInput(display: string, currency: string): number {
  const n = Number(display.replace(/,/g, ''));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return toMinor(n, currency);
}

/** Sum minor amounts per currency, largest total first. */
export function totalsByCurrency(items: { amountMinor: number; currency: string }[]): {
  currency: string;
  amountMinor: number;
}[] {
  const map = new Map<string, number>();
  for (const it of items) map.set(it.currency, (map.get(it.currency) ?? 0) + it.amountMinor);
  return [...map.entries()]
    .map(([currency, amountMinor]) => ({ currency, amountMinor }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export function formatTotals(items: { amountMinor: number; currency: string }[], sep = ' · '): string {
  const totals = totalsByCurrency(items);
  if (totals.length === 0) return 'Nothing';
  return totals.map((t) => formatMoney(t.amountMinor, t.currency)).join(sep);
}
