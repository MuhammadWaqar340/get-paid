import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/chips';
import { Icon } from '@/components/icons';
import { Fab, Screen } from '@/components/layout';
import { PaymentCard } from '@/components/payment-card';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { longDate, monthName, today } from '@/domain/dates';
import { describePayment, type PaymentView } from '@/domain/describe';
import { clientHistory } from '@/domain/history';
import { boardSort } from '@/domain/ladder';
import { formatTotals } from '@/domain/money';
import { CHANNEL_LABEL, type Channel, type Payment, type Status } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, space, type } from '@/theme';

import { NotificationAsk } from './notification-ask';
import { SummaryCard } from './summary-card';

type Row = { p: Payment; v: PaymentView };

export function Board() {
  const store = useStore();
  const { payments, settings } = store;
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const snack = useSnackbar();
  const ref = today();

  const [tab, setTab] = useState<Status | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<Channel | 'all'>('all');

  const rows: Row[] = useMemo(
    () =>
      [...payments].sort(boardSort).map((p) => ({ p, v: describePayment(p, store.eventsFor(p.id), store.ladder, ref) })),
    [payments, store, ref],
  );

  const reliability = useMemo(() => {
    const m = new Map<number, 'on-time' | 'late' | null>();
    if (!settings.proUnlocked) return m;
    for (const cl of store.clients) m.set(cl.id, clientHistory(store.paymentsForClient(cl.id)).reliability);
    return m;
  }, [settings.proUnlocked, store]);

  const filtered = rows.filter(({ p }) => {
    if (currencyFilter !== 'all' && p.currency !== currencyFilter) return false;
    if (channelFilter !== 'all' && p.channel !== channelFilter) return false;
    if (query.trim()) {
      const name = store.clientById(p.clientId)?.name ?? '';
      const hay = `${name} ${p.note ?? ''}`.toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const by = (s: Status) => filtered.filter((r) => r.v.status === s);
  const due = by('due');
  const overdue = by('overdue');
  // Paid: most recent first.
  const paid = by('paid').sort((a, b) => (a.p.paidOn! < b.p.paidOn! ? 1 : -1));
  const activeTab: Status = tab ?? (overdue.length > 0 ? 'overdue' : due.length > 0 ? 'due' : 'due');

  const open = rows.filter((r) => r.v.status !== 'paid' && !r.p.isSample);
  const monthKey = ref.slice(0, 7);
  const paidThisMonth = rows.filter((r) => r.p.paidOn?.startsWith(monthKey) && !r.p.isSample).map((r) => r.p);
  const readyToday = open.filter((r) => r.v.next?.isReady);
  const hasReal = payments.some((p) => !p.isSample);
  const sample = payments.find((p) => p.isSample);
  const currencies = [...new Set(payments.map((p) => p.currency))];

  const markPaid = async (p: Payment) => {
    const name = store.clientById(p.clientId)?.name ?? 'Client';
    await store.markPaid(p.id);
    snack(`${name} marked as paid`, { label: 'Undo', onPress: () => store.markUnpaid(p.id) });
  };
  const send = (p: Payment) => router.push({ pathname: '/payment/[id]/send', params: { id: String(p.id) } });
  const openDetail = (p: Payment) => router.push({ pathname: '/payment/[id]', params: { id: String(p.id) } });

  const list = activeTab === 'due' ? due : activeTab === 'overdue' ? overdue : paid;

  const header = (
    <View style={styles.header}>
      <View style={styles.flex}>
        <Text variant="overline" color="inkMuted">
          {longDate(ref)}
        </Text>
        <Text variant="headline" accessibilityRole="header">
          Who owes you
        </Text>
      </View>
      {hasReal && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={searchOpen ? 'Close search' : 'Search and filter'}
          onPress={() => {
            setSearchOpen((s) => !s);
            setQuery('');
            setCurrencyFilter('all');
            setChannelFilter('all');
          }}
          style={({ pressed }) => [styles.iconBtn, { borderColor: c.line }, pressed && { backgroundColor: c.surfaceSunken }]}>
          <Icon name={searchOpen ? 'close' : 'search'} />
        </Pressable>
      )}
    </View>
  );

  return (
    <View style={styles.flex}>
      <Screen contentStyle={{ paddingBottom: insets.bottom + 120 }}>
        {header}

        {!hasReal ? (
          <FirstRun
            sample={sample ? rows.find((r) => r.p.id === sample.id) : undefined}
            onAddSample={() => store.addSample()}
            onRemoveSample={() => store.removeSamples()}
            onOpen={openDetail}
            clientName={(id) => store.clientById(id)}
          />
        ) : (
          <>
            {searchOpen && (
              <View style={styles.filters}>
                <View style={[styles.search, { backgroundColor: c.surfaceSunken }]}>
                  <Icon name="search" size={20} color={c.inkSubtle} />
                  <TextInput
                    autoFocus
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search by client"
                    accessibilityLabel="Search by client"
                    placeholderTextColor={c.inkSubtle}
                    selectionColor={c.accent}
                    style={[type.bodyLg, styles.flex, { color: c.ink }]}
                  />
                </View>
                {currencies.length > 1 && (
                  <ChoiceChips
                    scroll
                    accessibilityLabel="Currency"
                    value={currencyFilter}
                    onChange={setCurrencyFilter}
                    options={[{ value: 'all', label: 'All currencies' }, ...currencies.map((cur) => ({ value: cur, label: cur }))]}
                  />
                )}
                <ChoiceChips
                  scroll
                  accessibilityLabel="Channel"
                  value={channelFilter}
                  onChange={setChannelFilter}
                  options={[
                    { value: 'all', label: 'All channels' },
                    ...(Object.keys(CHANNEL_LABEL) as Channel[]).map((ch) => ({ value: ch, label: CHANNEL_LABEL[ch] })),
                  ]}
                />
              </View>
            )}

            {!searchOpen && (
              <SummaryCard
                owed={open.map((r) => r.p)}
                overdue={open.filter((r) => r.v.status === 'overdue').map((r) => r.p)}
                paidThisMonth={paidThisMonth}
                monthLabel={monthName(ref).slice(0, 3)}
              />
            )}

            {!searchOpen && readyToday.length > 0 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setTab('overdue')}
                style={[styles.today, { backgroundColor: c.surface, borderColor: c.line }]}>
                <Icon name="bell" size={20} color={c.accent} />
                <Text variant="label" color="ink" style={styles.flex} numberOfLines={2}>
                  {readyToday.length} {readyToday.length === 1 ? 'reminder' : 'reminders'} ready today
                  <Text variant="body" color="inkMuted">
                    {' · '}
                    {[...new Set(readyToday.map((r) => store.clientById(r.p.clientId)?.name))].join(', ')}
                  </Text>
                </Text>
                <Icon name="chevron" size={16} color={c.inkSubtle} />
              </Pressable>
            )}

            <View accessibilityRole="tablist" style={[styles.tabs, { borderBottomColor: c.line }]}>
              {(
                [
                  ['due', 'Due', due.length],
                  ['overdue', 'Overdue', overdue.length],
                  ['paid', 'Paid', paid.length],
                ] as const
              ).map(([key, label, count]) => {
                const selected = activeTab === key;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${label}, ${count}`}
                    onPress={() => setTab(key)}
                    style={[styles.tab, { borderBottomColor: selected ? c.accent : 'transparent' }]}>
                    <Text variant="label" color={selected ? 'ink' : 'inkSubtle'}>
                      {label}
                    </Text>
                    <View
                      style={[
                        styles.count,
                        { backgroundColor: key === 'overdue' && count > 0 ? c.overdueSoft : c.surfaceSunken },
                      ]}>
                      <Text variant="caption" color={key === 'overdue' && count > 0 ? 'overdue' : 'inkMuted'} style={styles.countText}>
                        {count}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {list.length === 0 ? (
              <EmptyTab
                tab={activeTab}
                allPaid={open.length === 0}
                name={settings.name}
                filtering={searchOpen}
                onAdd={() => router.push('/add')}
                onSeePaid={() => setTab('paid')}
              />
            ) : activeTab === 'paid' ? (
              <PaidList rows={list} store={store} onOpen={openDetail} />
            ) : (
              list.map(({ p, v }) => (
                <PaymentCard
                  key={p.id}
                  payment={p}
                  client={store.clientById(p.clientId)}
                  view={v}
                  reliability={reliability.get(p.clientId)}
                  onPress={() => openDetail(p)}
                  onMarkPaid={() => markPaid(p)}
                  onSend={() => send(p)}
                />
              ))
            )}
          </>
        )}
      </Screen>
      <View style={[styles.fabWrap, { bottom: space[5] }]} pointerEvents="box-none">
        <Fab onPress={() => router.push('/add')} />
      </View>
      <NotificationAsk />
    </View>
  );
}

function PaidList({ rows, store, onOpen }: { rows: Row[]; store: ReturnType<typeof useStore>; onOpen: (p: Payment) => void }) {
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const k = r.p.paidOn!.slice(0, 7);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return (
    <>
      {[...groups.entries()].map(([month, items]) => (
        <View key={month} style={styles.group}>
          <View style={styles.groupHead}>
            <Text variant="overline" color="inkMuted" accessibilityRole="header">
              {monthName(`${month}-01`)}
            </Text>
            <Text variant="caption" color="accent">
              {formatTotals(items.map((r) => r.p), ' and ')} received
            </Text>
          </View>
          {items.map(({ p, v }) => (
            <PaymentCard key={p.id} payment={p} client={store.clientById(p.clientId)} view={v} onPress={() => onOpen(p)} />
          ))}
        </View>
      ))}
    </>
  );
}

function EmptyTab({ tab, allPaid, name, filtering, onAdd, onSeePaid }: {
  tab: Status;
  allPaid: boolean;
  name: string;
  filtering: boolean;
  onAdd: () => void;
  onSeePaid: () => void;
}) {
  const { c } = useTheme();
  if (filtering) {
    return (
      <View style={styles.empty}>
        <Text variant="title">No matches</Text>
        <Text variant="body" color="inkMuted" style={styles.center}>
          Try another name, or clear the filters.
        </Text>
      </View>
    );
  }
  if (allPaid && tab !== 'paid') {
    return (
      <View style={styles.empty}>
        <View style={[styles.seal, { backgroundColor: c.accentSoft }]}>
          <Icon name="paid" size={36} color={c.accent} />
        </View>
        <Text variant="display" style={styles.center}>
          All paid up
        </Text>
        <Text variant="body" color="inkMuted" style={styles.center}>
          Every client has paid. Enjoy it{name ? `, ${name.split(' ')[0]}` : ''}.
        </Text>
        <Button label="See paid payments" variant="ghost" onPress={onSeePaid} />
      </View>
    );
  }
  const copy = {
    due: ['Nothing due yet', 'New payments appear here until their due date.'],
    overdue: ['Nothing overdue', 'Everyone is on time. Nice.'],
    paid: ['Nothing paid yet', 'When a client pays, mark it paid and it lands here.'],
  }[tab];
  return (
    <View style={styles.empty}>
      <Text variant="titleLg" style={styles.center}>
        {copy[0]}
      </Text>
      <Text variant="body" color="inkMuted" style={styles.center}>
        {copy[1]}
      </Text>
      {tab !== 'paid' && <Button label="Add payment" variant="outline" onPress={onAdd} icon={<Icon name="add" size={20} />} />}
    </View>
  );
}

function FirstRun({ sample, onAddSample, onRemoveSample, onOpen, clientName }: {
  sample: Row | undefined;
  onAddSample: () => void;
  onRemoveSample: () => void;
  onOpen: (p: Payment) => void;
  clientName: (id: number) => ReturnType<ReturnType<typeof useStore>['clientById']>;
}) {
  return (
    <View style={styles.firstRun}>
      <Text variant="titleLg">Nothing owed yet</Text>
      <Text variant="body" color="inkMuted">
        Add your first payment and Get Paid will tell you when to follow up.
      </Text>
      {sample ? (
        <View style={styles.group}>
          <View style={styles.groupHead}>
            <Text variant="overline" color="inkMuted">
              Sample payment
            </Text>
            <Button label="Remove sample" variant="ghost" onPress={onRemoveSample} />
          </View>
          <PaymentCard payment={sample.p} client={clientName(sample.p.clientId)} view={sample.v} onPress={() => onOpen(sample.p)} />
          <Text variant="caption" color="inkSubtle">
            Tap it to see how the message ladder works.
          </Text>
        </View>
      ) : (
        <Button label="Show me a sample" variant="ghost" onPress={onAddSample} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: space[4] },
  iconBtn: { width: 44, height: 44, borderRadius: radius.full, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: space[3] },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    borderRadius: radius.md,
    paddingHorizontal: space[4],
    minHeight: 48,
  },
  today: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: space[3],
    paddingHorizontal: space[4],
  },
  tabs: { flexDirection: 'row', gap: space[6], borderBottomWidth: 1 },
  tab: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    minHeight: 44,
    borderBottomWidth: 1.5,
    marginBottom: -1,
  },
  count: { borderRadius: radius.full, paddingHorizontal: 6, paddingVertical: 1 },
  countText: { fontFamily: 'Manrope_600SemiBold', fontSize: 11 },
  group: { gap: space[3] },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space[2] },
  empty: { alignItems: 'center', gap: space[3], paddingVertical: space[12], paddingHorizontal: space[5] },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  firstRun: { gap: space[3], paddingTop: space[4] },
  fabWrap: { position: 'absolute', left: 0, right: 0, height: 56 },
});
