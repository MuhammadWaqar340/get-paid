import { currencyDigits, formatAmountInput, formatMoney, formatTotals, parseAmountInput } from './money';

describe('money', () => {
  it('knows how many decimals a currency uses', () => {
    expect(currencyDigits('USD')).toBe(2);
    expect(currencyDigits('JPY')).toBe(0);
    expect(currencyDigits('KWD')).toBe(3);
  });

  it('formats with the ISO code and grouping, decimals only when present', () => {
    expect(formatMoney(120000, 'USD')).toBe('USD 1,200');
    expect(formatMoney(120050, 'USD')).toBe('USD 1,200.50');
    expect(formatMoney(85000, 'JPY')).toBe('JPY 85,000');
  });

  it('groups thousands while typing and keeps decimals to the currency', () => {
    expect(formatAmountInput('85000', 'EUR')).toBe('85,000');
    expect(formatAmountInput('1234.567', 'EUR')).toBe('1,234.56');
    expect(formatAmountInput('1234.5', 'JPY')).toBe('1,234');
    expect(formatAmountInput('007', 'USD')).toBe('7');
  });

  it('parses the typed amount into minor units', () => {
    expect(parseAmountInput('1,234.56', 'USD')).toBe(123456);
    expect(parseAmountInput('85,000', 'JPY')).toBe(85000);
    expect(parseAmountInput('', 'USD')).toBe(0);
  });

  it('totals per currency without converting', () => {
    const items = [
      { amountMinor: 10000, currency: 'USD' },
      { amountMinor: 5000, currency: 'EUR' },
      { amountMinor: 20000, currency: 'USD' },
    ];
    expect(formatTotals(items)).toBe('USD 300 · EUR 50');
    expect(formatTotals([])).toBe('Nothing');
  });
});
