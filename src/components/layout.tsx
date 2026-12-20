import { router } from 'expo-router';
import { Children, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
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
}: ScrollViewProps & {
  header?: ReactNode;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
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
        <View
          style={[
            styles.footer,
            {
              paddingBottom: insets.bottom + space[4],
              backgroundColor: c.canvas,
            },
          ]}>
          {footer}
        </View>
      )}
    </View>
  );
}

/** App bar with a back arrow, an overline and an optional action on the right. */
export function AppBar({ title, right, onBack }: { title?: string; right?: ReactNode; onBack?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={styles.appBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
        style={({ pressed }) => [
          styles.iconBtn,
          { borderColor: c.line },
          pressed && { backgroundColor: c.surfaceSunken },
        ]}>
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

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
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
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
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

/** Settings-style rows in one card, with a hairline between rows (the prototype's grouped list). */
export function Group({ children }: { children: ReactNode }) {
  const { c, name } = useTheme();
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.line }, shadow('card', name)]}>
      {items.map((child, i) => (
        <View key={i} style={i > 0 && [styles.groupRule, { borderTopColor: c.line }]}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Monogram({ name: label }: { name: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.avatar, { borderColor: c.accent }]} importantForAccessibility="no-hide-descendants">
      <Text variant="title" color="accent" style={styles.monogram}>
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
    gap: space[3],
    paddingHorizontal: 18,
    minHeight: 60,
  },
  appBarTitle: { flex: 1, textAlign: 'center' },
  appBarRight: { minWidth: size.touch, alignItems: 'flex-end' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
  },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: space[5] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    paddingVertical: space[3],
  },
  group: { borderRadius: radius.lg, borderWidth: 1, paddingHorizontal: 18 },
  groupRule: { borderTopWidth: 1 },
  avatar: {
    width: size.avatar,
    height: size.avatar,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogram: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: 0.5,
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
