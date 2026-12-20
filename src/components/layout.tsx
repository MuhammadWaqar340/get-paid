import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import { radius, shadow, size, space } from '@/theme';

import { Icon } from './icons';
import { Text } from './text';

/** A scrolling screen on the canvas with the 20px edges the design uses. */
export function Screen({
  children,
  header,
  footer,
  contentStyle,
  ...rest
}: ScrollViewProps & { header?: ReactNode; footer?: ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.flex, { backgroundColor: c.canvas, paddingTop: insets.top }]}>
      {header}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        {...rest}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space[8] }, contentStyle]}>
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space[4], backgroundColor: c.canvas }]}>
          {footer}
        </View>
      )}
    </View>
  );
}

/** App bar with a back arrow, an overline and an optional action on the right. */
export function AppBar({ title, right, onBack }: { title?: string; right?: ReactNode; onBack?: () => void }) {
  return (
    <View style={styles.appBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
        style={styles.iconBtn}>
        <Icon name="back" />
      </Pressable>
      {title ? (
        <Text variant="overline" color="inkMuted" style={styles.appBarTitle}>
          {title}
        </Text>
      ) : (
        <View style={styles.flex} />
      )}
      <View style={styles.appBarRight}>{right}</View>
    </View>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { c, name } = useTheme();
  const base = [styles.card, { backgroundColor: c.surface, borderColor: c.line }, shadow('card', name), style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { opacity: 0.9 }]}>
      {children}
    </Pressable>
  );
}

/** A settings-style row: label, value underneath, chevron. */
export function Row({
  title,
  value,
  onPress,
  right,
  icon,
}: {
  title: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  icon?: ReactNode;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: c.line }, pressed && { opacity: 0.8 }]}>
      {icon}
      <View style={styles.flex}>
        <Text variant="title">{title}</Text>
        {value ? (
          <Text variant="body" color="inkMuted">
            {value}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={20} color={c.inkSubtle} /> : null)}
    </Pressable>
  );
}

export function Monogram({ name: label }: { name: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.avatar, { backgroundColor: c.goldSoft }]} importantForAccessibility="no-hide-descendants">
      <Text variant="title" color="onGoldSoft" style={{ fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 20 }}>
        {label.trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text variant="overline" color="inkMuted" accessibilityRole="header" style={styles.section}>
      {children}
    </Text>
  );
}

export function Fab({ onPress, label = 'Add payment' }: { onPress: () => void; label?: string }) {
  const { c, name } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: c.primary },
        shadow('raised', name),
        pressed && { opacity: 0.9 },
      ]}>
      <Icon name="add" color={c.onPrimary} />
      <Text variant="label" color="onPrimary">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: space[5], gap: space[4] },
  footer: { paddingHorizontal: space[5], paddingTop: space[3], gap: space[2] },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
    minHeight: 56,
  },
  appBarTitle: { flex: 1, textAlign: 'center' },
  appBarRight: { minWidth: size.touch, alignItems: 'flex-end' },
  iconBtn: { width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: space[5] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 64,
    paddingVertical: space[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: size.avatar,
    height: size.avatar,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { marginTop: space[4] },
  fab: {
    position: 'absolute',
    right: space[5],
    height: 56,
    borderRadius: radius.full,
    paddingHorizontal: space[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
});
