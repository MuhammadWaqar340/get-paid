import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { AppBar, Group, Row, Screen, SectionLabel } from '@/components/layout';
import { Text } from '@/components/text';
import { useAuth } from '@/data/auth';
import { clearCache, EMPTY, useStore } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';
import { rescheduleAll } from '@/notifications/scheduler';
import { space } from '@/theme';

export function SettingsAccount() {
  const { session } = useAuth();
  const store = useStore();
  const { c } = useTheme();
  const [busy, setBusy] = useState<'out' | 'delete' | null>(null);
  const userId = session?.user.id ?? null;

  /** Signing out leaves nothing behind on the phone: no cache, no scheduled reminders. */
  const clearPhone = async () => {
    await rescheduleAll(EMPTY).catch(() => {});
    if (userId) await clearCache(userId);
  };

  const signOut = async () => {
    setBusy('out');
    await clearPhone();
    await supabase.auth.signOut();
    // The root layout switches to sign-in.
  };

  const confirmDelete = () =>
    Alert.alert(
      'Delete your account?',
      'This permanently erases your account and every client, payment and template in it. It can’t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            setBusy('delete');
            try {
              await store.deleteAccount();
              await supabase.auth.signOut({ scope: 'local' });
            } catch {
              setBusy(null);
            }
          },
        },
      ],
    );

  return (
    <Screen header={<AppBar title="Account" />} contentStyle={styles.content}>
      <View style={styles.who}>
        <Text variant="overline" color="inkMuted">
          Signed in as
        </Text>
        <Text variant="title">{session?.user.email}</Text>
      </View>

      <Group>
        <Row
          icon={<Icon name="lock" color={c.accent} />}
          title="Change password"
          onPress={() => router.push('/update-password')}
        />
        <Row
          icon={<Icon name="signOut" color={c.accent} />}
          title={busy === 'out' ? 'Signing out…' : 'Sign out'}
          onPress={busy ? () => {} : signOut}
        />
      </Group>

      <SectionLabel>Delete account</SectionLabel>
      <Text variant="body" color="inkMuted">
        Erases your account and all of its data from Get Paid’s servers. Reminders already shared with clients stay in
        your own apps.
      </Text>
      <Button
        label="Delete account"
        variant="danger"
        icon={<Icon name="delete" size={20} color={c.overdue} />}
        loading={busy === 'delete'}
        disabled={busy !== null}
        onPress={confirmDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space[4] },
  who: { gap: space[1] },
});
