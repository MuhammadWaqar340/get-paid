import { activeClientIds, canAddForClient, clientHistory } from './history';

const p = (clientId: number, paidOn: string | null, isSample = false) => ({ clientId, paidOn, isSample });

describe('free client limit', () => {
  const three = [p(1, null), p(2, null), p(3, null), p(4, '2027-01-02')];

  it('counts only clients with an unpaid payment, and never samples', () => {
    expect([...activeClientIds([...three, p(9, null, true)])].sort()).toEqual([1, 2, 3]);
  });

  it('blocks a fourth active client on the free plan', () => {
    expect(canAddForClient(null, three, false)).toBe(false);
    expect(canAddForClient(4, three, false)).toBe(false);
  });

  it('always allows another payment for a client who is already active', () => {
    expect(canAddForClient(2, three, false)).toBe(true);
  });

  it('has no limit with Pro', () => {
    expect(canAddForClient(null, three, true)).toBe(true);
  });
});

describe('clientHistory', () => {
  const pay = (dueDate: string, paidOn: string | null) => ({ dueDate, paidOn, isSample: false });

  it('averages days late over paid payments only', () => {
    const h = clientHistory([
      pay('2026-07-01', '2026-07-16'),
      pay('2026-08-01', '2026-08-11'),
      pay('2026-09-01', '2026-09-22'),
      pay('2026-10-01', '2026-10-01'),
      pay('2027-01-01', null),
    ]);
    expect(h.paidCount).toBe(4);
    expect(h.onTimeCount).toBe(1);
    expect(h.averageDaysLate).toBe(12);
    expect(h.longestDelay).toBe(21);
    expect(h.reliability).toBe('late');
  });

  it('waits for two paid payments before labelling a client', () => {
    expect(clientHistory([pay('2026-07-01', '2026-07-30')]).reliability).toBeNull();
  });

  it('counts early payments as on time', () => {
    const h = clientHistory([pay('2026-07-10', '2026-07-01'), pay('2026-08-10', '2026-08-10')]);
    expect(h.averageDaysLate).toBe(0);
    expect(h.reliability).toBe('on-time');
  });
});
