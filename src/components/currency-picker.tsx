import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CURRENCIES, currencyName } from '@/domain/currencies';
import { useTheme } from '@/hooks/use-theme';
import { space } from '@/theme';

import { TextField } from './fields';
import { Icon } from './icons';
import { Sheet } from './sheet';
import { Text } from './text';

export function CurrencyPicker({
  visible,
  value,
  recent,
  onClose,
  onPick,
}: {
  visible: boolean;
  value: string;
  recent: string[];
  onClose: () => void;
  onPick: (code: string) => void;
}) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return CURRENCIES;
    return CURRENCIES.filter((c) => c.code.toLowerCase().includes(s) || c.name.toLowerCase().includes(s));
  }, [q]);

  const pick = (code: string) => {
    onPick(code);
    setQ('');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Currency">
      <TextField label="Search currencies" value={q} onChangeText={setQ} autoCapitalize="characters" placeholder="Code or name" />
      {!q && recent.length > 0 && (
        <>
          <Text variant="overline" color="inkMuted">
            Recent
          </Text>
          {recent.map((code) => (
            <CurrencyRow key={`r-${code}`} code={code} name={currencyName(code)} selected={code === value} onPress={() => pick(code)} />
          ))}
          <Text variant="overline" color="inkMuted">
            All currencies
          </Text>
        </>
      )}
      <View>
        {list.map((c) => (
          <CurrencyRow key={c.code} code={c.code} name={c.name} selected={c.code === value} onPress={() => pick(c.code)} />
        ))}
      </View>
    </Sheet>
  );
}

function CurrencyRow({ code, name, selected, onPress }: { code: string; name: string; selected: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${code}, ${name}`}
      onPress={onPress}
      style={[styles.row, { borderColor: c.line }]}>
      <Text variant="label" color="accent" style={styles.code}>
        {code}
      </Text>
      <Text variant="body" style={styles.flex}>
        {name}
      </Text>
      {selected && <Icon name="check" size={20} color={c.accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  code: { width: 48 },
  flex: { flex: 1 },
});
