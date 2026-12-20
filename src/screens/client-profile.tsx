import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceChips, StatusChip } from '@/components/chips';
import { TextField } from '@/components/fields';
import { Icon } from '@/components/icons';
import { AppBar, Card, Monogram, Screen, SectionLabel } from '@/components/layout';
import { Sheet } from '@/components/sheet';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { daysBetween, monthShort, shortDate, weekdayDate } from '@/domain/dates';
import { describePayment } from '@/domain/describe';
import { clientHistory } from '@/domain/history';
import { formatMoney, formatTotals } from '@/domain/money';
import { maskPhone } from '@/domain/send-links';
import { CHANNEL_LABEL, type Channel, type Client } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, space } from '@/theme';

export function ClientProfile({ id }: { id: number }) {
  const store = useStore();
  const { c } = useTheme();
  const [editing, setEditing] = useState(false);
  const client = store.clientById(id);
  if (!client) return <Screen header={<AppBar />} />;

  const pro = store.settings.proUnlocked;
  const payments = store.paymentsForClient(id);
  const open = payments.filter((p) => !p.paidOn).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const paid = payments.filter((p) => p.paidOn && !p.isSample).sort((a, b) => (a.paidOn! < b.paidOn! ? 1 : -1));
  const history = clientHistory(payments);
  const views = new Map(open.map((p) => [p.id, describePayment(p, store.eventsFor(p.id), store.ladder)]));
  const lateCount = open.filter((p) => views.get(p.id)?.status === 'overdue').length;
  const contact = [client.phone && maskPhone(client.phone), client.email].filter(Boolean).join(' · ');
  const set = store.templateSetById(client.templateSetId);

  return (
    <Screen
      header={<AppBar title="Client" right={<Button label="Edit" variant="ghost" onPress={() => setEditing(true)} />} />}>
      <View style={styles.head}>
        <Monogram name={client.name} />
        <View style={styles.flex}>
          <Text variant="titleLg" accessibilityRole="header">
            {client.name}
          </Text>
          <Text variant="body" color="inkMuted">
            {contact ? `${contact} · ` : ''}prefers {CHANNEL_LABEL[client.channel]}
          </Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text variant="overline" color="inkMuted">
            Owed
          </Text>
          <Text variant="amount">{formatTotals(open, '\n')}</Text>
        </Card>
        <Card style={styles.stat}>
          <Text variant="overline" color="inkMuted">
            Late
          </Text>
          <Text variant="amount" color={lateCount ? 'overdue' : 'ink'}>
            {lateCount}
          </Text>
        </Card>
      </View>

      {client.notes ? (
        <Card>
          <Text variant="overline" color="inkMuted">
            Private note
          </Text>
          <Text variant="body">{client.notes}</Text>
        </Card>
      ) : null}

      <SectionLabel>Open payments</SectionLabel>
      {open.length === 0 && (
        <Text variant="body" color="inkMuted">
          Nothing open. {client.name} is paid up.
        </Text>
      )}
      {open.map((p) => {
        const v = views.get(p.id)!;
        return (
          <Card
            key={p.id}
            style={styles.payRow}
            onPress={() => router.push({ pathname: '/payment/[id]', params: { id: String(p.id) } })}>
            <View style={styles.flex}>
              <Text variant="title">{p.note || 'Payment'}</Text>
              <Text variant="caption" color="inkMuted">
                Due {weekdayDate(p.dueDate)}
              </Text>
            </View>
            <View style={styles.right}>
              <Text variant="amount" color={v.status === 'overdue' ? 'overdue' : 'ink'}>
                {formatMoney(p.amountMinor, p.currency)}
              </Text>
              <StatusChip status={v.status} label={v.chipLabel} />
            </View>
          </Card>
        );
      })}
      <Button
        label={`Add a payment for ${client.name}`}
        variant="ghost"
        icon={<Icon name="add" size={20} color={c.accent} />}
        onPress={() => router.push({ pathname: '/add', params: { client: client.name } })}
        style={styles.left}
      />

      {pro ? (
        <>
          <SectionLabel>Client history</SectionLabel>
          <HistoryBlock history={history} paid={paid} clientName={client.name} />
          <SectionLabel>Templates for this client</SectionLabel>
          <ChoiceChips<string>
            accessibilityLabel="Template set"
            value={client.templateSetId == null ? 'default' : String(client.templateSetId)}
            onChange={(v) => store.updateClient(client.id, { ...client, templateSetId: v === 'default' ? null : Number(v) })}
            options={[
              { value: 'default', label: 'Default' },
              ...store.templates.map((t) => ({ value: String(t.id), label: t.name })),
            ]}
          />
          {store.templates.length === 0 && (
            <Button label="Create a template set" variant="ghost" onPress={() => router.push('/settings/templates')} style={styles.left} />
          )}
          {set && (
            <Text variant="caption" color="inkMuted">
              Reminders to {client.name} use “{set.name}”.
            </Text>
          )}
        </>
      ) : (
        <Card style={[styles.teaser, { backgroundColor: c.accentSoft, borderColor: c.accentSoft }]}>
          <View style={styles.proTag}>
            <Icon name="pro" size={18} color={c.accent} />
            <Text variant="overline" color="accent">
              Pro
            </Text>
          </View>
          <Text variant="title" color="onAccentSoft">
            How does {client.name} pay?
          </Text>
          <Text variant="body" color="onAccentSoft">
            See average days late, on-time rate and the longest wait.
          </Text>
          <Button label="Unlock client history" variant="outline" onPress={() => router.push('/pro')} />
        </Card>
      )}

      <EditClientSheet visible={editing} client={client} onClose={() => setEditing(false)} />
    </Screen>
  );
}

