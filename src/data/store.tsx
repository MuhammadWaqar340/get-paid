import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { addDays, today } from '@/domain/dates';
import { buildLadder } from '@/domain/ladder';
import { toMinor } from '@/domain/money';
import type { Channel, Client, Payment, PaymentEvent, Settings, Stage, StageKey } from '@/domain/types';
import { rescheduleAll } from '@/notifications/scheduler';

import * as repo from './repo';
import type { PaymentInput, Snapshot, TemplateSet } from './repo';

export interface NewPaymentInput {
  clientName: string;
  clientPhone?: string | null;
  clientEmail?: string | null;
  amountMinor: number;
  currency: string;
  dueDate: string;
  channel: Channel;
  note: string | null;
}

interface Store extends Snapshot {
  ready: boolean;
  loadError: string | null;
  retryLoad: () => void;
  ladder: Stage[];
  clientById: (id: number) => Client | undefined;
  paymentById: (id: number) => Payment | undefined;
  eventsFor: (paymentId: number) => PaymentEvent[];
  paymentsForClient: (clientId: number) => Payment[];
  templateSetById: (id: number | null) => TemplateSet | undefined;

  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  addPayment: (input: NewPaymentInput) => Promise<number>;
  editPayment: (id: number, input: NewPaymentInput) => Promise<void>;
  markPaid: (id: number, paidOn?: string) => Promise<void>;
  markUnpaid: (id: number) => Promise<void>;
  logReminder: (id: number, stage: StageKey, channel: Channel) => Promise<number>;
  undoReminder: (eventId: number) => Promise<void>;
  snooze: (id: number, until: string | null) => Promise<void>;
  deletePayment: (id: number) => Promise<void>;
  restorePayment: (id: number) => Promise<void>;
  updateClient: (id: number, patch: Partial<Client>) => Promise<void>;
  addSample: () => Promise<void>;
  removeSamples: () => Promise<void>;
  saveTemplateSet: (set: { id: number | null; name: string; bodies: Partial<Record<StageKey, string>> }) => Promise<number>;
  deleteTemplateSet: (id: number) => Promise<void>;
  reload: () => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

const EMPTY: Snapshot = {
  clients: [],
  payments: [],
  events: [],
  settings: {} as Settings,
  templates: [],
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const snapRef = useRef(snap);

  const reload = useCallback(async () => {
    const next = await repo.loadSnapshot(db);
    snapRef.current = next;
    setSnap(next);
    setReady(true);
    setLoadError(null);
    return next;
  }, [db]);

  /** First load and app-resume reloads: on failure, show an error instead of a blank screen. */
  const load = useCallback(() => {
    reload()
      .then((s) => rescheduleAll(s).catch(() => {}))
      .catch((e: unknown) => setLoadError(e instanceof Error ? e.message : String(e)));
  }, [reload]);

  /** Every write goes through here: write, reload, then refresh reminders. */
  const mutate = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      const result = await fn();
      const next = await reload();
      rescheduleAll(next).catch(() => {});
      return result;
    },
    [reload],
  );

  useEffect(() => {
    // reload() only sets state after its await, so this doesn't render synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // Reminders are planned from "today", so refresh them when the app comes back.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });
    return () => sub.remove();
  }, [load]);

  const store = useMemo<Store>(() => {
    const ladder = snap.settings.ladder ? buildLadder(snap.settings) : [];
    const clients = new Map(snap.clients.map((c) => [c.id, c]));
    const payments = new Map(snap.payments.map((p) => [p.id, p]));
    const events = new Map<number, PaymentEvent[]>();
    for (const e of snap.events) {
      const list = events.get(e.paymentId) ?? [];
      list.push(e);
      events.set(e.paymentId, list);
    }

    const resolveClient = async (input: NewPaymentInput) =>
      repo.upsertClientByName(db, {
        name: input.clientName,
        phone: input.clientPhone || null,
        email: input.clientEmail || null,
        channel: input.channel,
      });

    const toRepo = (clientId: number, input: NewPaymentInput): PaymentInput => ({
      clientId,
      amountMinor: input.amountMinor,
      currency: input.currency,
      dueDate: input.dueDate,
      channel: input.channel,
      note: input.note?.trim() || null,
    });

    const rememberCurrency = (currency: string) => {
      const recent = [currency, ...(snapRef.current.settings.recentCurrencies ?? []).filter((c) => c !== currency)];
      return repo.saveSettings(db, { recentCurrencies: recent.slice(0, 4) });
    };

    return {
      ...snap,
      ready,
      loadError,
      retryLoad: load,
      ladder,
      clientById: (id) => clients.get(id),
      paymentById: (id) => payments.get(id),
      eventsFor: (id) => events.get(id) ?? [],
      paymentsForClient: (id) => snap.payments.filter((p) => p.clientId === id),
      templateSetById: (id) => (id == null ? undefined : snap.templates.find((t) => t.id === id)),

      updateSettings: (patch) => mutate(() => repo.saveSettings(db, patch)),
      addPayment: (input) =>
        mutate(async () => {
          const clientId = await resolveClient(input);
          const id = await repo.addPayment(db, toRepo(clientId, input));
          await rememberCurrency(input.currency);
          return id;
        }),
      editPayment: (id, input) =>
        mutate(async () => {
          const clientId = await resolveClient(input);
          await repo.updatePayment(db, id, toRepo(clientId, input));
          await rememberCurrency(input.currency);
        }),
      markPaid: (id, paidOn = today()) => mutate(() => repo.markPaid(db, id, paidOn)),
      markUnpaid: (id) => mutate(() => repo.markUnpaid(db, id)),
      logReminder: (id, stage, channel) => mutate(() => repo.addEvent(db, id, 'reminder_sent', stage, channel)),
      undoReminder: (eventId) => mutate(() => repo.deleteEvent(db, eventId)),
      snooze: (id, until) => mutate(() => repo.snooze(db, id, until)),
      deletePayment: (id) => mutate(() => repo.softDeletePayment(db, id)),
      restorePayment: (id) => mutate(() => repo.restorePayment(db, id)),
      updateClient: (id, patch) => mutate(() => repo.updateClient(db, id, patch)),
      addSample: () =>
        mutate(async () => {
          const currency = snapRef.current.settings.defaultCurrency || 'USD';
          const clientId = await repo.upsertClientByName(db, { name: 'Sample Client', channel: 'whatsapp' });
          const id = await repo.addPayment(db, {
            clientId,
            amountMinor: toMinor(500, currency),
            currency,
            dueDate: addDays(today(), -8),
            channel: 'whatsapp',
            note: 'website copy',
            isSample: true,
          });
          await repo.addEvent(db, id, 'reminder_sent', 'friendly', 'whatsapp', addDays(today(), -8));
        }),
      removeSamples: () => mutate(() => repo.removeSamples(db)),
      saveTemplateSet: (set) => mutate(() => repo.saveTemplateSet(db, set)),
      deleteTemplateSet: (id) => mutate(() => repo.deleteTemplateSet(db, id)),
      reload: async () => {
        const next = await reload();
        await rescheduleAll(next).catch(() => {});
      },
    };
  }, [snap, ready, loadError, load, db, mutate, reload]);

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore(): Store {
  const s = use(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
