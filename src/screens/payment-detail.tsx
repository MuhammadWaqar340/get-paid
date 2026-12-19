import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { StatusChip } from '@/components/chips';
import { Icon } from '@/components/icons';
import { AppBar, Card, Screen, SectionLabel } from '@/components/layout';
import { pickDate } from '@/components/pick-date';
import { Sheet } from '@/components/sheet';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { addDays, daysBetween, shortDate, today, weekdayDate } from '@/domain/dates';
import { describePayment } from '@/domain/describe';
import { stageByKey } from '@/domain/ladder';
import { formatMoney } from '@/domain/money';
import { CHANNEL_LABEL, type LocalDate, type Payment } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, space } from '@/theme';

export function PaymentDetail({ id }: { id: number }) {
  const store = useStore();
  const { c } = useTheme();
  const snack = useSnackbar();
  const [sheet, setSheet] = useState<'paid' | 'snooze' | null>(null);
  const p = store.paymentById(id);
  if (!p) {
    return (
      <Screen header={<AppBar />}>
        <Text variant="titleLg">This payment is gone</Text>
        <Text variant="body" color="inkMuted">
          It may have been deleted.
        </Text>
      </Screen>
    );
  }
  const client = store.clientById(p.clientId);
  const events = store.eventsFor(p.id);
  const view = describePayment(p, events, store.ladder);
  const amount = formatMoney(p.amountMinor, p.currency);
  const name = client?.name ?? 'Client';

  const send = () => router.push({ pathname: '/payment/[id]/send', params: { id: String(p.id) } });

  const timeline: { key: string; label: string; on: LocalDate; future?: boolean; tone?: 'gold' | 'overdue' }[] = [];
  for (const e of events) {
    const stage = stageByKey(store.ladder, e.stage);
    const label =
      e.kind === 'created'
        ? 'Payment added'
        : e.kind === 'reminder_sent'
          ? `${stage?.name ?? 'Reminder'} reminder sent${e.channel ? ` on ${CHANNEL_LABEL[e.channel]}` : ''}`
          : e.kind === 'paid'
            ? 'Paid'
            : e.kind === 'snoozed'
              ? 'Reminders snoozed'
              : 'Marked unpaid';
    timeline.push({ key: `e${e.id}`, label, on: e.on, tone: e.kind === 'paid' ? 'gold' : undefined });
  }
  timeline.push({ key: 'due', label: 'Due date', on: p.dueDate, future: p.dueDate > today() });
  if (view.next) {
    timeline.push({
      key: 'next',
      label: view.next.isReady ? `${view.next.stage.name} reminder ready` : `${view.next.stage.name} reminder`,
      on: view.next.readyOn,
      future: !view.next.isReady,
      tone: view.next.isReady && view.status === 'overdue' ? 'overdue' : undefined,
    });
  }
  timeline.sort((a, b) => (a.on === b.on ? 0 : a.on < b.on ? -1 : 1));

  return (
    <Screen
      header={
        <AppBar
          title="Payment"
          right={
            <Button
              label="Edit"
              variant="ghost"
              onPress={() => router.push({ pathname: '/add', params: { id: String(p.id) } })}
            />
          }
        />
      }>
      <View style={styles.head}>
        <Text variant="overline" color="inkMuted">
          {[name, p.note].filter(Boolean).join(' · ')}
        </Text>
        <Text variant="amountXl" color={view.status === 'overdue' ? 'overdue' : 'ink'} adjustsFontSizeToFit numberOfLines={1}>
          {amount}
        </Text>
        <StatusChip
          status={view.status}
          label={
            view.status === 'overdue'
              ? `${view.daysLate} ${view.daysLate === 1 ? 'day' : 'days'} late`
              : view.status === 'paid'
                ? `Paid ${shortDate(p.paidOn!)}`
                : view.chipLabel === 'Today'
                  ? 'Due today'
                  : `Due ${view.chipLabel.toLowerCase()}`
          }
        />
        <Text variant="body" color="inkMuted">
          Due {weekdayDate(p.dueDate)} · {CHANNEL_LABEL[p.channel]}
        </Text>
        {p.isSample && (
          <Text variant="caption" color="gold">
            This is a sample. Nothing will be sent to anyone.
          </Text>
        )}
      </View>

      {view.status !== 'paid' && view.next && view.next.isReady && (
        <Button
          label={`Send ${view.next.stage.name.toLowerCase()} reminder`}
          icon={<Icon name="send" size={20} color={c.onPrimary} />}
          onPress={send}
        />
      )}
      {view.status !== 'paid' && view.next && !view.next.isReady && (
        <Card style={styles.nextCard}>
          <Text variant="overline" color="gold">
            {view.next.stage.numeral} · {view.next.stage.name}
          </Text>
          <Text variant="title">
            {view.next.isSnoozed ? 'Snoozed until' : 'Ready'} {weekdayDate(view.next.readyOn)}
          </Text>
          <Text variant="body" color="inkMuted">
            Next step. We’ll remind you on the day.
          </Text>
          <Button label="Send it now instead" variant="ghost" onPress={send} style={styles.left} />
        </Card>
      )}

      {view.status !== 'paid' ? (
        <View style={styles.actions}>
          <Button label="Mark as paid" variant="outline" icon={<Icon name="paid" size={20} />} onPress={() => setSheet('paid')} style={styles.flex} />
          <Button label="Snooze" variant="outline" icon={<Icon name="snooze" size={20} />} onPress={() => setSheet('snooze')} style={styles.flex} />
        </View>
      ) : (
        <Button
          label="Mark as unpaid"
          variant="ghost"
          icon={<Icon name="undo" size={20} color={c.gold} />}
          onPress={async () => {
            await store.markUnpaid(p.id);
            snack('Moved back to the board');
          }}
        />
      )}

      <View style={styles.row}>
        <SectionLabel>Timeline</SectionLabel>
        <Button
          label="See all stages"
          variant="ghost"
          onPress={() => router.push({ pathname: '/payment/[id]/ladder', params: { id: String(p.id) } })}
        />
      </View>
      <View>
        {timeline.map((t, i) => (
          <View key={t.key} style={styles.tlRow}>
            <View style={styles.tlRail}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: t.future ? 'transparent' : t.tone === 'gold' ? c.gold : t.tone === 'overdue' ? c.overdue : c.ink,
                    borderColor: t.tone === 'overdue' ? c.overdue : t.tone === 'gold' ? c.gold : c.outline,
                  },
                ]}
              />
              {i < timeline.length - 1 && <View style={[styles.line, { backgroundColor: c.line }]} />}
            </View>
            <Text variant="body" color={t.future ? 'inkSubtle' : 'ink'} style={styles.flex}>
              {t.label}
            </Text>
            <Text variant="caption" color="inkMuted">
              {t.key === 'next' && view.next?.isReady && t.on < today() ? `Since ${shortDate(t.on)}` : shortDate(t.on)}
            </Text>
          </View>
        ))}
      </View>

      <MarkPaidSheet
        visible={sheet === 'paid'}
        payment={p}
        clientName={name}
        onClose={() => setSheet(null)}
        onConfirm={async (paidOn) => {
          setSheet(null);
          await store.markPaid(p.id, paidOn);
          snack(`${name} marked as paid`, { label: 'Undo', onPress: () => store.markUnpaid(p.id) });
        }}
      />
      <SnoozeSheet
        visible={sheet === 'snooze'}
        clientName={name}
        amount={amount}
        current={p.snoozedUntil}
        onClose={() => setSheet(null)}
        onConfirm={async (until) => {
          setSheet(null);
          await store.snooze(p.id, until);
          snack(until ? `Reminders paused until ${shortDate(until)}` : 'Snooze cleared');
        }}
      />
    </Screen>
  );
}