function HistoryBlock({ history, paid, clientName }: {
  history: ReturnType<typeof clientHistory>;
  paid: ReturnType<ReturnType<typeof useStore>['paymentsForClient']>;
  clientName: string;
}) {
  const { c } = useTheme();
  if (history.paidCount === 0) {
    return (
      <Text variant="body" color="inkMuted">
        History builds up as {clientName}’s payments are marked paid.
      </Text>
    );
  }
  const recent = paid.slice(0, 6).reverse();
  const lates = recent.map((p) => Math.max(0, daysBetween(p.dueDate, p.paidOn!)));
  const max = Math.max(1, ...lates);
  return (
    <>
      {history.reliability && (
        <StatusChip
          status={history.reliability === 'late' ? 'overdue' : 'paid'}
          label={history.reliability === 'late' ? 'Usually late' : 'Usually on time'}
        />
      )}
      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text variant="overline" color="inkMuted">
            Pays on average
          </Text>
          <Text variant="amount">
            {history.averageDaysLate === 0 ? 'On time' : `${history.averageDaysLate} days late`}
          </Text>
        </Card>
        <Card style={styles.stat}>
          <Text variant="overline" color="inkMuted">
            On time
          </Text>
          <Text variant="amount">
            {history.onTimeCount} of {history.paidCount}
          </Text>
        </Card>
      </View>
      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text variant="overline" color="inkMuted">
            Longest wait
          </Text>
          <Text variant="amount">{history.longestDelay} days</Text>
        </Card>
        <Card style={styles.stat}>
          <Text variant="overline" color="inkMuted">
            Paid so far
          </Text>
          <Text variant="amount">{formatTotals(paid, '\n')}</Text>
        </Card>
      </View>
      <Card>
        <Text variant="overline" color="inkMuted">
          Days late per payment
        </Text>
        <View
          style={styles.chart}
          accessible
          accessibilityLabel={recent.map((p, i) => `${monthShort(p.paidOn!)}: ${lates[i]} days late`).join('. ')}>
          {recent.map((p, i) => (
            <View key={p.id} style={styles.barCol}>
              <Text variant="caption" color="inkMuted">
                {lates[i]}
              </Text>
              <View
                style={[
                  styles.bar,
                  { height: Math.max(4, (lates[i] / max) * 96), backgroundColor: lates[i] === 0 ? c.accent : c.outline },
                ]}
              />
              <Text variant="caption" color="inkSubtle">
                {monthShort(p.paidOn!)}
              </Text>
            </View>
          ))}
        </View>
      </Card>
      {paid.slice(0, 10).map((p) => {
        const late = Math.max(0, daysBetween(p.dueDate, p.paidOn!));
        return (
          <View key={p.id} style={[styles.histRow, { borderColor: c.line }]}>
            <View style={styles.flex}>
              <Text variant="title">{p.note || 'Payment'}</Text>
              <Text variant="caption" color="inkMuted">
                Paid {shortDate(p.paidOn!)}
              </Text>
            </View>
            <View style={styles.right}>
              <Text variant="amount">{formatMoney(p.amountMinor, p.currency)}</Text>
              <Text variant="caption" color={late ? 'inkMuted' : 'accent'}>
                {late ? `${late} days late` : 'On time'}
              </Text>
            </View>
          </View>
        );
      })}
    </>
  );
}

function EditClientSheet({ visible, client, onClose }: { visible: boolean; client: Client; onClose: () => void }) {
  const store = useStore();
  const snack = useSnackbar();
  const [name, setName] = useState(client.name);
  const [phone, setPhone] = useState(client.phone ?? '');
  const [email, setEmail] = useState(client.email ?? '');
  const [channel, setChannel] = useState<Channel>(client.channel);
  const [notes, setNotes] = useState(client.notes ?? '');
  const [error, setError] = useState<string>();

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return setError('A client needs a name');
    const clash = store.clients.find((x) => x.id !== client.id && x.name.toLowerCase() === trimmed.toLowerCase());
    if (clash) return setError('You already have a client with this name');
    await store.updateClient(client.id, {
      ...client,
      name: trimmed,
      phone: phone.trim() || null,
      email: email.trim() || null,
      channel,
      notes: notes.trim() || null,
    });
    onClose();
    snack('Client saved');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Edit client">
      <TextField label="Name" value={name} onChangeText={setName} error={error} autoCapitalize="words" />
      <TextField
        label="Phone"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="+ country code and number"
        helper="Include the country code so WhatsApp can open their chat."
      />
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <Text variant="overline" color="inkMuted">
        Preferred channel
      </Text>
      <ChoiceChips<Channel>
        value={channel}
        onChange={setChannel}
        options={(Object.keys(CHANNEL_LABEL) as Channel[]).map((ch) => ({ value: ch, label: CHANNEL_LABEL[ch] }))}
      />
      <TextField label="Private note" value={notes} onChangeText={setNotes} multiline helper="Only you see this." />
      <Button label="Save" onPress={save} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  left: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingTop: space[2] },
  stats: { flexDirection: 'row', gap: space[3] },
  stat: { flex: 1, padding: space[4], gap: 2 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] },
  right: { alignItems: 'flex-end', gap: 2 },
  teaser: { gap: space[2] },
  proTag: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 140, marginTop: space[3] },
  barCol: { alignItems: 'center', gap: 4 },
  bar: { width: 20, borderRadius: radius.sm },
  histRow: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderBottomWidth: StyleSheet.hairlineWidth },
});
