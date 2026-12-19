import { daysBetween, relativeDue, shortDate, today, weekdayDate } from './dates';
import { daysLate, lastSent, nextStep, statusOf, type NextStep } from './ladder';
import { formatMoney } from './money';
import { defaultTemplate, emailSubject, fillTemplate } from './templates';
import type { Client, LocalDate, Payment, PaymentEvent, Settings, Stage, StageKey, Status } from './types';

export interface PaymentView {
  status: Status;
  daysLate: number;
  /** Short label for the status chip: "12 days", "Today", "In 3 days", "On time". */
  chipLabel: string;
  /** One line under the client: what happened and what comes next. */
  progress: string;
  next: NextStep | null;
  /** The action to offer, when a stage is ready to send. */
  actionLabel: string | null;
}

export function describePayment(
  p: Payment,
  events: PaymentEvent[],
  ladder: Stage[],
  ref: LocalDate = today(),
): PaymentView {
  const status = statusOf(p, ref);
  const late = daysLate(p, ref);
  const next = nextStep(p, events, ladder, ref);
  const sent = lastSent(events, ladder);

  if (status === 'paid') {
    return {
      status,
      daysLate: late,
      chipLabel: late === 0 ? 'On time' : `${late} ${late === 1 ? 'day' : 'days'} late`,
      progress: `paid ${shortDate(p.paidOn!, ref)}`,
      next: null,
      actionLabel: null,
    };
  }

  const parts: string[] = [];
  if (sent) parts.push(`${sent.stage.name} sent ${shortDate(sent.on, ref)}`);
  let actionLabel: string | null = null;
  if (next?.isReady) {
    actionLabel = `Send ${next.stage.name.toLowerCase()}`;
    if (!sent) parts.push(`${next.stage.name} reminder ready`);
  } else if (next?.isSnoozed) {
    parts.push(`snoozed until ${shortDate(next.readyOn, ref)}`);
  } else if (next && status === 'overdue') {
    parts.push(`${next.stage.name.toLowerCase()} on ${shortDate(next.readyOn, ref)}`);
  } else if (next && !sent) {
    parts.push(`Due ${weekdayDate(p.dueDate)}`);
  } else if (!next) {
    parts.push('all reminders sent');
  }
  const progress = parts.join(' · ');
  return {
    status,
    daysLate: late,
    chipLabel: relativeDue(p.dueDate, ref),
    progress: progress.charAt(0).toUpperCase() + progress.slice(1),
    next,
    actionLabel,
  };
}

/** Which template text to use: the client's Pro set first, then the default for the tone. */
export function resolveTemplate(
  stage: StageKey,
  settings: Pick<Settings, 'tone' | 'proUnlocked'>,
  clientSet: { bodies: Partial<Record<StageKey, string>> } | undefined,
): string {
  const custom = settings.proUnlocked ? clientSet?.bodies[stage] : undefined;
  return custom?.trim() ? custom : defaultTemplate(settings.tone, stage);
}

export function composeMessage(opts: {
  payment: Payment;
  client: Client;
  stage: StageKey;
  settings: Settings;
  template: string;
  includeDetails: boolean;
  ref?: LocalDate;
}): { body: string; subject: string } {
  const { payment: p, client, settings } = opts;
  const ref = opts.ref ?? today();
  const body = fillTemplate(opts.template, {
    client: client.name,
    amountMinor: p.amountMinor,
    currency: p.currency,
    dueDate: p.dueDate,
    daysLate: Math.max(0, daysBetween(p.dueDate, ref)),
    note: p.note,
    paymentDetails: opts.includeDetails ? settings.paymentDetails : null,
    signOff: settings.signOff || settings.name,
  });
  return { body, subject: emailSubject(opts.stage, formatMoney(p.amountMinor, p.currency), p.note) };
}
