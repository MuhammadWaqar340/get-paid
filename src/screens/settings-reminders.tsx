import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { AppBar, Card, Group, Row, Screen, SectionLabel } from '@/components/layout';
import { Toggle } from '@/components/toggle';
import { pickTime } from '@/components/pick-date';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import type { Settings } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { notificationsAllowed, requestNotificationPermission } from '@/notifications/scheduler';

export function SettingsReminders() {
  const store = useStore();
  const { settings } = store;
  const { c } = useTheme();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const time = `${settings.reminderHour}:${String(settings.reminderMinute).padStart(2, '0')}`;

  useEffect(() => {
    notificationsAllowed().then(setAllowed);
  }, []);

  const toggle = (key: keyof Pick<Settings, 'dailyDigest' | 'stageNotes' | 'notificationActions'>) => (v: boolean) =>
    store.updateSettings({ [key]: v });

  const changeTime = async () => {
    const t = await pickTime(settings.reminderHour, settings.reminderMinute);
    if (!t) return;
    // Reminders never arrive at night: keep them between 7:00 and 21:00.
    const hour = Math.min(21, Math.max(7, t[0]));
    store.updateSettings({
      reminderHour: hour,
      reminderMinute: hour === t[0] ? t[1] : 0,
    });
  };

  return (
    <Screen header={<AppBar title="Reminders" />}>
      {allowed === false && (
        <Card style={{ backgroundColor: c.accentSoft, borderColor: c.accentSoft }}>
          <Text variant="title" color="onAccentSoft">
            Reminders are switched off
          </Text>
          <Text variant="body" color="onAccentSoft">
            Android needs your permission before Get Paid can show any reminder.
          </Text>
          <Button
            label="Allow reminders"
            variant="outline"
            onPress={async () => {
              const ok = await requestNotificationPermission();
              if (!ok) await Linking.openSettings();
              setAllowed(await notificationsAllowed());
              await store.reload();
            }}
          />
        </Card>
      )}
      <Group>
        <Row
          title="Reminder time"
          value={`${time} · between 7:00 and 21:00`}
          onPress={changeTime}
          icon={<Icon name="snooze" color={c.accent} />}
        />
      </Group>
      <Text variant="caption" color="inkSubtle">
        Reminders never arrive at night.
      </Text>
      <SectionLabel>Notes</SectionLabel>
      <Group>
        <ToggleRow
          title="Daily summary"
          value="One note: “2 payments need a nudge today”"
          on={settings.dailyDigest}
          onChange={toggle('dailyDigest')}
        />
        <ToggleRow
          title="Stage notes"
          value="When a payment falls due and when each stage is ready"
          on={settings.stageNotes}
          onChange={toggle('stageNotes')}
        />
        <ToggleRow
          title="Actions on the note"
          value="Send reminder, Mark paid, Snooze"
          on={settings.notificationActions}
          onChange={toggle('notificationActions')}
        />
      </Group>
    </Screen>
  );
}

function ToggleRow({
  title,
  value,
  on,
  onChange,
}: {
  title: string;
  value: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Row
      title={title}
      value={value}
      onPress={() => onChange(!on)}
      right={
        <View importantForAccessibility="no-hide-descendants">
          <Toggle value={on} onChange={onChange} />
        </View>
      }
    />
  );
}
