import { useState, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { fonts, radius, space, type } from '@/theme';

import { Icon } from './icons';
import { Text } from './text';

/** The browser preview draws its own focus outline over the field's accent border. */
const noWebOutline = Platform.select<TextStyle>({
  web: { outlineStyle: 'none' } as unknown as TextStyle,
  default: {},
});

type InputRef = Ref<React.ComponentRef<typeof TextInput>>;

interface FieldProps extends TextInputProps {
  ref?: InputRef;
  label: string;
  helper?: string;
  error?: string;
  right?: ReactNode;
}

/** Labelled text field: overline label, outline border, accent focus ring. */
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
            borderColor: error ? c.overdue : focused ? c.accent : c.outline,
          },
          multiline && styles.multiline,
        ]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={c.inkSubtle}
          selectionColor={c.accent}
          cursorColor={c.accent}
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
          style={[styles.input, { color: c.ink }, multiline && styles.inputMulti, noWebOutline, style]}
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
export function AmountField({
  ref,
  currency,
  value,
  onChangeText,
  onCurrencyPress,
  autoFocus,
}: {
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Currency ${currency}. Change currency`}
        onPress={onCurrencyPress}
        hitSlop={8}
        style={({ pressed }) => [styles.currency, { backgroundColor: c.accentSoft }, pressed && { opacity: 0.8 }]}>
        <Text variant="label" color="accent" style={styles.currencyText}>
          {currency}
        </Text>
        <Icon name="chevronDown" size={16} color={c.accent} />
      </Pressable>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        keyboardType="decimal-pad"
        placeholder="0"
        accessibilityLabel="Amount"
        placeholderTextColor={c.inkSubtle}
        selectionColor={c.accent}
        cursorColor={c.accent}
        style={[type.amountXl, styles.amountInput, { color: c.ink }, noWebOutline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  box: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[4],
  },
  multiline: { alignItems: 'flex-start', paddingVertical: space[3] },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: space[3],
    fontFamily: fonts.sansMedium,
    fontSize: 15,
    lineHeight: 22,
  },
  inputMulti: {
    minHeight: 96,
    paddingVertical: 0,
    fontFamily: fonts.sans,
    textAlignVertical: 'top',
  },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  currency: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.full,
    paddingLeft: space[3],
    paddingRight: space[2],
    minHeight: 36,
  },
  currencyText: { letterSpacing: 1.2, fontSize: 13 },
  amountInput: { flex: 1, minWidth: 0, paddingVertical: 0 },
});