function MarkPaidSheet({ visible, payment, clientName, onClose, onConfirm }: {
  visible: boolean;
  payment: Payment;
  clientName: string;
  onClose: () => void;
  onConfirm: (paidOn: LocalDate) => void;
}) {
  const [choice, setChoice] = useState<LocalDate>(today());
  const late = Math.max(0, daysBetween(payment.dueDate, choice));
  const options = [
    { value: today(), label: `Today, ${shortDate(today())}` },
    { value: addDays(today(), -1), label: 'Yesterday' },
  ];
  const isCustom = !options.some((o) => o.value === choice);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      subtitle={`${clientName} · ${formatMoney(payment.amountMinor, payment.currency)}`}
      title="When did it arrive?">
      <View style={styles.choiceList}>
        {options.map((o) => (
          <OptionRow key={o.value} label={o.label} selected={choice === o.value} onPress={() => setChoice(o.value)} />
        ))}
        <OptionRow
          label={isCustom ? shortDate(choice) : 'Pick date'}
          selected={isCustom}
          onPress={async () => {
            const d = await pickDate(choice, { maximum: today() });
            if (d) setChoice(d);
          }}
        />
      </View>
      <Text variant="body" color="inkMuted">
        {late === 0 ? 'Paid on time.' : `Paid ${late} ${late === 1 ? 'day' : 'days'} after the due date.`} This goes into{' '}
        {clientName}’s history.
      </Text>
      <Button label="Mark as paid" onPress={() => onConfirm(choice)} />
      <Button label="Cancel" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}

