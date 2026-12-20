import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { Card, Fab, Monogram, Screen } from '@/components/layout';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { activeClientIds } from '@/domain/history';
import { statusOf } from '@/domain/ladder';
import { formatTotals, totalsByCurrency } from '@/domain/money';
import { CHANNEL_LABEL, FREE_ACTIVE_CLIENT_LIMIT } from '@/domain/types';
import { space } from '@/theme';

/** Every client with total owed and an overdue count, most owed first. */
export function Clients() {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const active = activeClientIds(store.payments);
  const pro = store.settings.proUnlocked;

  const rows = store.clients
    .map((cl) => {
      const ps = store.paymentsForClient(cl.id);
      const open = ps.filter((p) => !p.paidOn);
      const late = open.filter((p) => statusOf(p) === 'overdue').length;
      const top = totalsByCurrency(open)[0]?.amountMinor ?? 0;
      return { cl, open, late, top, sample: ps.some((p) => p.isSample) };
    })
    .filter((r) => r.open.length > 0 || store.paymentsForClient(r.cl.id).length > 0)
    .sort((a, b) => b.open.length - a.open.length || b.top - a.top || a.cl.name.localeCompare(b.cl.name));

  return (
    <View style={styles.flex}>
      <Screen contentStyle={{ paddingBottom: insets.bottom + 120 }}>
        <View style={styles.header}>
          <Text variant="overline" color="inkMuted">
            {rows.length} {rows.length === 1 ? 'client' : 'clients'}
          </Text>
          <Text variant="headline" accessibilityRole="header">
            Clients
          </Text>
        </View>

        {!pro && (
          <Card style={styles.limit}>
            <View style={styles.flex}>
              <Text variant="title">
                {active.size} of {FREE_ACTIVE_CLIENT_LIMIT}
              </Text>
              <Text variant="body" color="inkMuted">
                free active clients used. Paid-up clients don’t count.
              </Text>
            </View>
            {active.size >= FREE_ACTIVE_CLIENT_LIMIT && (
              <Button label="Unlock Pro" variant="outline" icon={<Icon name="pro" size={20} />} onPress={() => router.push('/pro')} />
            )}
          </Card>
        )}

        {rows.length === 0 && (
          <View style={styles.empty}>
            <Text variant="titleLg">No clients yet</Text>
            <Text variant="body" color="inkMuted" style={styles.center}>
              Clients are created as you add payments.
            </Text>
          </View>
        )}

        {rows.map(({ cl, open, late }) => (
          <Card
            key={cl.id}
            onPress={() => router.push({ pathname: '/client/[id]', params: { id: String(cl.id) } })}
            accessibilityLabel={`${cl.name}, ${open.length ? formatTotals(open) : 'paid up'}${late ? `, ${late} late` : ''}`}
            style={styles.row}>
            <Monogram name={cl.name} />
            <View style={styles.flex}>
              <Text variant="title" numberOfLines={1}>
                {cl.name}
              </Text>
              <Text variant="caption" color="inkMuted">
                {open.length ? `${open.length} open` : active.has(cl.id) ? '' : 'Paid up · not counted'} · {CHANNEL_LABEL[cl.channel]}
              </Text>
            </View>
            <View style={styles.right}>
              <Text variant="amount" numberOfLines={1}>
                {open.length ? formatTotals(open, '\n') : 'Nothing'}
              </Text>
              <Text variant="caption" color={late ? 'overdue' : open.length ? 'due' : 'accent'}>
                {late ? `${late} late` : open.length ? 'On track' : 'Paid up'}
              </Text>
            </View>
          </Card>
        ))}
      </Screen>
      <View style={[styles.fabWrap, { bottom: space[5] }]} pointerEvents="box-none">
        <Fab onPress={() => router.push('/add')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: { paddingTop: space[4] },
  limit: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] },
  right: { alignItems: 'flex-end', gap: 2, maxWidth: '45%' },
  empty: { alignItems: 'center', gap: space[2], paddingVertical: space[12] },
  fabWrap: { position: 'absolute', left: 0, right: 0, height: 56 },
});
