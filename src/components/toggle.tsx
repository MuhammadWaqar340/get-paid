import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { radius } from '@/theme';

/**
 * The design's on/off switch: onyx track with an ivory knob when on (champagne in dark),
 * an outlined sunken track when off. Replaces the system Switch, whose colours don't follow
 * the theme on every Android version.
 */
export function Toggle({
  value,
  onChange,
  accessibilityLabel,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={10}
      onPress={() => onChange(!value)}
      style={[
        styles.track,
        value
          ? { backgroundColor: c.primary, borderColor: c.primary }
          : { backgroundColor: c.surfaceSunken, borderColor: c.outline },
      ]}>
      <View
        style={[
          styles.knob,
          value ? { left: 21, backgroundColor: c.onPrimary } : { left: 3, backgroundColor: c.outline },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 44,
    height: 26,
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  knob: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: radius.full,
  },
});
