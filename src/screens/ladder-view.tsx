import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { AppBar, Screen } from '@/components/layout';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { addDays, shortDate } from '@/domain/dates';
import { composeMessage, resolveTemplate } from '@/domain/describe';
import { lastSentIndex, nextStep } from '@/domain/ladder';
import { formatMoney } from '@/domain/money';
import { TONE_INFO } from '@/domain/templates';
import { useTheme } from '@/hooks/use-theme';
import { radius, space } from '@/theme';

/** All the stages for one payment: what was sent, what's ready, what comes later. */
export function LadderView({ id }: { id: number }) {
  const store = useStore();
  const { settings } = store;
  const { c } = useTheme();
  const p = store.paymentById(id);
  const client = p ? store.clientById(p.clientId) : undefined;
  if (!p || !client) return <Screen header={<AppBar />} />;

  const events = store.eventsFor(p.id);
  const sentIdx = lastSentIndex(events, store.ladder);
  const next = nextStep(p, events, store.ladder);
  const set = store.templateSetById(client.templateSetId);

  return (
    <Screen header={<AppBar title="Message ladder" />}>
      <View style={styles.head}>
        <Text variant="titleLg" accessibilityRole="header">
          {client.name} · {formatMoney(p.amountMinor, p.currency)}
        </Text>
        <Text variant="body" color="inkMuted">
          {TONE_INFO[settings.tone].label} tone · stages move up as the payment gets later
        </Text>
      </View>
      {store.ladder.map((stage, i) => {
        const sentEvent = events.filter((e) => e.kind === 'reminder_sent' && e.stage === stage.key).at(-1);
        const isNext = next?.stage.key === stage.key;
        const state = sentEvent
          ? `Sent ${shortDate(sentEvent.on)}`
          : i < sentIdx
            ? 'Skipped'
            : isNext && next.isReady
              ? 'Ready now'
              : `From ${shortDate(isNext ? next.readyOn : addDays(p.dueDate, stage.offsetDays))}`;
        const tint =
          stage.key === 'friendly' ? c.dueSoft : stage.key === 'firm' ? c.accentSoft : c.overdueSoft;
        const message = composeMessage({
          payment: p,
          client,
          stage: stage.key,
          settings,
          template: resolveTemplate(stage.key, settings, set),
          includeDetails: settings.includePaymentDetails,
        }).body;
        const showMessage = !!sentEvent || isNext;
        return (
          <View
            key={stage.key}
            style={[styles.card, { backgroundColor: c.surface, borderColor: isNext && next.isReady ? c.accent : c.line }]}>
            <View style={styles.row}>
              <View style={[styles.tag, { backgroundColor: tint }]}>
                <Text variant="overline">
                  {stage.numeral} · {stage.name}
                </Text>
              </View>
              <Text variant="caption" color={isNext && next.isReady ? 'accent' : 'inkMuted'}>
                {state}
              </Text>
            </View>
            {showMessage ? (
              <Text variant="body" color={sentEvent ? 'inkMuted' : 'ink'} numberOfLines={sentEvent ? 4 : undefined}>
                {message}
              </Text>
            ) : (
              <Text variant="body" color="inkMuted">
                {stage.offsetDays === 0 ? 'Sent on the due date.' : `Sent ${stage.offsetDays} days after the due date.`} Change
                timing in Settings.
              </Text>
            )}
            {isNext && p.paidOn == null && (
              <Button
                label="Preview and send"
                onPress={() => router.push({ pathname: '/payment/[id]/send', params: { id: String(p.id) } })}
              />
            )}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space[1] },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space[5], gap: space[3] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: { borderRadius: radius.sm, paddingHorizontal: space[2], paddingVertical: 2 },
});
