import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { AppBar, Card, Screen } from '@/components/layout';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { pickBackup, restoreBackup, shareBackup } from '@/data/backup';
import { saveSettings } from '@/data/repo';
import { useStore } from '@/data/store';
import { shortDate } from '@/domain/dates';
import { useTheme } from '@/hooks/use-theme';

export function SettingsBackup() {
  const db = useSQLiteContext();
  const store = useStore();
  const { c } = useTheme();
  const snack = useSnackbar();
  const [busy, setBusy] = useState<'export' | 'restore' | null>(null);
  const last = store.settings.lastBackupAt;

  const exportNow = async () => {
    setBusy('export');
    try {
      await shareBackup(db);
      await store.updateSettings({ lastBackupAt: new Date().toISOString() });
    } catch {
      snack('Couldn’t make the backup. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    try {
      const backup = await pickBackup();
      if (!backup) return;
      const counts = `${backup.tables.payments.length} payments and ${backup.tables.clients.length} clients`;
      Alert.alert(
        'Replace everything on this phone?',
        `The backup from ${shortDate(backup.exportedAt.slice(0, 10))} has ${counts}. What’s on this phone now will be replaced.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace',
            style: 'destructive',
            onPress: async () => {
              setBusy('restore');
              try {
                const pro = store.settings.proUnlocked;
                await restoreBackup(db, backup);
                // Keep this phone's Pro unlock and onboarding as they were.
                await saveSettings(db, { proUnlocked: pro, onboarded: true });
                await store.reload();
                snack('Backup restored');
              } catch {
                snack('Couldn’t restore that backup.');
              } finally {
                setBusy(null);
              }
            },
          },
        ],
      );
    } catch (e) {
      snack(e instanceof Error ? e.message : 'Couldn’t read that file.');
    }
  };

  return (
    <Screen header={<AppBar title="Backup" />}>
      <Text variant="titleLg" accessibilityRole="header">
        Keep a copy
      </Text>
      <Text variant="body" color="inkMuted">
        Everything lives on this phone. Save a backup file wherever you like, such as your cloud drive, files or a chat
        with yourself, and restore it on a new phone. No server is involved.
      </Text>
      <Card>
        <Text variant="overline" color="inkMuted">
          Last backup
        </Text>
        <Text variant="title">{last ? shortDate(last.slice(0, 10)) : 'Never'}</Text>
      </Card>
      <Button
        label="Save a backup"
        icon={<Icon name="backup" size={20} color={c.onPrimary} />}
        onPress={exportNow}
        loading={busy === 'export'}
      />
      <Button label="Restore from a file" variant="outline" onPress={restore} loading={busy === 'restore'} />
      <Text variant="caption" color="inkSubtle">
        The backup file isn’t encrypted. Keep it somewhere private.
      </Text>
    </Screen>
  );
}
