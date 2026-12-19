import { DEFAULT_TEMPLATES, fillTemplate, type FillValues } from './templates';

const values: FillValues = {
  client: 'Northwind Labs',
  amountMinor: 120000,
  currency: 'USD',
  dueDate: '2027-01-03',
  daysLate: 7,
  note: 'the landing page',
  paymentDetails: 'Bank: Example Bank\nAccount: 0000 1111',
  signOff: 'Sam',
};

describe('fillTemplate', () => {
  it('fills every placeholder', () => {
    const out = fillTemplate(DEFAULT_TEMPLATES.warm.firm, values);
    expect(out).toContain('Hi Northwind Labs');
    expect(out).toContain('USD 1,200 for the landing page');
    expect(out).toContain('now 7 days past due');
    expect(out).toContain('Bank: Example Bank');
    expect(out.endsWith('Thank you,\nSam')).toBe(true);
    expect(out).not.toMatch(/\[|\]|\{|\}/);
  });

  it('drops optional parts whose value is empty', () => {
    const out = fillTemplate(DEFAULT_TEMPLATES.warm.firm, { ...values, note: null, paymentDetails: null });
    expect(out).toContain('following up on USD 1,200, now 7 days');
    expect(out).not.toContain('Bank');
    expect(out).not.toMatch(/\n{3,}/);
  });

  it('has a template for every tone and stage', () => {
    for (const tone of ['warm', 'neutral', 'direct'] as const) {
      for (const stage of ['friendly', 'firm', 'final'] as const) {
        expect(fillTemplate(DEFAULT_TEMPLATES[tone][stage], values).length).toBeGreaterThan(40);
      }
    }
  });

  it('leaves unknown brackets alone', () => {
    expect(fillTemplate('Hi [nickname]', values)).toBe('Hi [nickname]');
  });
});
