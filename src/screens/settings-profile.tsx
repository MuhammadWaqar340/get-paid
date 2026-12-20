import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { CurrencyPicker } from '@/components/currency-picker';
import { TextField } from '@/components/fields';
import { AppBar, Group, Row, Screen } from '@/components/layout';
import { useSnackbar } from '@/components/snackbar';
import { useStore } from '@/data/store';
import { currencyName } from '@/domain/currencies';

export const PAYMENT_DETAILS_PLACEHOLDER = 'Bank name, account name and number or IBAN, or a payment link';

export function SettingsProfile() {
  const store = useStore();
  const { settings } = store;
  const snack = useSnackbar();
  const [name, setName] = useState(settings.name);
  const [signOff, setSignOff] = useState(settings.signOff);
  const [currency, setCurrency] = useState(settings.defaultCurrency);
  const [details, setDetails] = useState(settings.paymentDetails);
  const [picking, setPicking] = useState(false);

  const save = async () => {
    await store.updateSettings({
      name: name.trim(),
      signOff: signOff.trim(),
      defaultCurrency: currency,
      paymentDetails: details.trim(),
    });
    snack('Profile saved');
    router.back();
  };

  return (
    <Screen header={<AppBar title="Profile" right={<Button label="Save" variant="ghost" onPress={save} />} />}>
      <TextField label="Your name" value={name} onChangeText={setName} autoCapitalize="words" />
      <TextField
        label="Sign messages as"
        value={signOff}
        onChangeText={setSignOff}
        placeholder={name.split(' ')[0] || 'First name'}
        helper="The last line of every reminder."
      />
      <Group>
        <Row
          title="Default currency"
          value={`${currency} · ${currencyName(currency)}`}
          onPress={() => setPicking(true)}
        />
      </Group>
      <TextField
        label="Payment details"
        value={details}
        onChangeText={setDetails}
        multiline
        placeholder={PAYMENT_DETAILS_PLACEHOLDER}
        helper="Stored only on this phone. Added to reminders when you leave it switched on."
      />
      <CurrencyPicker
        visible={picking}
        value={currency}
        recent={settings.recentCurrencies}
        onClose={() => setPicking(false)}
        onPick={setCurrency}
      />
    </Screen>
  );
}
