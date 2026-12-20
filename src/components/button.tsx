import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { radius, size, space, type Colors } from '@/theme';

import { Text } from './text';

type Variant = 'primary' | 'outline' | 'quiet' | 'ghost' | 'danger';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

/** One primary action per screen; outline or quiet (sunken) for the second; ghost for text links. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  accessibilityHint,
}: Props) {
  const { c } = useTheme();
  const look: Record<Variant, { bg: string; fg: keyof Colors; border?: string }> = {
    primary: { bg: c.primary, fg: 'onPrimary' },
    outline: { bg: 'transparent', fg: 'ink', border: c.outline },
    quiet: { bg: c.surfaceSunken, fg: 'ink' },
    ghost: { bg: 'transparent', fg: 'accent' },
    danger: { bg: 'transparent', fg: 'overdue', border: c.overdue },
  };
  const v = look[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      accessibilityHint={accessibilityHint}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: v.bg,
          borderColor: v.border ?? 'transparent',
          borderWidth: v.border ? 1 : 0,
        },
        variant === 'ghost' && styles.ghost,
        (disabled || pressed) && { opacity: disabled ? 0.45 : 0.85 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={c[v.fg]} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text variant="label" color={v.fg} style={styles.text}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.touch,
    borderRadius: radius.md,
    paddingHorizontal: space[6],
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: { paddingHorizontal: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  text: { letterSpacing: 0.3 },
});
