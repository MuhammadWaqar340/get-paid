import type { SQLiteDatabase } from 'expo-sqlite';

import { today } from '@/domain/dates';
import {
  DEFAULT_SETTINGS,
  type Channel,
  type Client,
  type EventKind,
  type Payment,
  type PaymentEvent,
  type Settings,
  type StageKey,
} from '@/domain/types';

const now = () => new Date().toISOString();

type ClientRow = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  channel: Channel;
  notes: string | null;
  template_set_id: number | null;
  created_at: string;
};
type PaymentRow = {
  id: number;
  client_id: number;
  amount_minor: number;
  currency: string;
  due_date: string;
  channel: Channel;
  note: string | null;
  created_at: string;
  paid_on: string | null;
  snoozed_until: string | null;
  is_sample: number;
};
type EventRow = {
  id: number;
  payment_id: number;
  kind: EventKind;
  stage: StageKey | null;
  channel: Channel | null;
  happened_on: string;
  created_at: string;
};

const toClient = (r: ClientRow): Client => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  email: r.email,
  channel: r.channel,
  notes: r.notes,
  templateSetId: r.template_set_id,
  createdAt: r.created_at,
});
const toPayment = (r: PaymentRow): Payment => ({
  id: r.id,
  clientId: r.client_id,
  amountMinor: r.amount_minor,
  currency: r.currency,
  dueDate: r.due_date,
  channel: r.channel,
  note: r.note,
  createdAt: r.created_at,
  paidOn: r.paid_on,
  snoozedUntil: r.snoozed_until,
  isSample: r.is_sample === 1,
});
const toEvent = (r: EventRow): PaymentEvent => ({
  id: r.id,
  paymentId: r.payment_id,
  kind: r.kind,
  stage: r.stage,
  channel: r.channel,
  on: r.happened_on,
  createdAt: r.created_at,
});

export interface Snapshot {
  clients: Client[];
  payments: Payment[];
  events: PaymentEvent[];
  settings: Settings;
  templates: TemplateSet[];
}

export interface TemplateSet {
  id: number;
  name: string;
  bodies: Partial<Record<StageKey, string>>;
}

export async function loadSnapshot(db: SQLiteDatabase): Promise<Snapshot> {
  const [clients, payments, events, settingRows, sets, bodies] = await Promise.all([
    db.getAllAsync<ClientRow>('SELECT * FROM clients ORDER BY name COLLATE NOCASE'),
    db.getAllAsync<PaymentRow>('SELECT * FROM payments WHERE deleted_at IS NULL'),
    db.getAllAsync<EventRow>(
      'SELECT e.* FROM events e JOIN payments p ON p.id = e.payment_id WHERE p.deleted_at IS NULL ORDER BY e.happened_on, e.id',
    ),
    db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings'),
    db.getAllAsync<{ id: number; name: string }>('SELECT * FROM template_sets ORDER BY id'),
    db.getAllAsync<{ set_id: number; stage: StageKey; body: string }>('SELECT * FROM templates'),
  ]);
  const settings: Settings = { ...DEFAULT_SETTINGS };
  for (const { key, value } of settingRows) {
    if (key in DEFAULT_SETTINGS) {
      try {
        (settings as unknown as Record<string, unknown>)[key] = JSON.parse(value);
      } catch {
        // Ignore a corrupt value and keep the default.
      }
    }
  }
  return {
    clients: clients.map(toClient),
    payments: payments.map(toPayment),
    events: events.map(toEvent),
    settings,
    templates: sets.map((s) => ({
      id: s.id,
      name: s.name,
      bodies: Object.fromEntries(bodies.filter((b) => b.set_id === s.id).map((b) => [b.stage, b.body])),
    })),
  };
}

export async function saveSettings(db: SQLiteDatabase, patch: Partial<Settings>): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [key, value] of Object.entries(patch)) {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        key,
        JSON.stringify(value),
      );
    }
  });
}

export interface ClientInput {
  name: string;
  phone?: string | null;
  email?: string | null;
  channel?: Channel;
  notes?: string | null;
}

/** Finds a client by name (case-insensitive) or creates one. */
export async function upsertClientByName(db: SQLiteDatabase, input: ClientInput): Promise<number> {
  const name = input.name.trim();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM clients WHERE name = ? COLLATE NOCASE',
    name,
  );
  if (existing) {
    if (input.phone || input.email) {
      await db.runAsync(
        'UPDATE clients SET phone = COALESCE(?, phone), email = COALESCE(?, email) WHERE id = ?',
        input.phone ?? null,
        input.email ?? null,
        existing.id,
      );
    }
    return existing.id;
  }
  const res = await db.runAsync(
    'INSERT INTO clients (name, phone, email, channel, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    name,
    input.phone ?? null,
    input.email ?? null,
    input.channel ?? 'whatsapp',
    input.notes ?? null,
    now(),
  );
  return res.lastInsertRowId;
}

