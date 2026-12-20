import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { addDays, today } from '@/domain/dates';
import { buildLadder } from '@/domain/ladder';
import { toMinor } from '@/domain/money';
import { DEFAULT_SETTINGS, type Channel, type Client, type Payment, type PaymentEvent, type Settings, type Stage, type StageKey } from '@/domain/types';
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
  deleteAccount: () => Promise<void>;
  /** Tester accounts only (server-checked): switch Pro on or off. */
  setTestPro: (on: boolean) => Promise<void>;
}

/** Writes that fail are reported here as well as thrown, so the app can show them. */
type ErrorListener = (message: string) => void;
const errorListeners = new Set<ErrorListener>();
export function onStoreError(listener: ErrorListener): () => void {
  errorListeners.add(listener);
  return () => errorListeners.delete(listener);
}
const report = (e: unknown) => {
  const message = e instanceof Error ? e.message : String(e);
  errorListeners.forEach((l) => l(message));
};

/** The last snapshot per account, so the app opens instantly and reads offline. */
const cacheKey = (userId: string) => `getpaid:snapshot:${userId}`;
async function readCache(userId: string): Promise<Snapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId));
    return raw ? (JSON.parse(raw) as Snapshot) : null;
  } catch {
    return null;
  }
}
const writeCache = (userId: string, snap: Snapshot) =>
  AsyncStorage.setItem(cacheKey(userId), JSON.stringify(snap)).catch(() => {});
export const clearCache = (userId: string) => AsyncStorage.removeItem(cacheKey(userId)).catch(() => {});

const StoreContext = createContext<Store | null>(null);

export const EMPTY: Snapshot = {
  clients: [],
  payments: [],
  events: [],
  settings: DEFAULT_SETTINGS,
  templates: [],
};

/**
 * The signed-in user's data, loaded from Supabase (the source of truth). With no user
 * (signed out) it's empty and ready. Mount it with key={userId} so accounts never mix.
 */
export function StoreProvider({ userId, children }: { userId: string | null; children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [ready, setReady] = useState(userId == null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const snapRef = useRef(snap);
  const hasData = useRef(false);

  const apply = useCallback((next: Snapshot) => {
    snapRef.current = next;
    hasData.current = true;
    setSnap(next);
    setReady(true);
    setLoadError(null);
  }, []);

  const reload = useCallback(async () => {
    if (!userId) return EMPTY;
    const next = await repo.loadSnapshot();
    apply(next);
    writeCache(userId, next);
    return next;
  }, [userId, apply]);

  /**
   * First load and app-resume reloads. With cached data on screen a failed refresh
   * (usually offline) keeps the cache; with nothing to show, it shows the error.
   */
  const load = useCallback(() => {
    reload()
      .then((s) => rescheduleAll(s).catch(() => {}))
      .catch((e: unknown) => {
        if (!hasData.current) setLoadError(e instanceof Error ? e.message : String(e));
      });
  }, [reload]);

  /** Every write goes through here: write, reload, then refresh reminders. */
  const mutate = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      try {
        const result = await fn();
        const next = await reload();
        rescheduleAll(next).catch(() => {});
        return result;
      } catch (e) {
        report(e);
        throw e;
      }
    },
    [reload],
  );

  useEffect(() => {
    if (!userId) return;
    let live = true;
    readCache(userId).then((cached) => {
      if (live && cached && !hasData.current) apply(cached);
    });
    // reload() only sets state after its await, so this doesn't render synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // Reminders are planned from "today", so refresh them when the app comes back.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [userId, load, apply]);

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
      repo.upsertClientByName({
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
      return repo.saveSettings(snapRef.current.settings, { recentCurrencies: recent.slice(0, 4) });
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

      updateSettings: (patch) => mutate(() => repo.saveSettings(snapRef.current.settings, patch)),
      addPayment: (input) =>
        mutate(async () => {
          const clientId = await resolveClient(input);
          const id = await repo.addPayment(toRepo(clientId, input));
          await rememberCurrency(input.currency);
          return id;
        }),
      editPayment: (id, input) =>
        mutate(async () => {
          const clientId = await resolveClient(input);
          await repo.updatePayment(id, toRepo(clientId, input));
          await rememberCurrency(input.currency);
        }),
      markPaid: (id, paidOn = today()) => mutate(() => repo.markPaid(id, paidOn)),
      markUnpaid: (id) => mutate(() => repo.markUnpaid(id)),
      logReminder: (id, stage, channel) => mutate(() => repo.addEvent(id, 'reminder_sent', stage, channel)),
      undoReminder: (eventId) => mutate(() => repo.deleteEvent(eventId)),
      snooze: (id, until) => mutate(() => repo.snooze(id, until)),
      deletePayment: (id) => mutate(() => repo.softDeletePayment(id)),
      restorePayment: (id) => mutate(() => repo.restorePayment(id)),
      updateClient: (id, patch) => mutate(() => repo.updateClient(id, patch)),
      addSample: () =>
        mutate(async () => {
          const currency = snapRef.current.settings.defaultCurrency || 'USD';
          const clientId = await repo.upsertClientByName({ name: 'Sample Client', channel: 'whatsapp' });
          const id = await repo.addPayment({
            clientId,
            amountMinor: toMinor(500, currency),
            currency,
            dueDate: addDays(today(), -8),
            channel: 'whatsapp',
            note: 'website copy',
            isSample: true,
          });
          await repo.addEvent(id, 'reminder_sent', 'friendly', 'whatsapp', addDays(today(), -8));
        }),
      removeSamples: () => mutate(() => repo.removeSamples()),
      saveTemplateSet: (set) => mutate(() => repo.saveTemplateSet(set)),
      deleteTemplateSet: (id) => mutate(() => repo.deleteTemplateSet(id)),
      setTestPro: (on) => mutate(() => repo.setTestPro(on)),
      reload: async () => {
        const next = await reload();
        await rescheduleAll(next).catch(() => {});
      },
      deleteAccount: async () => {
        try {
          await repo.deleteMyAccount();
        } catch (e) {
          report(e);
          throw e;
        }
        await rescheduleAll(EMPTY).catch(() => {});
        if (userId) await clearCache(userId);
      },
    };
  }, [snap, ready, loadError, load, mutate, reload, userId]);

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore(): Store {
  const s = use(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
