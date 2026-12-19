import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, Share, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { AppBar, Screen } from '@/components/layout';
import { Sheet } from '@/components/sheet';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { composeMessage, resolveTemplate } from '@/domain/describe';
import { lastSentIndex, nextStep } from '@/domain/ladder';
import { directLink, maskPhone } from '@/domain/send-links';
import { CHANNEL_LABEL, type Channel } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, space, type } from '@/theme';

/**
 * Preview and quick edit, then hand the message to the person's own app.
 * Android can't tell us whether they pressed send, so on return we ask once
 * and log the stage only on "Yes, sent".
 */
export function SendReminder({ id }: { id: number }) {
  const store = useStore();
  const { settings } = store;
  const { c } = useTheme();
  const snack = useSnackbar();
  const p = store.paymentById(id);
  const client = p ? store.clientById(p.clientId) : undefined;
  const events = useMemo(() => (p ? store.eventsFor(p.id) : []), [p, store]);

  // The next unsent stage; when all are sent, repeat the last one.
  const stage = useMemo(() => {
    if (!p) return store.ladder[0];
    const next = nextStep(p, events, store.ladder);
    if (next) return next.stage;
    return store.ladder[Math.max(0, lastSentIndex(events, store.ladder))];
  }, [p, events, store.ladder]);

  const hasDetails = settings.paymentDetails.trim().length > 0;
  const [includeDetails, setIncludeDetails] = useState(hasDetails && settings.includePaymentDetails);
  const composed = useMemo(() => {
    if (!p || !client) return { body: '', subject: '' };
    const template = resolveTemplate(stage.key, settings, store.templateSetById(client.templateSetId));
    return composeMessage({ payment: p, client, stage: stage.key, settings, template, includeDetails });
  }, [p, client, stage, settings, store, includeDetails]);

  // Quick edits apply to this send only; until then the message follows the template.
  const [override, setOverride] = useState<string | null>(null);
  const body = override ?? composed.body;
  const edited = override != null;

  const [asking, setAsking] = useState(false);
  const pending = useRef<Channel | null>(null);
  const wentAway = useRef(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        if (pending.current) wentAway.current = true;
      } else if (pending.current && wentAway.current) {
        wentAway.current = false;
        setAsking(true);
      }
    });
    return () => sub.remove();
  }, []);

  if (!p || !client) {
    return (
      <Screen header={<AppBar />}>
        <Text variant="titleLg">This payment is gone</Text>
      </Screen>
    );
  }

  const link = directLink(p.channel, client, body, composed.subject);
  const contactLine =
    p.channel === 'email' ? client.email : p.channel === 'whatsapp' || p.channel === 'sms' ? client.phone && maskPhone(client.phone) : null;

  const handOff = (channel: Channel) => {
    pending.current = channel;
    wentAway.current = false;
  };

  const sendDirect = async () => {
    if (!link) return shareSheet();
    handOff(p.channel);
    try {
      await Linking.openURL(link);
    } catch {
      pending.current = null;
      snack(`Couldn’t open ${CHANNEL_LABEL[p.channel]}. Try “Share another way”.`);
    }
  };

  const shareSheet = async () => {
    handOff(p.channel === 'other' ? 'other' : p.channel);
    try {
      const res = await Share.share({ message: body, title: `${stage.name} reminder to ${client.name}` });
      if (res.action === Share.dismissedAction) {
        pending.current = null;
        return;
      }
      // Some share targets never take the app to the background; ask anyway.
      setTimeout(() => {
        if (pending.current && AppState.currentState === 'active' && !wentAway.current) setAsking(true);
      }, 1200);
    } catch {
      pending.current = null;
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(body);
    handOff(p.channel);
    snack('Message copied. Paste it in your chat.');
  };

  const answer = async (sent: boolean) => {
    setAsking(false);
    const channel = pending.current ?? p.channel;
    pending.current = null;
    if (!sent) return;
    const eventId = await store.logReminder(p.id, stage.key, channel);
    router.back();
    snack(`${stage.name} reminder logged`, { label: 'Undo', onPress: () => store.undoReminder(eventId) });
  };

  const primaryLabel = link
    ? p.channel === 'email'
      ? 'Open in email'
      : `Send on ${CHANNEL_LABEL[p.channel]}`
    : 'Share message';

  return (
    <Screen
      header={<AppBar title={`${stage.numeral} · ${stage.name} reminder`} />}
      footer={
        <>
          <Button label={primaryLabel} icon={<Icon name={link ? p.channel : 'other'} size={20} color={c.onPrimary} />} onPress={sendDirect} />
          {link && <Button label="Share another way" variant="outline" onPress={shareSheet} />}
        </>
      }>
      <View style={styles.head}>
        <Text variant="titleLg" accessibilityRole="header">
          {stage.name} reminder
        </Text>
        <Text variant="body" color="inkMuted">
          To {client.name}
          {contactLine ? ` · ${contactLine}` : ''}
        </Text>
        <Text variant="caption" color="inkSubtle">
          Check it, change any word, send.
        </Text>
      </View>

      <View style={[styles.box, { backgroundColor: c.surface, borderColor: c.line }]}>
        <Text variant="overline" color="inkMuted">
          Message
        </Text>
        <TextInput
          multiline
          value={body}
          onChangeText={setOverride}
          accessibilityLabel="Message"
          selectionColor={c.gold}
          cursorColor={c.gold}
          style={[type.bodyLg, styles.input, { color: c.ink }]}
        />
      </View>
      <View style={styles.row}>
        <Text variant="caption" color="inkSubtle" style={styles.flex}>
          {edited ? 'Edits apply to this send only.' : 'Filled from your template.'}
        </Text>
        {edited && (
          <Button
            label="Reset"
            variant="ghost"
            onPress={() => setOverride(null)}
          />
        )}
      </View>

      {hasDetails ? (
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: includeDetails }}
          onPress={() => setIncludeDetails((v) => !v)}
          style={[styles.toggle, { borderColor: c.line }]}>
          <Text variant="title" style={styles.flex}>
            Include payment details
          </Text>
          <Switch
            value={includeDetails}
            onValueChange={setIncludeDetails}
            trackColor={{ true: c.gold, false: c.outline }}
            thumbColor={c.surface}
            importantForAccessibility="no"
          />
        </Pressable>
      ) : (
        <Button
          label="Add your payment details"
          variant="ghost"
          onPress={() => router.push('/settings/profile')}
          style={styles.left}
        />
      )}
      {(p.channel === 'whatsapp' || p.channel === 'sms') && !client.phone && (
        <Text variant="caption" color="inkMuted">
          Save {client.name}’s number with the country code in their profile to open their chat directly.
        </Text>
      )}
      {p.channel === 'email' && !client.email && (
        <Text variant="caption" color="inkMuted">
          Save {client.name}’s email in their profile to open a ready email.
        </Text>
      )}

      <Button label="Copy message instead" variant="ghost" icon={<Icon name="copy" size={20} color={c.gold} />} onPress={copy} style={styles.left} />

      <Sheet visible={asking} onClose={() => answer(false)} title={`Did the ${stage.name.toLowerCase()} reminder go to ${client.name}?`}>
        <Text variant="body" color="inkMuted">
          Android can’t tell us if you pressed send, so we only log it when you say yes.
        </Text>
        <Button label="Yes, sent" onPress={() => answer(true)} />
        <Button label="Not yet" variant="ghost" onPress={() => answer(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  left: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  head: { gap: space[1], paddingTop: space[2] },
  box: { borderWidth: 1, borderRadius: radius.lg, padding: space[4], gap: space[2] },
  input: { minHeight: 200, textAlignVertical: 'top', padding: 0 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: -space[2] },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
