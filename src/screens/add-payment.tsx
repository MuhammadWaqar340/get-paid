import { Contact } from 'expo-contacts';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/chips';
import { CurrencyPicker } from '@/components/currency-picker';
import { AmountField, TextField } from '@/components/fields';
import { Icon } from '@/components/icons';
import { AppBar, Screen } from '@/components/layout';
import { pickDate } from '@/components/pick-date';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { addDays, daysBetween, longDate, today } from '@/domain/dates';
import { canAddForClient } from '@/domain/history';
import { formatAmountInput, parseAmountInput, toMajor } from '@/domain/money';
import { CHANNEL_LABEL, type Channel } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, space } from '@/theme';

type DueChoice = '0' | '7' | '14' | '30' | 'pick';

/**
 * Add or edit a payment. Only client and amount are required; everything
 * else has a sensible default so a payment can be saved in ten seconds.
 */
export function AddPayment({ editId, presetClient }: { editId?: number; presetClient?: string }) {
  const store = useStore();
  const { settings } = store;
  const { c } = useTheme();
  const snack = useSnackbar();
  const editing = editId != null ? store.paymentById(editId) : undefined;
  const editingClient = editing ? store.clientById(editing.clientId) : undefined;

  const lastCurrency = settings.recentCurrencies[0] ?? settings.defaultCurrency;
  const [currency, setCurrency] = useState(editing?.currency ?? lastCurrency);
  const [amount, setAmount] = useState(
    editing ? formatAmountInput(String(toMajor(editing.amountMinor, editing.currency)), editing.currency) : '',
  );
  const [clientName, setClientName] = useState(editingClient?.name ?? presetClient ?? '');
  const [phone, setPhone] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? addDays(today(), 7));
  const [dueChoice, setDueChoice] = useState<DueChoice>(editing ? 'pick' : '7');
  const [channel, setChannel] = useState<Channel>(editing?.channel ?? 'whatsapp');
  const [note, setNote] = useState(editing?.note ?? '');
  const [pickingCurrency, setPickingCurrency] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; client?: string }>({});
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const knownClient = store.clients.find((cl) => cl.name.toLowerCase() === clientName.trim().toLowerCase());
  const suggestions = useMemo(() => {
    const q = clientName.trim().toLowerCase();
    const real = store.clients.filter((cl) => cl.name !== 'Sample Client');
    if (!q) {
      // Most recently used first.
      const recentIds = [...store.payments].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).map((p) => p.clientId);
      return [...new Set(recentIds)].map((id) => real.find((cl) => cl.id === id)).filter((x) => !!x).slice(0, 3);
    }
    return real.filter((cl) => cl.name.toLowerCase().includes(q) && cl.name.toLowerCase() !== q).slice(0, 4);
  }, [clientName, store.clients, store.payments]);

  const chooseClient = (name: string) => {
    setClientName(name);
    const cl = store.clients.find((x) => x.name === name);
    if (cl && !editing) setChannel(cl.channel);
  };

  const fromContacts = async () => {
    try {
      const contact = await Contact.presentPicker();
      if (!contact) return;
      const [fullName, phones, emails] = await Promise.all([
        contact.getFullName(),
        contact.getPhones().catch(() => []),
        contact.getEmails().catch(() => []),
      ]);
      if (fullName) setClientName(fullName);
      const ph = phones[0]?.number ?? null;
      const em = emails[0]?.address ?? null;
      setPhone(ph);
      setEmail(em);
      if (!ph && em) setChannel('email');
    } catch {
      snack('Couldn’t open your contacts');
    }
  };

  const setDue = async (choice: DueChoice) => {
    if (choice === 'pick') {
      const picked = await pickDate(dueDate);
      if (!picked) return;
      setDueDate(picked);
      setDueChoice('pick');
      return;
    }
    setDueChoice(choice);
    setDueDate(addDays(today(), Number(choice)));
  };

  const save = async (addAnother: boolean) => {
    const amountMinor = parseAmountInput(amount, currency);
    const nextErrors = {
      amount: amountMinor > 0 ? undefined : 'Enter an amount',
      client: clientName.trim() ? undefined : 'Who owes you?',
    };
    setErrors(nextErrors);
    if (nextErrors.amount || nextErrors.client) return;

    const clientId = knownClient?.id ?? null;
    const changingClient = editing && editing.clientId !== clientId;
    if ((!editing || changingClient) && !editing?.paidOn && !canAddForClient(clientId, store.payments, settings.proUnlocked)) {
      router.push({ pathname: '/pro', params: { reason: 'limit', client: clientName.trim() } });
      return;
    }

    setSaving(true);
    const input = {
      clientName: clientName.trim(),
      clientPhone: phone,
      clientEmail: email,
      amountMinor,
      currency,
      dueDate,
      channel,
      note: note.trim() || null,
    };
    try {
      if (editing) {
        await store.editPayment(editing.id, input);
        router.back();
        return;
      }
      await store.addPayment(input);
      if (addAnother) {
        snack(`Saved ${clientName.trim()}`);
        setAmount('');
        setClientName('');
        setNote('');
        setPhone(null);
        setEmail(null);
        amountRef.current?.focus();
      } else {
        router.back();
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    const name = editingClient?.name ?? 'Payment';
    await store.deletePayment(editing.id);
    router.dismissTo('/');
    snack(`${name} payment deleted`, { label: 'Undo', onPress: () => store.restorePayment(editing.id) });
  };

  const dueHelper = (() => {
    const d = daysBetween(today(), dueDate);
    if (d === 0) return 'Due today';
    return longDate(dueDate);
  })();

  return (
    <Screen
      header={
        <AppBar
          title={editing ? 'Edit payment' : undefined}
          onBack={() => router.back()}
          right={
            editing ? <Button label="Save" variant="ghost" onPress={() => save(false)} loading={saving} /> : undefined
          }
        />
      }
      footer={
        editing ? undefined : (
          <View style={styles.footerRow}>
            <Button label="Save and add another" variant="outline" onPress={() => save(true)} style={styles.flex} />
            <Button label="Save" onPress={() => save(false)} loading={saving} style={styles.save} />
          </View>
        )
      }>
      {!editing && (
        <Text variant="titleLg" accessibilityRole="header">
          New payment
        </Text>
      )}

      <View style={[styles.amountBox, { borderColor: errors.amount ? c.overdue : c.line, backgroundColor: c.surface }]}>
        <AmountField
          ref={amountRef}
          autoFocus={!editing}
          currency={currency}
          value={amount}
          onChangeText={(v) => setAmount(formatAmountInput(v, currency))}
          onCurrencyPress={() => setPickingCurrency(true)}
        />
        {errors.amount && (
          <Text variant="caption" color="overdue">
            {errors.amount}
          </Text>
        )}
      </View>

      <TextField
        label="Client"
        value={clientName}
        onChangeText={setClientName}
        placeholder="Name or company"
        autoCapitalize="words"
        error={errors.client}
        right={
          <Pressable accessibilityRole="button" accessibilityLabel="Pick from contacts" hitSlop={8} onPress={fromContacts}>
            <Icon name="contacts" color={c.gold} />
          </Pressable>
        }
      />
      {suggestions.length > 0 && (
        <View style={styles.suggestRow}>
          <Text variant="caption" color="inkSubtle">
            {clientName.trim() ? 'Matches:' : 'Recent:'}
          </Text>
          {suggestions.map((cl) => (
            <Pressable
              key={cl!.id}
              accessibilityRole="button"
              onPress={() => chooseClient(cl!.name)}
              style={[styles.suggest, { borderColor: c.outline }]}>
              <Text variant="label">{cl!.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {(phone || email) && (
        <Text variant="caption" color="inkMuted">
          From contacts: {[phone, email].filter(Boolean).join(' · ')}
        </Text>
      )}

      <View style={styles.group}>
        <Text variant="overline" color="inkMuted">
          Due
        </Text>
        <ChoiceChips<DueChoice>
          scroll
          accessibilityLabel="Due date"
          value={dueChoice}
          onChange={setDue}
          options={[
            { value: '0', label: 'Today' },
            { value: '7', label: '7 days' },
            { value: '14', label: '14 days' },
            { value: '30', label: '30 days' },
            { value: 'pick', label: dueChoice === 'pick' ? 'Change date' : 'Pick date' },
          ]}
        />
        <Text variant="caption" color="inkSubtle">
          {dueHelper}
        </Text>
      </View>

      <View style={styles.group}>
        <Text variant="overline" color="inkMuted">
          Remind on
        </Text>
        <ChoiceChips<Channel>
          accessibilityLabel="Channel"
          value={channel}
          onChange={setChannel}
          options={(Object.keys(CHANNEL_LABEL) as Channel[]).map((ch) => ({
            value: ch,
            label: CHANNEL_LABEL[ch],
            icon: <Icon name={ch} size={18} color={channel === ch ? c.onGoldSoft : c.ink} />,
          }))}
        />
      </View>

      <TextField
        label="What it’s for · optional"
        value={note}
        onChangeText={setNote}
        placeholder="Project name or invoice number"
        returnKeyType="done"
        onSubmitEditing={() => save(false)}
      />

      {editing && (
        <View style={styles.group}>
          <Button label="Delete payment" variant="danger" icon={<Icon name="delete" size={20} color={c.overdue} />} onPress={remove} />
          <Text variant="caption" color="inkSubtle" style={styles.center}>
            You can undo a delete for a few seconds.
          </Text>
        </View>
      )}

      <CurrencyPicker
        visible={pickingCurrency}
        value={currency}
        recent={settings.recentCurrencies}
        onClose={() => setPickingCurrency(false)}
        onPick={(code) => {
          setCurrency(code);
          setAmount((a) => formatAmountInput(a, code));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  save: { minWidth: 120 },
  footerRow: { flexDirection: 'row', gap: space[3] },
  amountBox: { borderWidth: 1, borderRadius: radius.lg, padding: space[4], gap: space[1] },
  group: { gap: space[2] },
  suggestRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2], marginTop: -space[2] },
  suggest: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space[3], minHeight: 36, justifyContent: 'center' },
});
