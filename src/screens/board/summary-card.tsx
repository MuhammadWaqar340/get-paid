import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { formatMoney, totalsByCurrency } from '@/domain/money';
import { useTheme } from '@/hooks/use-theme';
import { radius, shadow, space } from '@/theme';

type Amounts = { amountMinor: number; currency: string }[];

/** The summary card: always the hero colour, with accent figures, in both themes. */
export function SummaryCard({ owed, overdue, paidThisMonth, monthLabel }: {
  owed: Amounts;
  overdue: Amounts;
  paidThisMonth: Amounts;
  monthLabel: string;
}) {
  const { c, name } = useTheme();
  const owedTotals = totalsByCurrency(owed);
  const [first, ...rest] = owedTotals;
  const line = (items: Amounts) =>
    totalsByCurrency(items).map((t) => formatMoney(t.amountMinor, t.currency)).join(' · ') || 'Nothing';

  return (
    <View
      accessible
      accessibilityLabel={`Owed to you: ${line(owed)}. Overdue: ${line(overdue)}. Paid in ${monthLabel}: ${line(paidThisMonth)}.`}
      style={[styles.card, { backgroundColor: c.hero }, shadow('raised', name)]}>
      <Text style={[styles.mono, { color: c.heroAccent }]} importantForAccessibility="no">
        G
      </Text>
      <Text variant="overline" color="heroMuted">
        Owed to you
      </Text>
      <Text variant="amountXl" color="heroAccent" style={styles.big} adjustsFontSizeToFit numberOfLines={1}>
        {first ? formatMoney(first.amountMinor, first.currency) : 'Nothing'}
      </Text>
      {rest.length > 0 && (
        <Text variant="label" color="heroAccent" style={styles.sub}>
          and {rest.map((t) => formatMoney(t.amountMinor, t.currency)).join(' and ')}
        </Text>
      )}
      <View style={[styles.split, { borderTopColor: c.heroLine }]}>
        <View style={styles.col}>
          <Text variant="overline" color="heroMuted">
            Overdue
          </Text>
          <Text variant="label" color={overdue.length ? 'heroAlert' : 'onHero'}>
            {line(overdue)}
          </Text>
        </View>
        <View style={styles.col}>
          <Text variant="overline" color="heroMuted">
            Paid in {monthLabel}
          </Text>
          <Text variant="label" color="onHero">
            {line(paidThisMonth)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space[5], gap: 2, overflow: 'hidden' },
  big: { fontSize: 36, lineHeight: 40, marginTop: space[1] },
  sub: { fontSize: 15, lineHeight: 22, opacity: 0.85 },
  mono: {
    position: 'absolute',
    right: -4,
    top: -22,
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 124,
    lineHeight: 124,
    opacity: 0.1,
  },
  split: { flexDirection: 'row', gap: 28, borderTopWidth: 1, marginTop: 14, paddingTop: space[3] },
  col: { flex: 1, gap: 2 },
});
