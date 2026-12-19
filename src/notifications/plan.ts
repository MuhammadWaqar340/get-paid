import { addDays, daysBetween } from '@/domain/dates';
import { nextStep } from '@/domain/ladder';
import { formatMoney } from '@/domain/money';
import type { Client, LocalDate, Payment, PaymentEvent, Settings, Stage } from '@/domain/types';

export interface PlannedNotification {
  id: string;
  on: LocalDate;
  hour: number;
  minute: number;
  title: string;
  body: string;
  /** Set for a note about one payment: it carries Send, Mark paid and Snooze. */
  paymentId?: number;
}

export const HORIZON_DAYS = 14;
export const MAX_SCHEDULED = 60;

interface Input {
  clients: Client[];
  payments: Payment[];
  events: PaymentEvent[];
  settings: Settings;
  ladder: Stage[];
  /** Today, local. */
  from: LocalDate;
  /** Minutes since midnight now; today's note is skipped if its time has passed. */
  nowMinutes: number;
}

/**
 * Works out every local notification for the next two weeks, assuming
 * nothing changes. The app throws the plan away and makes a new one whenever
 * a payment changes or the app opens, so the plan is always current.
 */
export function planNotifications(input: Input): PlannedNotification[] {
  const { settings, ladder, from, nowMinutes } = input;
  if (!settings.dailyDigest && !settings.stageNotes) return [];
  const clientName = new Map(input.clients.map((c) => [c.id, c.name]));
  const eventsBy = new Map<number, PaymentEvent[]>();
  for (const e of input.events) {
    const list = eventsBy.get(e.paymentId) ?? [];
    list.push(e);
    eventsBy.set(e.paymentId, list);
  }

  const open = input.payments.filter((p) => !p.paidOn && !p.isSample);
  const reminderMinutes = settings.reminderHour * 60 + settings.reminderMinute;
  const out: PlannedNotification[] = [];

  for (let i = 0; i <= HORIZON_DAYS && out.length < MAX_SCHEDULED; i++) {
    if (i === 0 && nowMinutes >= reminderMinutes) continue;
    const day = addDays(from, i);
    const pending: { p: Payment; stage: Stage; isNew: boolean }[] = [];
    for (const p of open) {
      const step = nextStep(p, eventsBy.get(p.id) ?? [], ladder, day);
      if (step?.isReady) pending.push({ p, stage: step.stage, isNew: step.readyOn === day });
    }
    if (pending.length === 0) continue;

    const single = (x: (typeof pending)[number]) => out.push(stageNote(x.p, x.stage, day, clientName));

    if (settings.dailyDigest) {
      if (pending.length === 1 && settings.stageNotes) single(pending[0]);
      else out.push(digest(pending.map((x) => x.p), day, clientName));
    } else {
      for (const x of pending) if (x.isNew) single(x);
    }
  }

  return out.slice(0, MAX_SCHEDULED).map((n) => ({ ...n, hour: settings.reminderHour, minute: settings.reminderMinute }));
}

function stageNote(p: Payment, stage: Stage, day: LocalDate, names: Map<number, string>): PlannedNotification {
  const name = names.get(p.clientId) ?? 'A client';
  const amount = formatMoney(p.amountMinor, p.currency);
  const late = Math.max(0, daysBetween(p.dueDate, day));
  const isDueToday = late === 0;
  return {
    id: `gp-${day}-p${p.id}`,
    on: day,
    hour: 0,
    minute: 0,
    paymentId: p.id,
    title: isDueToday ? `Due today · ${name}` : `${stage.name} reminder ready · ${name}`,
    body: isDueToday
      ? `${amount} is due today. Send a ${stage.name.toLowerCase()} reminder?`
      : `${amount} is ${late} ${late === 1 ? 'day' : 'days'} late. Your ${stage.name.toLowerCase()} message is ready.`,
  };
}

function digest(payments: Payment[], day: LocalDate, names: Map<number, string>): PlannedNotification {
  const n = payments.length;
  const who = [...new Set(payments.map((p) => names.get(p.clientId) ?? 'A client'))];
  const shown = who.slice(0, 3).join(', ') + (who.length > 3 ? ` and ${who.length - 3} more` : '');
  return {
    id: `gp-${day}-digest`,
    on: day,
    hour: 0,
    minute: 0,
    title: `${n} ${n === 1 ? 'payment needs' : 'payments need'} a nudge today`,
    body: shown,
  };
}
