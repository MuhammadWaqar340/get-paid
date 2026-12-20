import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Status } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, size, space } from '@/theme';

import { Icon } from './icons';
import { Text } from './text';

interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

/** A single-choice row of chips (due date, channel, currency, tone). */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  scroll,
  accessibilityLabel,
}: {
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  scroll?: boolean;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const chips = options.map((o) => {
    const selected = o.value === value;
    return (
      <Pressable
        key={o.value}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => onChange(o.value)}
        style={[
          styles.chip,
          {
            backgroundColor: selected ? c.accentSoft : c.surface,
            borderColor: selected ? c.accent : c.line,
          },
        ]}>
        {o.icon}
        <Text variant="label" color={selected ? 'ink' : 'inkMuted'} style={styles.chipText}>
          {o.label}
        </Text>
      </Pressable>
    );
  });
  if (scroll) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
        contentContainerStyle={styles.row}>
        {chips}
      </ScrollView>
    );
  }
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={[styles.row, styles.wrap]}>
      {chips}
    </View>
  );
}

/** Due, overdue or paid, with its icon. Garnet only ever appears here and on figures. */
export function StatusChip({ status, label }: { status: Status; label: string }) {
  const { c } = useTheme();
  const look = {
    due: { bg: c.dueSoft, fg: 'due' as const, icon: 'due' as const },
    overdue: {
      bg: c.overdueSoft,
      fg: 'overdue' as const,
      icon: 'overdue' as const,
    },
    paid: { bg: c.accentSoft, fg: 'accent' as const, icon: 'paid' as const },
  }[status];
  return (
    <View style={[styles.status, { backgroundColor: look.bg }]}>
      <Icon name={look.icon} size={14} color={c[look.fg]} />
      <Text variant="overline" color={look.fg} style={styles.statusText}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[2] },
  wrap: { flexWrap: 'wrap' },
  chip: {
    minHeight: 40,
    minWidth: size.touch,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 24,
    paddingHorizontal: space[2],
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  chipText: { fontSize: 13 },
  statusText: { letterSpacing: 0.6 },
});
