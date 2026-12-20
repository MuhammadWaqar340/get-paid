import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icons';
import { AppBar, Screen } from '@/components/layout';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { space } from '@/theme';

const POINTS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'user',
    title: 'Private to your account',
    body: 'Your clients and payments are saved to your Get Paid account. Each account can see only its own data, enforced by the database itself.',
  },
  { icon: 'privacy', title: 'No tracking, no ads', body: 'Get Paid has no analytics and shows no ads.' },
  {
    icon: 'board',
    title: 'Safe if you change phones',
    body: 'Sign in on a new phone and everything is there. Delete your account in Settings and all of it is erased from our servers.',
  },
  {
    icon: 'send',
    title: 'You press send',
    body: 'Reminders open in your own app (WhatsApp, email, SMS). Get Paid never sends anything by itself.',
  },
];

export function SettingsPrivacy() {
  const { c } = useTheme();
  return (
    <Screen header={<AppBar title="Privacy" />}>
      <Text variant="titleLg" accessibilityRole="header">
        Your data is yours
      </Text>
      {POINTS.map((p) => (
        <View key={p.title} style={styles.row}>
          <Icon name={p.icon} color={c.accent} />
          <View style={styles.flex}>
            <Text variant="title">{p.title}</Text>
            <Text variant="body" color="inkMuted">
              {p.body}
            </Text>
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', gap: space[4], paddingVertical: space[2] },
});
