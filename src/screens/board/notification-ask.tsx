import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { requestNotificationPermission } from '@/notifications/scheduler';

/**
 * Asked once, after the first real payment is added, because Android 13 and
 * later need permission before any reminder can show.
 */
export function NotificationAsk() {
  const store = useStore();
  const { settings, payments } = store;
  const visible = !settings.notificationPermissionAsked && payments.some((p) => !p.isSample);
  const hour = `${settings.reminderHour}:${String(settings.reminderMinute).padStart(2, '0')}`;

  const finish = async (allow: boolean) => {
    if (allow) await requestNotificationPermission();
    // Saving the setting also reschedules, which picks up the new permission.
    await store.updateSettings({ notificationPermissionAsked: true });
  };

  return (
    <Sheet visible={visible} onClose={() => finish(false)} title="Want a nudge when it’s time?">
      <Text variant="body" color="inkMuted">
        Android asks before any app can show reminders. Get Paid only tells you when a payment falls due or a reminder
        is ready, at {hour} or the hour you choose.
      </Text>
      <Button label="Allow reminders" onPress={() => finish(true)} />
      <Button label="Not now" variant="ghost" onPress={() => finish(false)} />
    </Sheet>
  );
}
