import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { parseLocalDate, today } from '@/domain/dates';
import { buildLadder } from '@/domain/ladder';
import type { Snapshot } from '@/data/repo';

import { planNotifications } from './plan';

export const CHANNEL_ID = 'reminders';
export const CATEGORY_PAYMENT = 'payment';
export const ACTION_SEND = 'send';
export const ACTION_PAID = 'paid';
export const ACTION_SNOOZE = 'snooze';

let configured = false;

/** Channel, category and foreground behaviour. Safe to call more than once. */
export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Payment reminders',
      description: 'When a payment falls due and when a reminder is ready to send',
      importance: AndroidImportance.DEFAULT,
    });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY_PAYMENT, [
    { identifier: ACTION_SEND, buttonTitle: 'Send reminder', options: { opensAppToForeground: true } },
    { identifier: ACTION_PAID, buttonTitle: 'Mark paid', options: { opensAppToForeground: true } },
    { identifier: ACTION_SNOOZE, buttonTitle: 'Snooze 3 days', options: { opensAppToForeground: true } },
  ]);
}

export async function notificationsAllowed(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

/**
 * Cancels every scheduled note and schedules the current plan. Called after
 * any change to payments or reminder settings, and when the app opens.
 */
export async function rescheduleAll(snapshot: Snapshot): Promise<void> {
  if (Platform.OS === 'web') return;
  await configureNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await notificationsAllowed())) return;

  const now = new Date();
  const plan = planNotifications({
    ...snapshot,
    ladder: buildLadder(snapshot.settings),
    from: today(),
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
  });
  const withActions = snapshot.settings.notificationActions;

  for (const n of plan) {
    const when = parseLocalDate(n.on);
    when.setHours(n.hour, n.minute, 0, 0);
    if (when.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: {
        title: n.title,
        body: n.body,
        data: n.paymentId ? { paymentId: n.paymentId } : {},
        ...(n.paymentId && withActions ? { categoryIdentifier: CATEGORY_PAYMENT } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
        channelId: CHANNEL_ID,
      },
    });
  }
}
