import { daysBetween } from './dates';
import { FREE_ACTIVE_CLIENT_LIMIT, type Payment } from './types';

export interface ClientHistory {
  paidCount: number;
  onTimeCount: number;
  /** Rounded average days late across paid payments (early counts as 0). */
  averageDaysLate: number | null;
  longestDelay: number | null;
  reliability: 'on-time' | 'late' | null;
}

/** Stats from paid payments only, so open ones never skew the average. */
export function clientHistory(payments: Pick<Payment, 'dueDate' | 'paidOn' | 'isSample'>[]): ClientHistory {
  const paid = payments.filter((p) => p.paidOn && !p.isSample);
  if (paid.length === 0) {
    return { paidCount: 0, onTimeCount: 0, averageDaysLate: null, longestDelay: null, reliability: null };
  }
  const lates = paid.map((p) => Math.max(0, daysBetween(p.dueDate, p.paidOn!)));
  const onTime = lates.filter((d) => d === 0).length;
  const avg = Math.round(lates.reduce((a, b) => a + b, 0) / lates.length);
  return {
    paidCount: paid.length,
    onTimeCount: onTime,
    averageDaysLate: avg,
    longestDelay: Math.max(...lates),
    // Two paid payments before labelling anyone, so one slip doesn't brand a client.
    reliability: paid.length < 2 ? null : avg <= 2 ? 'on-time' : 'late',
  };
}

/** A client is active while any of their payments is unpaid. Samples don't count. */
export function activeClientIds(payments: Pick<Payment, 'clientId' | 'paidOn' | 'isSample'>[]): Set<number> {
  return new Set(payments.filter((p) => !p.paidOn && !p.isSample).map((p) => p.clientId));
}

/**
 * Whether a new unpaid payment for this client is allowed on the free plan.
 * Adding to a client who is already active never counts against the limit.
 */
export function canAddForClient(
  clientId: number | null,
  payments: Pick<Payment, 'clientId' | 'paidOn' | 'isSample'>[],
  proUnlocked: boolean,
): boolean {
  if (proUnlocked) return true;
  const active = activeClientIds(payments);
  if (clientId != null && active.has(clientId)) return true;
  return active.size < FREE_ACTIVE_CLIENT_LIMIT;
}
