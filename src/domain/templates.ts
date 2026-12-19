import { shortDate } from './dates';
import { formatMoney } from './money';
import type { StageKey, Tone } from './types';

/**
 * Template syntax
 * - [placeholder] is replaced with a value (see PLACEHOLDERS).
 * - {optional text} is kept only when every placeholder inside it has a value,
 *   so "{ for [what it's for]}" disappears when there is no note.
 */
export const PLACEHOLDERS = [
  '[client]',
  '[amount]',
  '[due date]',
  '[days late]',
  "[what it's for]",
  '[payment details]',
  '[sign-off]',
] as const;

type Templates = Record<Tone, Record<Exclude<StageKey, 'extra'>, string>>;

export const DEFAULT_TEMPLATES: Templates = {
  warm: {
    friendly:
      "Hi [client], I hope you're well! Just a gentle reminder that [amount]{ for [what it's for]} is due today ([due date]).{\n\n[payment details]}\n\nThanks so much,\n[sign-off]",
    firm:
      "Hi [client], following up on [amount]{ for [what it's for]}, now [days late] days past due. Could you let me know when it will be sent?{\n\n[payment details]}\n\nThank you,\n[sign-off]",
    final:
      "Hi [client], this is my final reminder about [amount]{ for [what it's for]}, which was due on [due date] and is now [days late] days late. I'd be grateful if you could send it this week.{\n\n[payment details]}\n\nThank you,\n[sign-off]",
  },
  neutral: {
    friendly:
      "Hello [client], a quick reminder that the payment of [amount]{ for [what it's for]} is due today ([due date]).{\n\n[payment details]}\n\nBest regards,\n[sign-off]",
    firm:
      "Hello [client], the payment of [amount]{ for [what it's for]} is now [days late] days past due. Please let me know when it will be sent.{\n\n[payment details]}\n\nBest regards,\n[sign-off]",
    final:
      "Hello [client], this is a final reminder about [amount]{ for [what it's for]}, due on [due date] and now [days late] days late. Please send it within the next few days.{\n\n[payment details]}\n\nRegards,\n[sign-off]",
  },
  direct: {
    friendly:
      "Hi [client], the payment of [amount]{ for [what it's for]} is due today ([due date]). Please send it when you can.{\n\n[payment details]}\n\n[sign-off]",
    firm:
      "Hi [client], [amount]{ for [what it's for]} is [days late] days overdue. Please send it today, or tell me the date it will arrive.{\n\n[payment details]}\n\n[sign-off]",
    final:
      "Hi [client], final reminder: [amount]{ for [what it's for]} was due on [due date] and is [days late] days overdue. Please send it now.{\n\n[payment details]}\n\n[sign-off]",
  },
};

/** The Pro extra stage falls back to the final template's wording. */
export function defaultTemplate(tone: Tone, stage: StageKey): string {
  return DEFAULT_TEMPLATES[tone][stage === 'extra' ? 'final' : stage];
}

export const TONE_INFO: Record<Tone, { label: string; blurb: string; sample: string }> = {
  warm: {
    label: 'Warm',
    blurb: 'Kind and relaxed, for clients you know well',
    sample: '“Hope you’re well! Just a gentle reminder…”',
  },
  neutral: {
    label: 'Neutral',
    blurb: 'Polite and to the point',
    sample: '“A quick reminder that the payment is now due.”',
  },
  direct: {
    label: 'Direct',
    blurb: 'Clear, for clients who keep you waiting',
    sample: '“The payment is overdue. Please send it today.”',
  },
};

export interface FillValues {
  client: string;
  amountMinor: number;
  currency: string;
  dueDate: string;
  daysLate: number;
  note: string | null;
  paymentDetails: string | null;
  signOff: string;
}

export function placeholderValues(v: FillValues): Record<string, string> {
  return {
    '[client]': v.client.trim(),
    '[amount]': formatMoney(v.amountMinor, v.currency),
    '[due date]': shortDate(v.dueDate),
    '[days late]': String(v.daysLate),
    "[what it's for]": (v.note ?? '').trim(),
    '[payment details]': (v.paymentDetails ?? '').trim(),
    '[sign-off]': v.signOff.trim(),
  };
}

export function fillTemplate(template: string, v: FillValues): string {
  const values = placeholderValues(v);
  const replace = (s: string) => s.replace(/\[[^\]]+\]/g, (m) => values[m] ?? m);
  // Optional segments: drop when any placeholder inside is empty.
  const withOptional = template.replace(/\{([^{}]*)\}/g, (_, inner: string) => {
    const tokens = inner.match(/\[[^\]]+\]/g) ?? [];
    const allPresent = tokens.every((t) => (values[t] ?? '').length > 0);
    return allPresent ? inner : '';
  });
  return replace(withOptional)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Subject line for email reminders. */
export function emailSubject(stage: StageKey, amount: string, note: string | null): string {
  const what = note?.trim() ? ` for ${note.trim()}` : '';
  switch (stage) {
    case 'friendly':
      return `Payment reminder: ${amount}${what}`;
    case 'firm':
      return `Following up: ${amount}${what}`;
    default:
      return `Final reminder: ${amount}${what}`;
  }
}
