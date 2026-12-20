import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import type { PaymentView } from '@/domain/describe';
import { formatMoney } from '@/domain/money';
import { CHANNEL_LABEL, type Client, type Payment } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, shadow, space } from '@/theme';

import { StatusChip } from './chips';
import { Icon } from './icons';
import { Monogram } from './layout';
import { Text } from './text';

interface Props {
  payment: Payment;
  client: Client | undefined;
  view: PaymentView;
  reliability?: 'on-time' | 'late' | null;
  onPress: () => void;
  /** Swipe right. */
  onMarkPaid?: () => void;
  /** Swipe left, or the inline button when a stage is ready. */
  onSend?: () => void;
}

/**
 * Client, amount, days late and the next ladder step. Swipe right to mark
 * paid, left to send the next reminder; both are also offered as
 * accessibility actions.
 */
export function PaymentCard({ payment: p, client, view, reliability, onPress, onMarkPaid, onSend }: Props) {
  const { c, name } = useTheme();
  const ref = useRef<SwipeableMethods>(null);
  const name_ = client?.name ?? 'Client';
  const amount = formatMoney(p.amountMinor, p.currency);
  const what = [p.note, CHANNEL_LABEL[p.channel]].filter(Boolean).join(' · ');
  const isOpen = view.status !== 'paid';

  const actions = [
    ...(onMarkPaid && isOpen ? [{ name: 'markPaid', label: 'Mark as paid' }] : []),
    ...(onSend && view.next ? [{ name: 'send', label: `Send ${view.next.stage.name.toLowerCase()} reminder` }] : []),
  ];

  const card = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name_}, ${amount}, ${view.status === 'overdue' ? `${view.chipLabel} late` : view.chipLabel}. ${view.progress}`}
      accessibilityActions={actions}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'markPaid') onMarkPaid?.();
        if (e.nativeEvent.actionName === 'send') onSend?.();
      }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.surface, borderColor: c.line },
        shadow('card', name),
        pressed && { opacity: 0.92 },
      ]}>
      <View style={styles.top}>
        <Monogram name={name_} />
        <View style={styles.flex}>
          <Text variant="title" numberOfLines={1}>
            {name_}
          </Text>
          <Text variant="caption" color="inkMuted" numberOfLines={1}>
            {view.status === 'paid' ? [p.note, view.progress].filter(Boolean).join(' · ') : what}
          </Text>
        </View>
        <View style={styles.right}>
          <Text variant="amount" color={view.status === 'overdue' ? 'overdue' : 'ink'}>
            {amount}
          </Text>
          <StatusChip status={view.status} label={view.chipLabel} />
        </View>
      </View>
      {view.status !== 'paid' && (
        <View style={[styles.bottom, { borderTopColor: c.line }]}>
          <Text variant="caption" color="inkMuted" style={styles.flex} numberOfLines={2}>
            {view.progress}
            {reliability ? ` · ${reliability === 'late' ? 'Usually late' : 'Usually on time'}` : ''}
          </Text>
          {view.actionLabel && onSend && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${view.actionLabel} reminder to ${name_}`}
              onPress={onSend}
              hitSlop={6}
              style={[styles.send, { backgroundColor: c.primary }]}>
              <Icon name="send" size={18} color={c.onPrimary} />
              <Text variant="label" color="onPrimary">
                {view.actionLabel}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );

  if (!isOpen || (!onMarkPaid && !onSend)) return card;

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={2}
      leftThreshold={80}
      rightThreshold={80}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={() =>
        onMarkPaid ? (
          <View style={[styles.action, styles.actionLeft, { backgroundColor: c.accentSoft }]}>
            <Icon name="paid" color={c.accent} />
            <Text variant="label" color="accent">
              Mark paid
            </Text>
          </View>
        ) : null
      }
      renderRightActions={() =>
        onSend && view.next ? (
          <View style={[styles.action, styles.actionRight, { backgroundColor: c.surfaceSunken }]}>
            <Text variant="label">Send {view.next.stage.name.toLowerCase()}</Text>
            <Icon name="send" />
          </View>
        ) : null
      }
      onSwipeableOpen={(direction) => {
        ref.current?.close();
        if (direction === SwipeDirection.LEFT) onMarkPaid?.();
        else onSend?.();
      }}>
      {card}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: space[4], gap: space[3] },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  right: { alignItems: 'flex-end', gap: space[1] },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space[3],
  },
  send: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[3],
    minHeight: 40,
    borderRadius: radius.md,
  },
  action: {
    flex: 1,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[5],
  },
  actionLeft: { justifyContent: 'flex-start' },
  actionRight: { justifyContent: 'flex-end' },
});