function SnoozeSheet({ visible, clientName, amount, current, onClose, onConfirm }: {
  visible: boolean;
  clientName: string;
  amount: string;
  current: LocalDate | null;
  onClose: () => void;
  onConfirm: (until: LocalDate | null) => void;
}) {
  const [choice, setChoice] = useState<LocalDate>(addDays(today(), 7));
  const three = addDays(today(), 3);
  const week = addDays(today(), 7);
  const isCustom = choice !== three && choice !== week;
  return (
    <Sheet visible={visible} onClose={onClose} subtitle={`${clientName} · ${amount}`} title="Pause reminders until…">
      <Text variant="body" color="inkMuted">
        Handy when the client promised a date.
      </Text>
      <View style={styles.choiceList}>
        <OptionRow label="3 days" detail={weekdayDate(three)} selected={choice === three} onPress={() => setChoice(three)} />
        <OptionRow label="1 week" detail={weekdayDate(week)} selected={choice === week} onPress={() => setChoice(week)} />
        <OptionRow
          label="Pick a date"
          detail={isCustom ? weekdayDate(choice) : 'Choose on the calendar'}
          selected={isCustom}
          onPress={async () => {
            const d = await pickDate(choice, { minimum: addDays(today(), 1) });
            if (d) setChoice(d);
          }}
        />
      </View>
      <Button label={`Snooze until ${shortDate(choice)}`} onPress={() => onConfirm(choice)} />
      {current && current > today() && <Button label="Clear snooze" variant="ghost" onPress={() => onConfirm(null)} />}
    </Sheet>
  );
}

function OptionRow({ label, detail, selected, onPress }: { label: string; detail?: string; selected: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Button
      label={detail ? `${label} · ${detail}` : label}
      variant="outline"
      onPress={onPress}
      icon={selected ? <Icon name="check" size={20} color={c.gold} /> : undefined}
      style={[styles.option, selected && { borderColor: c.gold, backgroundColor: c.goldSoft }]}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  left: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  head: { gap: space[2], paddingTop: space[2] },
  nextCard: { gap: space[1] },
  actions: { flexDirection: 'row', gap: space[3] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tlRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3], minHeight: 48 },
  tlRail: { width: 12, alignItems: 'center', alignSelf: 'stretch' },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, marginTop: 6 },
  line: { width: 1, flex: 1, marginTop: 2 },
  choiceList: { gap: space[2] },
  option: { justifyContent: 'flex-start', borderRadius: radius.md },
});
