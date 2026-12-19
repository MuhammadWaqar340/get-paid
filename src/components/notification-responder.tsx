import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { addDays, today } from '@/domain/dates';
import { useStore } from '@/data/store';
import { ACTION_PAID, ACTION_SEND, ACTION_SNOOZE } from '@/notifications/scheduler';

import { useSnackbar } from './snackbar';

/** Handles taps and the Send / Mark paid / Snooze buttons on reminder notes. */
export function NotificationResponder() {
  const store = useStore();
  const snack = useSnackbar();
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });
  const handled = useRef(new Set<string>());
  const last = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!last) return;
    const key = `${last.notification.request.identifier}:${last.actionIdentifier}:${last.notification.date}`;
    if (handled.current.has(key)) return;
    handled.current.add(key);

    const s = storeRef.current;
    const raw = last.notification.request.content.data?.paymentId;
    const paymentId = typeof raw === 'number' ? raw : Number(raw);
    const payment = Number.isFinite(paymentId) ? s.paymentById(paymentId) : undefined;

    if (!payment) {
      router.navigate('/');
      return;
    }
    const name = s.clientById(payment.clientId)?.name ?? 'Client';
    switch (last.actionIdentifier) {
      case ACTION_PAID:
        s.markPaid(payment.id).then(() =>
          snack(`${name} marked as paid`, { label: 'Undo', onPress: () => s.markUnpaid(payment.id) }),
        );
        router.navigate('/');
        break;
      case ACTION_SNOOZE:
        s.snooze(payment.id, addDays(today(), 3)).then(() => snack(`Reminders for ${name} paused for 3 days`));
        router.navigate('/');
        break;
      case ACTION_SEND:
        router.navigate({ pathname: '/payment/[id]/send', params: { id: String(payment.id) } });
        break;
      default:
        router.navigate({ pathname: '/payment/[id]', params: { id: String(payment.id) } });
    }
    Notifications.clearLastNotificationResponse();
  }, [last, snack]);

  return null;
}
