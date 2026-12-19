import { describePayment } from './describe';
import { buildLadder, daysLate, nextStep, statusOf } from './ladder';
import { DEFAULT_SETTINGS, type Payment, type PaymentEvent } from './types';

const ladder = buildLadder(DEFAULT_SETTINGS);

const payment = (over: Partial<Payment> = {}): Payment => ({
  id: 1,
  clientId: 1,
  amountMinor: 120000,
  currency: 'USD',
  dueDate: '2027-01-03',
  channel: 'whatsapp',
  note: 'logo redesign',
  createdAt: '2026-12-20T10:00:00Z',
  paidOn: null,
  snoozedUntil: null,
  isSample: false,
  ...over,
});

const sent = (stage: PaymentEvent['stage'], on: string): PaymentEvent => ({
  id: Math.random(),
  paymentId: 1,
  kind: 'reminder_sent',
  stage,
  channel: 'whatsapp',
  on,
  createdAt: on,
});

describe('status', () => {
  it('is due up to and including the due date, overdue after', () => {
    expect(statusOf(payment(), '2027-01-02')).toBe('due');
    expect(statusOf(payment(), '2027-01-03')).toBe('due');
    expect(statusOf(payment(), '2027-01-04')).toBe('overdue');
  });

  it('is paid once paidOn is set, with days late counted to the payment date', () => {
    const p = payment({ paidOn: '2027-01-15' });
    expect(statusOf(p, '2027-02-01')).toBe('paid');
    expect(daysLate(p, '2027-02-01')).toBe(12);
  });
});

describe('ladder', () => {
  it('uses friendly on the due date, firm at 7 and final at 14 days by default', () => {
    expect(ladder.map((s) => [s.key, s.offsetDays])).toEqual([
      ['friendly', 0],
      ['firm', 7],
      ['final', 14],
    ]);
  });

  it('only adds the fourth stage for Pro', () => {
    const settings = { ...DEFAULT_SETTINGS, ladder: { firm: 7, final: 14, extra: 21 } };
    expect(buildLadder(settings)).toHaveLength(3);
    expect(buildLadder({ ...settings, proUnlocked: true }).at(-1)?.key).toBe('extra');
  });

  it('readies friendly on the due date', () => {
    const step = nextStep(payment(), [], ladder, '2027-01-03');
    expect(step?.stage.key).toBe('friendly');
    expect(step?.isReady).toBe(true);
  });

  it('moves to firm after friendly is sent and waits for day 7', () => {
    const events = [sent('friendly', '2027-01-03')];
    const early = nextStep(payment(), events, ladder, '2027-01-08');
    expect(early?.stage.key).toBe('firm');
    expect(early?.readyOn).toBe('2027-01-10');
    expect(early?.isReady).toBe(false);
    expect(nextStep(payment(), events, ladder, '2027-01-10')?.isReady).toBe(true);
  });

  it('skips earlier stages when a later one was sent', () => {
    const step = nextStep(payment(), [sent('firm', '2027-01-12')], ladder, '2027-01-12');
    expect(step?.stage.key).toBe('final');
  });

  it('has no next step after the final stage or once paid', () => {
    expect(nextStep(payment(), [sent('final', '2027-01-17')], ladder, '2027-01-20')).toBeNull();
    expect(nextStep(payment({ paidOn: '2027-01-05' }), [], ladder, '2027-01-20')).toBeNull();
  });

  it('pushes the ready date back while snoozed', () => {
    const p = payment({ snoozedUntil: '2027-01-22' });
    const step = nextStep(p, [sent('friendly', '2027-01-03')], ladder, '2027-01-15');
    expect(step?.readyOn).toBe('2027-01-22');
    expect(step?.isSnoozed).toBe(true);
    expect(step?.isReady).toBe(false);
  });

  it('ignores a snooze that has ended', () => {
    const p = payment({ snoozedUntil: '2027-01-05' });
    expect(nextStep(p, [], ladder, '2027-01-06')?.isReady).toBe(true);
  });
});

describe('describePayment', () => {
  it('offers the firm reminder when it is ready', () => {
    const v = describePayment(payment(), [sent('friendly', '2027-01-03')], ladder, '2027-01-15');
    expect(v.status).toBe('overdue');
    expect(v.chipLabel).toBe('12 days');
    expect(v.actionLabel).toBe('Send firm');
    expect(v.progress).toBe('Friendly sent 3 Jan');
  });

  it('says when the next stage comes when nothing is ready', () => {
    const v = describePayment(payment({ dueDate: '2027-01-11' }), [sent('friendly', '2027-01-11')], ladder, '2027-01-15');
    expect(v.actionLabel).toBeNull();
    expect(v.progress).toBe('Friendly sent 11 Jan · firm on 18 Jan');
  });

  it('labels paid payments on time or late', () => {
    expect(describePayment(payment({ paidOn: '2027-01-03' }), [], ladder, '2027-01-20').chipLabel).toBe('On time');
    expect(describePayment(payment({ paidOn: '2027-01-05' }), [], ladder, '2027-01-20').chipLabel).toBe('2 days late');
  });
});
