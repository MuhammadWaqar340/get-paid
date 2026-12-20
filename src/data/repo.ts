/**
 * Data access for Get Paid on Supabase. Every table has Row Level Security, and
 * user_id defaults to the signed-in user on insert, so these queries never pass a
 * user id: the server scopes every read and write to the caller's own rows.
 */
import type { PostgrestError } from '@supabase/supabase-js';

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
import { supabase } from '@/lib/supabase';

/** An error from the server, with a message that can be shown as is. */
export class DataError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

function fail(e: PostgrestError | { message: string } | null): never {
  const err = e as Partial<PostgrestError> | null;
  if (err?.hint === 'free_client_limit') throw new DataError(err.message ?? 'Free plan limit reached', 'free_limit');
  if (err?.hint === 'not_a_tester') throw new DataError(err.message ?? 'Only test accounts can do this.', 'not_a_tester');
  if (err?.code === '23505') throw new DataError('A client with that name already exists.', 'duplicate');
  const msg = err?.message ?? 'Unknown error';
  if (/network|fetch|timed? ?out/i.test(msg)) {
    throw new DataError('Couldn’t reach Get Paid. Check your connection and try again.', 'offline');
  }
  throw new DataError(msg, err?.code);
}

/** Unwraps a Supabase result, throwing a DataError on failure. */
async function run<T>(q: PromiseLike<{ data: T; error: PostgrestError | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) fail(error);
  return data;
}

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
  is_sample: boolean;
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
  amountMinor: Number(r.amount_minor),
  currency: r.currency,
  dueDate: r.due_date,
  channel: r.channel,
  note: r.note,
  createdAt: r.created_at,
  paidOn: r.paid_on,
  snoozedUntil: r.snoozed_until,
  isSample: r.is_sample,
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

/** Settings live in profiles.settings (JSON); Pro comes from the server-only column. */
function toSettings(stored: unknown, proUnlocked: boolean): Settings {
  const settings: Settings = { ...DEFAULT_SETTINGS };
  if (stored && typeof stored === 'object') {
    for (const [key, value] of Object.entries(stored)) {
      if (key in DEFAULT_SETTINGS && key !== 'proUnlocked') {
        (settings as unknown as Record<string, unknown>)[key] = value;
      }
    }
  }
  settings.proUnlocked = proUnlocked;
  return settings;
}

export async function loadSnapshot(): Promise<Snapshot> {
  // Deletes are soft for a few seconds so they can be undone; purge any leftovers first.
  await run(supabase.from('payments').delete().not('deleted_at', 'is', null));

  const [profile, clients, payments, events, sets, bodies] = await Promise.all([
    run(supabase.from('profiles').select('settings, pro_unlocked').maybeSingle()),
    run(supabase.from('clients').select('*').order('name')),
    run(supabase.from('payments').select('*').is('deleted_at', null)),
    run(supabase.from('payment_events').select('*').order('happened_on').order('id')),
    run(supabase.from('template_sets').select('id, name').order('id')),
    run(supabase.from('templates').select('set_id, stage, body')),
  ]);
  const live = new Set((payments as PaymentRow[]).map((p) => p.id));
  const bodyRows = bodies as { set_id: number; stage: StageKey; body: string }[];
  return {
    clients: (clients as ClientRow[]).map(toClient),
    payments: (payments as PaymentRow[]).map(toPayment),
    events: (events as EventRow[]).filter((e) => live.has(e.payment_id)).map(toEvent),
    settings: toSettings(profile?.settings, profile?.pro_unlocked ?? false),
    templates: (sets as { id: number; name: string }[]).map((s) => ({
      id: s.id,
      name: s.name,
      bodies: Object.fromEntries(bodyRows.filter((b) => b.set_id === s.id).map((b) => [b.stage, b.body])),
    })),
  };
}

export async function saveSettings(current: Settings, patch: Partial<Settings>): Promise<void> {
  const { proUnlocked: _serverOnly, ...rest } = { ...current, ...patch };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new DataError('You’re signed out. Sign in again to continue.', 'signed_out');
  await run(
    supabase
      .from('profiles')
      .update({ settings: rest, display_name: rest.name || null, updated_at: new Date().toISOString() })
      .eq('id', auth.user.id),
  );
}

export interface ClientInput {
  name: string;
  phone?: string | null;
  email?: string | null;
  channel?: Channel;
  notes?: string | null;
}

/** Finds a client by name (case-insensitive) or creates one. */
export async function upsertClientByName(input: ClientInput): Promise<number> {
  const name = input.name.trim();
  const escaped = name.replace(/[\\%_]/g, (ch) => `\\${ch}`);
  const candidates = await run(supabase.from('clients').select('id, name').ilike('name', escaped));
  // ilike treats some characters as wildcards; confirm an exact, case-insensitive match.
  const found = (candidates as { id: number; name: string }[]).find(
    (c) => c.name.toLowerCase() === name.toLowerCase(),
  );
  if (found) {
    const patch: Record<string, string> = {};
    if (input.phone) patch.phone = input.phone;
    if (input.email) patch.email = input.email;
    if (Object.keys(patch).length) await run(supabase.from('clients').update(patch).eq('id', found.id));
    return found.id;
  }
  const row = await run(
    supabase
      .from('clients')
      .insert({
        name,
        phone: input.phone ?? null,
        email: input.email ?? null,
        channel: input.channel ?? 'whatsapp',
        notes: input.notes ?? null,
      })
      .select('id')
      .single(),
  );
  return (row as { id: number }).id;
}

