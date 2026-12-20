import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { colors, radius, space } from '@/theme';

/**
 * A full-screen message for states that would otherwise show nothing: still loading,
 * the database failed to open, or a screen crashed. Uses system fonts and no app context,
 * so it works even when fonts, the database or the theme provider did not load.
 */
export function AppMessage({
  title,
  detail,
  actionLabel,
  onAction,
  busy,
  delayMs = 0,
}: {
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  busy?: boolean;
  /** Keep the splash screen up this long before showing the message (for quick loads). */
  delayMs?: number;
}) {
  const c = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  const [visible, setVisible] = useState(delayMs === 0);

  useEffect(() => {
    if (visible) {
      SplashScreen.hideAsync().catch(() => {});
      return;
    }
    const t = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(t);
  }, [visible, delayMs]);

  if (!visible) return <View style={[styles.root, { backgroundColor: c.canvas }]} />;

  return (
    <View style={[styles.root, { backgroundColor: c.canvas }]} accessibilityLiveRegion="polite">
      {busy && <ActivityIndicator color={c.accent} size="large" />}
      <Text style={[styles.title, { color: c.ink }]} accessibilityRole="header">
        {title}
      </Text>
      {detail ? <Text style={[styles.detail, { color: c.inkMuted }]}>{detail}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.button, { backgroundColor: c.primary }, pressed && { opacity: 0.9 }]}>
          <Text style={[styles.buttonText, { color: c.onPrimary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[8], gap: space[4] },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
  detail: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  button: { minHeight: 48, borderRadius: radius.full, paddingHorizontal: space[6], justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