export async function updateClient(db: SQLiteDatabase, id: number, c: Partial<Client>): Promise<void> {
  await db.runAsync(
    `UPDATE clients SET
       name = COALESCE(?, name), phone = ?, email = ?, channel = COALESCE(?, channel),
       notes = ?, template_set_id = ?
     WHERE id = ?`,
    c.name?.trim() ?? null,
    c.phone ?? null,
    c.email ?? null,
    c.channel ?? null,
    c.notes ?? null,
    c.templateSetId ?? null,
    id,
  );
}

export interface PaymentInput {
  clientId: number;
  amountMinor: number;
  currency: string;
  dueDate: string;
  channel: Channel;
  note: string | null;
  isSample?: boolean;
}

export async function addPayment(db: SQLiteDatabase, p: PaymentInput): Promise<number> {
  let id = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO payments (client_id, amount_minor, currency, due_date, channel, note, created_at, is_sample)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      p.clientId,
      p.amountMinor,
      p.currency,
      p.dueDate,
      p.channel,
      p.note,
      now(),
      p.isSample ? 1 : 0,
    );
    id = res.lastInsertRowId;
    await addEvent(db, id, 'created', null, null);
  });
  return id;
}

export async function updatePayment(db: SQLiteDatabase, id: number, p: PaymentInput): Promise<void> {
  await db.runAsync(
    `UPDATE payments SET client_id = ?, amount_minor = ?, currency = ?, due_date = ?, channel = ?, note = ?
     WHERE id = ?`,
    p.clientId,
    p.amountMinor,
    p.currency,
    p.dueDate,
    p.channel,
    p.note,
    id,
  );
}

export async function addEvent(
  db: SQLiteDatabase,
  paymentId: number,
  kind: EventKind,
  stage: StageKey | null,
  channel: Channel | null,
  on: string = today(),
): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO events (payment_id, kind, stage, channel, happened_on, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    paymentId,
    kind,
    stage,
    channel,
    on,
    now(),
  );
  return res.lastInsertRowId;
}

export async function deleteEvent(db: SQLiteDatabase, eventId: number): Promise<void> {
  await db.runAsync('DELETE FROM events WHERE id = ?', eventId);
}

export async function markPaid(db: SQLiteDatabase, id: number, paidOn: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE payments SET paid_on = ?, snoozed_until = NULL WHERE id = ?', paidOn, id);
    await addEvent(db, id, 'paid', null, null, paidOn);
  });
}

export async function markUnpaid(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE payments SET paid_on = NULL WHERE id = ?', id);
    await db.runAsync(
      `DELETE FROM events WHERE id = (SELECT MAX(id) FROM events WHERE payment_id = ? AND kind = 'paid')`,
      id,
    );
  });
}

export async function snooze(db: SQLiteDatabase, id: number, until: string | null): Promise<void> {
  await db.runAsync('UPDATE payments SET snoozed_until = ? WHERE id = ?', until, id);
  if (until) await addEvent(db, id, 'snoozed', null, null);
}

export async function softDeletePayment(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE payments SET deleted_at = ? WHERE id = ?', now(), id);
}

export async function restorePayment(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE payments SET deleted_at = NULL WHERE id = ?', id);
}

export async function purgeDeleted(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM payments WHERE deleted_at IS NOT NULL');
}

export async function removeSamples(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM payments WHERE is_sample = 1');
    await db.runAsync(
      `DELETE FROM clients WHERE name = 'Sample Client' AND id NOT IN (SELECT client_id FROM payments)`,
    );
  });
}

export async function saveTemplateSet(
  db: SQLiteDatabase,
  set: { id: number | null; name: string; bodies: Partial<Record<StageKey, string>> },
): Promise<number> {
  let id = set.id ?? 0;
  await db.withTransactionAsync(async () => {
    if (set.id == null) {
      const res = await db.runAsync('INSERT INTO template_sets (name) VALUES (?)', set.name);
      id = res.lastInsertRowId;
    } else {
      await db.runAsync('UPDATE template_sets SET name = ? WHERE id = ?', set.name, set.id);
    }
    for (const [stage, body] of Object.entries(set.bodies)) {
      await db.runAsync(
        'INSERT INTO templates (set_id, stage, body) VALUES (?, ?, ?) ON CONFLICT(set_id, stage) DO UPDATE SET body = excluded.body',
        id,
        stage,
        body,
      );
    }
  });
  return id;
}

export async function deleteTemplateSet(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE clients SET template_set_id = NULL WHERE template_set_id = ?', id);
    await db.runAsync('DELETE FROM template_sets WHERE id = ?', id);
  });
}
