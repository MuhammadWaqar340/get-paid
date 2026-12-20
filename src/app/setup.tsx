import { getLocales } from 'expo-localization';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/chips';
import { CurrencyPicker } from '@/components/currency-picker';
import { TextField } from '@/components/fields';
import { Card, Screen } from '@/components/layout';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { CURRENCIES, quickCurrencies } from '@/domain/currencies';
import { TONE_INFO } from '@/domain/templates';
import type { Tone } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { PAYMENT_DETAILS_PLACEHOLDER } from '@/screens/settings-profile';
import { radius, space } from '@/theme';

function deviceCurrency(): string | null {
  const code = getLocales()[0]?.currencyCode ?? null;
  return code && CURRENCIES.some((c) => c.code === code) ? code : null;
}

/** Three skippable steps: you, how you get paid, your tone. */
export default function Setup() {
  const store = useStore();
  const { c } = useTheme();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(store.settings.name);
  const [signOff, setSignOff] = useState(store.settings.signOff);
  const local = deviceCurrency();
  const [currency, setCurrency] = useState(local ?? store.settings.defaultCurrency);
  const [details, setDetails] = useState(store.settings.paymentDetails);
  const [tone, setTone] = useState<Tone>(store.settings.tone);
  const [picking, setPicking] = useState(false);
  const quick = quickCurrencies(local);
  const chips = quick.includes(currency) ? quick : [currency, ...quick].slice(0, 4);

  const finish = async () => {
    await store.updateSettings({
      name: name.trim(),
      signOff: signOff.trim() || name.trim().split(' ')[0] || '',
      defaultCurrency: currency,
      paymentDetails: details.trim(),
      tone,
      onboarded: true,
    });
    // One demo payment shows how the board and ladder work; one tap removes it.
    if (store.payments.length === 0) await store.addSample();
    router.dismissAll();
    router.replace('/');
  };

  const next = () => (step < 2 ? setStep(step + 1) : finish());
  const sign = signOff.trim() || name.trim().split(' ')[0];

  return (
    <Screen
      header={
        <View style={styles.top}>
          <Text variant="overline" color="inkMuted">
            Step {step + 1} of 3
          </Text>
          <Pressable accessibilityRole="button" onPress={next} hitSlop={8} style={styles.skip}>
            <Text variant="label" color="accent">
              Skip
            </Text>
          </Pressable>
        </View>
      }
      footer={<Button label={step < 2 ? 'Continue' : 'Finish setup'} onPress={next} />}>
      <View style={styles.progress}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i <= step ? c.accent : c.line }]} />
        ))}
      </View>

      {step === 0 && (
        <>
          <Text variant="headline" accessibilityRole="header">
            First, about you
          </Text>
          <Text variant="body" color="inkMuted">
            Your reminders will be signed with these words.
          </Text>
          <TextField label="Your name" value={name} onChangeText={setName} autoCapitalize="words" autoFocus />
          <TextField label="Sign messages as" value={signOff} onChangeText={setSignOff} placeholder={name.split(' ')[0] || 'First name'} />
          <Card>
            <Text variant="overline" color="inkMuted">
              Preview
            </Text>
            <Text variant="body" color="inkMuted">
              …Thanks so much,
            </Text>
            <Text variant="body">{sign || 'Your name'}</Text>
          </Card>
        </>
      )}

      {step === 1 && (
        <>
          <Text variant="headline" accessibilityRole="header">
            How you get paid
          </Text>
          <Text variant="body" color="inkMuted">
            Pick the currency you use most. You can change it on any payment.
          </Text>
          <Text variant="overline" color="inkMuted">
            Default currency
          </Text>
          <ChoiceChips<string>
            accessibilityLabel="Default currency"
            value={currency}
            onChange={(v) => (v === 'more' ? setPicking(true) : setCurrency(v))}
            options={[...chips.map((code) => ({ value: code, label: code })), { value: 'more', label: 'More' }]}
          />
          <TextField
            label="Payment details for reminders"
            value={details}
            onChangeText={setDetails}
            multiline
            placeholder={PAYMENT_DETAILS_PLACEHOLDER}
            helper="Saved only on this phone. Added to messages when you choose."
          />
        </>
      )}

      {step === 2 && (
        <>
          <Text variant="headline" accessibilityRole="header">
            Your tone
          </Text>
          <Text variant="body" color="inkMuted">
            This sets the wording of your reminders. You can edit any message before it goes.
          </Text>
          <View accessibilityRole="radiogroup" style={styles.tones}>
            {(Object.keys(TONE_INFO) as Tone[]).map((t) => {
              const selected = t === tone;
              return (
                <Pressable
                  key={t}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setTone(t)}
                  style={[
                    styles.tone,
                    { borderColor: selected ? c.accent : c.line, backgroundColor: selected ? c.accentSoft : c.surface, borderWidth: selected ? 2 : 1 },
                  ]}>
                  <Text variant="title" color={selected ? 'onAccentSoft' : 'ink'}>
                    {TONE_INFO[t].label}
                  </Text>
                  <Text variant="body" color={selected ? 'onAccentSoft' : 'inkMuted'}>
                    {TONE_INFO[t].blurb}
                  </Text>
                  <Text variant="caption" color={selected ? 'onAccentSoft' : 'inkSubtle'}>
                    {TONE_INFO[t].sample}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <CurrencyPicker visible={picking} value={currency} recent={[]} onClose={() => setPicking(false)} onPick={setCurrency} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space[5], minHeight: 56 },
  skip: { minHeight: 48, justifyContent: 'center' },
  progress: { flexDirection: 'row', gap: space[2] },
  bar: { flex: 1, height: 2, borderRadius: 1 },
  tones: { gap: space[3] },
  tone: { borderRadius: radius.lg, padding: space[4], gap: space[1] },
});
