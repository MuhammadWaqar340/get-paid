/** A calendar day in the phone's local time, written YYYY-MM-DD. */
export type LocalDate = string;

export type Channel = 'whatsapp' | 'email' | 'sms' | 'other';
export type Tone = 'warm' | 'neutral' | 'direct';
export type ThemePref = 'system' | 'light' | 'dark';
export type Status = 'due' | 'overdue' | 'paid';

/** Built-in stage keys. Pro users may add one extra stage, `extra`. */
export type StageKey = 'friendly' | 'firm' | 'final' | 'extra';

export interface Stage {
  key: StageKey;
  /** Roman numeral shown on cards: I, II, III, IV. */
  numeral: string;
  name: string;
  /** Days after the due date that this stage becomes ready. */
  offsetDays: number;
}

export interface Client {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  channel: Channel;
  notes: string | null;
  /** Pro: a custom template set for this client. Null uses the default set. */
  templateSetId: number | null;
  createdAt: string;
}

export interface Payment {
  id: number;
  clientId: number;
  /** Amount in the currency's minor unit (cents, etc.). */
  amountMinor: number;
  currency: string;
  dueDate: LocalDate;
  channel: Channel;
  note: string | null;
  createdAt: string;
  paidOn: LocalDate | null;
  snoozedUntil: LocalDate | null;
  isSample: boolean;
}

export type EventKind = 'created' | 'reminder_sent' | 'paid' | 'snoozed' | 'unpaid';

export interface PaymentEvent {
  id: number;
  paymentId: number;
  kind: EventKind;
  stage: StageKey | null;
  channel: Channel | null;
  /** The day it happened, local. */
  on: LocalDate;
  createdAt: string;
}

export interface Settings {
  onboarded: boolean;
  name: string;
  signOff: string;
  defaultCurrency: string;
  recentCurrencies: string[];
  paymentDetails: string;
  includePaymentDetails: boolean;
  tone: Tone;
  theme: ThemePref;
  /** Days after due for each stage. */
  ladder: { firm: number; final: number; extra: number | null };
  reminderHour: number;
  reminderMinute: number;
  dailyDigest: boolean;
  stageNotes: boolean;
  notificationActions: boolean;
  notificationPermissionAsked: boolean;
  /** Read-only here: set on the server after a verified purchase. */
  proUnlocked: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  name: '',
  signOff: '',
  defaultCurrency: 'USD',
  recentCurrencies: [],
  paymentDetails: '',
  includePaymentDetails: true,
  tone: 'warm',
  theme: 'system',
  ladder: { firm: 7, final: 14, extra: null },
  reminderHour: 9,
  reminderMinute: 0,
  dailyDigest: true,
  stageNotes: true,
  notificationActions: true,
  notificationPermissionAsked: false,
  proUnlocked: false,
};

export const CHANNEL_LABEL: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  email: 'Email',
  sms: 'SMS',
  other: 'Other',
};

export const FREE_ACTIVE_CLIENT_LIMIT = 3;