export async function updateClient(id: number, c: Partial<Client>): Promise<void> {
  const patch: Record<string, unknown> = {
    phone: c.phone ?? null,
    email: c.email ?? null,
    notes: c.notes ?? null,
    template_set_id: c.templateSetId ?? null,
  };
  if (c.name?.trim()) patch.name = c.name.trim();
  if (c.channel) patch.channel = c.channel;
  await run(supabase.from('clients').update(patch).eq('id', id));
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

export async function addPayment(p: PaymentInput): Promise<number> {
  const row = await run(
    supabase
      .from('payments')
      .insert({
        client_id: p.clientId,
        amount_minor: p.amountMinor,
        currency: p.currency,
        due_date: p.dueDate,
        channel: p.channel,
        note: p.note,
        is_sample: p.isSample ?? false,
      })
      .select('id')
      .single(),
  );
  const id = (row as { id: number }).id;
  await addEvent(id, 'created', null, null);
  return id;
}

export async function updatePayment(id: number, p: PaymentInput): Promise<void> {
  await run(
    supabase
      .from('payments')
      .update({
        client_id: p.clientId,
        amount_minor: p.amountMinor,
        currency: p.currency,
        due_date: p.dueDate,
        channel: p.channel,
        note: p.note,
      })
      .eq('id', id),
  );
}

export async function addEvent(
  paymentId: number,
  kind: EventKind,
  stage: StageKey | null,
  channel: Channel | null,
  on: string = today(),
): Promise<number> {
  const row = await run(
    supabase
      .from('payment_events')
      .insert({ payment_id: paymentId, kind, stage, channel, happened_on: on })
      .select('id')
      .single(),
  );
  return (row as { id: number }).id;
}

export async function deleteEvent(eventId: number): Promise<void> {
  await run(supabase.from('payment_events').delete().eq('id', eventId));
}

export async function markPaid(id: number, paidOn: string): Promise<void> {
  await run(supabase.from('payments').update({ paid_on: paidOn, snoozed_until: null }).eq('id', id));
  await addEvent(id, 'paid', null, null, paidOn);
}

export async function markUnpaid(id: number): Promise<void> {
  await run(supabase.from('payments').update({ paid_on: null }).eq('id', id));
  const last = await run(
    supabase
      .from('payment_events')
      .select('id')
      .eq('payment_id', id)
      .eq('kind', 'paid')
      .order('id', { ascending: false })
      .limit(1),
  );
  const found = (last as { id: number }[])[0];
  if (found) await deleteEvent(found.id);
}

export async function snooze(id: number, until: string | null): Promise<void> {
  await run(supabase.from('payments').update({ snoozed_until: until }).eq('id', id));
  if (until) await addEvent(id, 'snoozed', null, null);
}

export async function softDeletePayment(id: number): Promise<void> {
  await run(supabase.from('payments').update({ deleted_at: new Date().toISOString() }).eq('id', id));
}

export async function restorePayment(id: number): Promise<void> {
  await run(supabase.from('payments').update({ deleted_at: null }).eq('id', id));
}

export async function removeSamples(): Promise<void> {
  await run(supabase.from('payments').delete().eq('is_sample', true));
  // Drop the sample client if nothing else points at it.
  const sample = await run(supabase.from('clients').select('id').eq('name', 'Sample Client'));
  for (const { id } of sample as { id: number }[]) {
    const used = await run(supabase.from('payments').select('id').eq('client_id', id).limit(1));
    if ((used as unknown[]).length === 0) await run(supabase.from('clients').delete().eq('id', id));
  }
}

export async function saveTemplateSet(set: {
  id: number | null;
  name: string;
  bodies: Partial<Record<StageKey, string>>;
}): Promise<number> {
  let id = set.id;
  if (id == null) {
    const row = await run(supabase.from('template_sets').insert({ name: set.name }).select('id').single());
    id = (row as { id: number }).id;
  } else {
    await run(supabase.from('template_sets').update({ name: set.name }).eq('id', id));
  }
  const rows = Object.entries(set.bodies).map(([stage, body]) => ({ set_id: id, stage, body }));
  if (rows.length) await run(supabase.from('templates').upsert(rows, { onConflict: 'set_id,stage' }));
  return id;
}

export async function deleteTemplateSet(id: number): Promise<void> {
  // Clients using it fall back to the default set (on delete set null).
  await run(supabase.from('template_sets').delete().eq('id', id));
}

/** Google Play requires in-app account deletion: removes the account and every row it owns. */
export async function deleteMyAccount(): Promise<void> {
  await run(supabase.rpc('delete_my_account'));
}

/** Whether this account is on the server's tester list (private.testers). */
export async function isTester(): Promise<boolean> {
  return Boolean(await run(supabase.rpc('is_tester')));
}

/** Tester accounts only: turns Pro on or off on the server, for trying Pro and the free limit. */
export async function setTestPro(on: boolean): Promise<void> {
  await run(supabase.rpc('set_test_pro', { p_on: on }));
}
