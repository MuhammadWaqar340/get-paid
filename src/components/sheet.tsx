import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import { radius, shadow, space } from '@/theme';

import { Text } from './text';

/**
 * A bottom sheet over a scrim. Used for small decisions on top of a screen:
 * mark as paid, snooze, "did you send it?", notification permission.
 */
export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { c, name } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduce ? 'none' : 'slide'}
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}
          onPress={onClose}
        />
        <KeyboardAvoidingView behavior="padding">
          <View
            accessibilityViewIsModal
            style={[
              styles.sheet,
              { backgroundColor: c.surface, paddingBottom: insets.bottom + space[6] },
              shadow('sheet', name),
            ]}>
            <View style={[styles.handle, { backgroundColor: c.line }]} />
            <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              {subtitle && (
                <Text variant="overline" color="inkMuted">
                  {subtitle}
                </Text>
              )}
              <Text variant="titleLg" accessibilityRole="header">
                {title}
              </Text>
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: space[3],
    maxHeight: '92%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: space[3] },
  content: { paddingHorizontal: space[6], gap: space[4] },
});
