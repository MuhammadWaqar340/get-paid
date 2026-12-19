import { buildLadder } from '@/domain/ladder';
import { DEFAULT_SETTINGS, type Client, type Payment, type Settings } from '@/domain/types';

import { planNotifications } from './plan';

const client = (id: number, name: string): Client => ({
  id,
  name,
  phone: null,
  email: null,
  channel: 'whatsapp',
  notes: null,
  templateSetId: null,
  createdAt: '',
});

const pay = (id: number, clientId: number, dueDate: string, over: Partial<Payment> = {}): Payment => ({
  id,
  clientId,
  amountMinor: 45000,
  currency: 'USD',
  dueDate,
  channel: 'email',
  note: null,
  createdAt: '',
  paidOn: null,
  snoozedUntil: null,
  isSample: false,
  ...over,
});

const run = (payments: Payment[], settings: Partial<Settings> = {}, nowMinutes = 8 * 60) => {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  return planNotifications({
    clients: [client(1, 'Northwind Labs'), client(2, 'Harbour & Co')],
    payments,
    events: [],
    settings: s,
    ladder: buildLadder(s),
    from: '2027-01-15',
    nowMinutes,
  });
};

describe('planNotifications', () => {
  it('sends one stage note with actions when one payment needs a nudge', () => {
    const plan = run([pay(1, 1, '2027-01-15')]);
    expect(plan[0]).toMatchObject({ on: '2027-01-15', paymentId: 1, title: 'Due today · Northwind Labs', hour: 9, minute: 0 });
  });

  it('groups several into one daily digest', () => {
    const plan = run([pay(1, 1, '2027-01-15'), pay(2, 2, '2027-01-14')]);
    expect(plan[0].title).toBe('2 payments need a nudge today');
    expect(plan[0].body).toBe('Northwind Labs, Harbour & Co');
    expect(plan[0].paymentId).toBeUndefined();
  });

  it('skips today once the reminder hour has passed', () => {
    const plan = run([pay(1, 1, '2027-01-15')], {}, 10 * 60);
    expect(plan.every((n) => n.on > '2027-01-15')).toBe(true);
  });

  it('with the digest off, notes each payment only on the day a stage becomes ready', () => {
    const plan = run([pay(1, 1, '2027-01-15')], { dailyDigest: false });
    expect(plan.map((n) => n.on)).toEqual(['2027-01-15']);
  });

  it('ignores paid payments and samples, and plans nothing when both kinds are off', () => {
    expect(run([pay(1, 1, '2027-01-15', { paidOn: '2027-01-10' }), pay(2, 2, '2027-01-15', { isSample: true })])).toEqual([]);
    expect(run([pay(1, 1, '2027-01-15')], { dailyDigest: false, stageNotes: false })).toEqual([]);
  });

  it('stays quiet during a snooze', () => {
    const plan = run([pay(1, 1, '2027-01-10', { snoozedUntil: '2027-01-20' })]);
    expect(plan[0].on).toBe('2027-01-20');
  });
});
