import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';
import { space } from '@/theme';

const POINTS: { icon: IconName; text: string }[] = [
  { icon: 'privacy', text: 'Everything stays on your phone. No sign-up, no ads.' },
  { icon: 'send', text: 'Friendly, firm and final messages, ready when you need them.' },
];

export default function Welcome() {
  const store = useStore();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();

  const skip = async () => {
    await store.updateSettings({ onboarded: true });
    if (store.payments.length === 0) await store.addSample();
    router.replace('/');
  };

  return (
    <View style={[styles.root, { backgroundColor: c.canvas, paddingTop: insets.top + space[8], paddingBottom: insets.bottom + space[5] }]}>
      <View style={styles.top}>
        <Text variant="titleLg" color="accent">
          Get Paid
        </Text>
        <Text variant="overline" color="inkMuted">
          No account needed
        </Text>
      </View>
      <View style={styles.middle}>
        <Text variant="display" accessibilityRole="header">
          Get paid without the awkward follow-up.
        </Text>
        <Text variant="bodyLg" color="inkMuted">
          Log who owes you in ten seconds. When a payment runs late, Get Paid writes the reminder in your tone, and you
          send it on WhatsApp or email with one tap.
        </Text>
        <View style={[styles.rule, { backgroundColor: c.accent }]} />
        {POINTS.map((p) => (
          <View key={p.text} style={styles.point}>
            <Icon name={p.icon} color={c.accent} />
            <Text variant="body" style={styles.flex}>
              {p.text}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        <Button label="Set up in a minute" onPress={() => router.push('/setup')} />
        <Button label="Skip for now" variant="ghost" onPress={skip} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, paddingHorizontal: space[6], justifyContent: 'space-between' },
  top: { gap: space[1] },
  middle: { gap: space[4] },
  rule: { width: 48, height: 1 },
  point: { flexDirection: 'row', gap: space[3], alignItems: 'center' },
  actions: { gap: space[2] },
});
