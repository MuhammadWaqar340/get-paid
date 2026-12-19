import { addDays, daysBetween, maxDate, today } from './dates';
import type { LocalDate, Payment, PaymentEvent, Settings, Stage, StageKey, Status } from './types';

/** The stages in order, built from settings. The extra stage needs Pro. */
export function buildLadder(settings: Pick<Settings, 'ladder' | 'proUnlocked'>): Stage[] {
  const stages: Stage[] = [
    { key: 'friendly', numeral: 'I', name: 'Friendly', offsetDays: 0 },
    { key: 'firm', numeral: 'II', name: 'Firm', offsetDays: settings.ladder.firm },
    { key: 'final', numeral: 'III', name: 'Final', offsetDays: settings.ladder.final },
  ];
  if (settings.proUnlocked && settings.ladder.extra != null) {
    stages.push({ key: 'extra', numeral: 'IV', name: 'Last word', offsetDays: settings.ladder.extra });
  }
  return stages.sort((a, b) => a.offsetDays - b.offsetDays);
}

export function stageByKey(ladder: Stage[], key: StageKey | null): Stage | undefined {
  return ladder.find((s) => s.key === key);
}

export function statusOf(p: Pick<Payment, 'paidOn' | 'dueDate'>, ref: LocalDate = today()): Status {
  if (p.paidOn) return 'paid';
  return daysBetween(p.dueDate, ref) > 0 ? 'overdue' : 'due';
}

/** Days past due (0 when not late). For paid payments, days late at the time of payment. */
export function daysLate(p: Pick<Payment, 'paidOn' | 'dueDate'>, ref: LocalDate = today()): number {
  return Math.max(0, daysBetween(p.dueDate, p.paidOn ?? ref));
}

export interface NextStep {
  stage: Stage;
  /** The day the stage is ready, after any snooze. */
  readyOn: LocalDate;
  isReady: boolean;
  isSnoozed: boolean;
}

/**
 * The next ladder stage that has not been sent yet. Sending a later stage
 * skips earlier ones, so the next step is always after the last stage sent.
 */
export function nextStep(
  p: Payment,
  events: Pick<PaymentEvent, 'kind' | 'stage'>[],
  ladder: Stage[],
  ref: LocalDate = today(),
): NextStep | null {
  if (p.paidOn) return null;
  const sentIdx = lastSentIndex(events, ladder);
  const stage = ladder[sentIdx + 1];
  if (!stage) return null;
  const base = addDays(p.dueDate, stage.offsetDays);
  const snoozeActive = !!p.snoozedUntil && p.snoozedUntil > ref;
  const readyOn = snoozeActive ? maxDate(base, p.snoozedUntil!) : base;
  return {
    stage,
    readyOn,
    isReady: readyOn <= ref,
    isSnoozed: snoozeActive && p.snoozedUntil! > base,
  };
}

export function lastSentIndex(events: Pick<PaymentEvent, 'kind' | 'stage'>[], ladder: Stage[]): number {
  let idx = -1;
  for (const e of events) {
    if (e.kind !== 'reminder_sent' || !e.stage) continue;
    const i = ladder.findIndex((s) => s.key === e.stage);
    if (i > idx) idx = i;
  }
  return idx;
}

export function lastSent(
  events: Pick<PaymentEvent, 'kind' | 'stage' | 'on'>[],
  ladder: Stage[],
): { stage: Stage; on: LocalDate } | null {
  let best: { stage: Stage; on: LocalDate; idx: number } | null = null;
  for (const e of events) {
    if (e.kind !== 'reminder_sent' || !e.stage) continue;
    const idx = ladder.findIndex((s) => s.key === e.stage);
    if (idx >= 0 && (!best || idx > best.idx)) best = { stage: ladder[idx], on: e.on, idx };
  }
  return best ? { stage: best.stage, on: best.on } : null;
}

/** Sort for the board: most overdue first, then soonest due. */
export function boardSort(a: Payment, b: Payment): number {
  if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
  return a.id - b.id;
}
