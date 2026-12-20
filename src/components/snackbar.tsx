import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import { radius, shadow, space } from '@/theme';

import { Text } from './text';

interface Snack {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

type Show = (message: string, action?: { label: string; onPress: () => void }) => void;

const SnackContext = createContext<Show>(() => {});

const DURATION_MS = 5000;

/** Bottom snackbar with an optional Undo, used after paid, sent and delete. */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snack, setSnack] = useState<Snack | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);

  const show = useCallback<Show>((message, action) => {
    if (timer.current) clearTimeout(timer.current);
    const id = nextId.current++;
    setSnack({ id, message, actionLabel: action?.label, onAction: action?.onPress });
    AccessibilityInfo.announceForAccessibility(message);
    timer.current = setTimeout(() => setSnack((s) => (s?.id === id ? null : s)), DURATION_MS);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <SnackContext value={show}>
      {children}
      {snack && <SnackView key={snack.id} snack={snack} onDone={() => setSnack(null)} />}
    </SnackContext>
  );
}

function SnackView({ snack, onDone }: { snack: Snack; onDone: () => void }) {
  const { c, name } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  return (
    <Animated.View
      entering={reduce ? undefined : FadeInDown.duration(250)}
      exiting={reduce ? undefined : FadeOutDown.duration(150)}
      style={[styles.wrap, { bottom: insets.bottom + 88 }]}
      pointerEvents="box-none">
      <View
        accessibilityLiveRegion="polite"
        style={[styles.snack, { backgroundColor: c.hero }, shadow('raised', name)]}>
        <Text variant="body" color="onHero" style={styles.msg}>
          {snack.message}
        </Text>
        {snack.actionLabel && (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              snack.onAction?.();
              onDone();
            }}
            style={styles.action}>
            <Text variant="label" color="heroAccent">
              {snack.actionLabel}
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

export function useSnackbar(): Show {
  return use(SnackContext);
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space[5], right: space[5] },
  snack: {
    borderRadius: radius.md,
    paddingLeft: space[4],
    paddingRight: space[2],
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
  },
  msg: { flex: 1, paddingVertical: space[3] },
  action: { paddingHorizontal: space[3], minHeight: 44, justifyContent: 'center' },
});
