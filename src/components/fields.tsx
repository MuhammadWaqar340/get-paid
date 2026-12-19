import { useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { fonts, radius, size, space, type } from '@/theme';

import { Text } from './text';

type InputRef = Ref<React.ComponentRef<typeof TextInput>>;

interface FieldProps extends TextInputProps {
  ref?: InputRef;
  label: string;
  helper?: string;
  error?: string;
  right?: ReactNode;
}

/** Labelled text field: overline label, outline border, gold focus ring. */
export function TextField({ ref, label, helper, error, right, style, multiline, ...rest }: FieldProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text variant="overline" color="inkMuted">
        {label}
      </Text>
      <View
        style={[
          styles.box,
          {
            backgroundColor: c.surface,
            borderColor: error ? c.overdue : focused ? c.gold : c.outline,
            borderWidth: focused || error ? 2 : 1,
          },
          multiline && styles.multiline,
        ]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={c.inkSubtle}
          selectionColor={c.gold}
          cursorColor={c.gold}
          multiline={multiline}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          {...rest}
          style={[type.bodyLg, styles.input, { color: c.ink }, multiline && styles.inputMulti, style]}
        />
        {right}
      </View>
      {(error || helper) && (
        <Text variant="caption" color={error ? 'overdue' : 'inkSubtle'}>
          {error ?? helper}
        </Text>
      )}
    </View>
  );
}

/** The big serif amount with its currency button, as on the add sheet. */
export function AmountField({ ref, currency, value, onChangeText, onCurrencyPress, autoFocus }: {
  ref?: InputRef;
  currency: string;
  value: string;
  onChangeText: (v: string) => void;
  onCurrencyPress: () => void;
  autoFocus?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View style={styles.amountRow}>
      <Text
        variant="label"
        color="gold"
        accessibilityRole="button"
        accessibilityLabel={`Currency ${currency}. Change currency`}
        onPress={onCurrencyPress}
        style={[styles.currency, { borderColor: c.outline }]}>
        {currency}
      </Text>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        keyboardType="decimal-pad"
        placeholder="0"
        accessibilityLabel="Amount"
        placeholderTextColor={c.inkSubtle}
        selectionColor={c.gold}
        cursorColor={c.gold}
        style={[type.amountXl, styles.amountInput, { color: c.ink }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  box: {
    minHeight: size.touch + 4,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[4],
  },
  multiline: { alignItems: 'flex-start', paddingVertical: space[3] },
  input: { flex: 1, paddingVertical: space[2], fontFamily: fonts.sans },
  inputMulti: { minHeight: 120, textAlignVertical: 'top' },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  currency: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    overflow: 'hidden',
  },
  amountInput: { flex: 1, paddingVertical: 0 },
});
