import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { AppBar, Screen } from '@/components/layout';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { getProPrice, PRO_PRICE_PLACEHOLDER, purchasePro, restorePro } from '@/data/billing';
import { isTester } from '@/data/repo';
import { useStore } from '@/data/store';
import { FREE_ACTIVE_CLIENT_LIMIT } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { space } from '@/theme';

/** The one-time Pro unlock. Shown when the free client limit is reached, or from Settings. */
export default function Pro() {
  const store = useStore();
  const { c } = useTheme();
  const snack = useSnackbar();
  const { reason, client } = useLocalSearchParams<{ reason?: string; client?: string }>();
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | 'test' | null>(null);
  // Test accounts are listed on the server; only they see the test switch.
  const [tester, setTester] = useState(false);
  const unlocked = store.settings.proUnlocked;

  useEffect(() => {
    getProPrice().then(setPrice);
    let live = true;
    isTester()
      .then((yes) => live && setTester(yes))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const points: { icon: IconName; title: string; body: string }[] = [
    {
      icon: 'clients',
      title: 'Unlimited clients',
      body: client ? `Add ${client} and everyone after.` : 'Chase every client, not just three.',
    },
    { icon: 'edit', title: 'Your own templates', body: 'Rewrite any stage, add a fourth, and keep sets per client.' },
    { icon: 'paid', title: 'Client history', body: 'See who pays late, and by how much.' },
  ];

  // Pro is set on the server (a purchase check), so reload to pick it up.
  const unlock = async () => {
    await store.reload();
  };

  // Tester accounts only; the server refuses everyone else.
  const testSwitch = async (on: boolean) => {
    setBusy('test');
    try {
      await store.setTestPro(on);
      snack(on ? 'Pro is on for testing' : 'Back on the free plan');
    } catch {
      // The store already shows the error as a snackbar.
    } finally {
      setBusy(null);
    }
  };

  const buy = async () => {
    setBusy('buy');
    const res = await purchasePro();
    setBusy(null);
    if (res.ok) await unlock();
    else if (res.reason !== 'cancelled') snack(res.message);
  };

  const restore = async () => {
    setBusy('restore');
    const res = await restorePro();
    setBusy(null);
    if (res.ok) await unlock();
    else snack(res.message);
  };

  if (unlocked) {
    return (
      <Screen header={<AppBar />} footer={<Button label="Done" onPress={() => router.back()} />}>
        <View style={[styles.seal, { backgroundColor: c.accentSoft }]}>
          <Icon name="pro" size={36} color={c.accent} />
        </View>
        <Text variant="display" accessibilityRole="header">
          Welcome to Pro
        </Text>
        <Text variant="bodyLg" color="inkMuted">
          Unlimited clients, your own templates and client history are unlocked on your account, on any phone you sign
          in to.
        </Text>
        {client ? (
          <Button
            label={`Add ${client}`}
            variant="outline"
            onPress={() => router.replace({ pathname: '/add', params: { client } })}
          />
        ) : null}
        {tester && (
          <Button
            label="Test lock (back to free)"
            variant="ghost"
            onPress={() => testSwitch(false)}
            loading={busy === 'test'}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      header={<AppBar />}
      footer={
        <>
          <Text variant="caption" color="inkMuted" style={styles.center}>
            Pay once · no subscription
          </Text>
          <Button label={`Unlock Pro${price ? ` · ${price}` : ''}`} onPress={buy} loading={busy === 'buy'} />
          <Button label="Restore purchase" variant="ghost" onPress={restore} loading={busy === 'restore'} />
          {tester && (
            <Button
              label="Test unlock (test accounts only)"
              variant="ghost"
              onPress={() => testSwitch(true)}
              loading={busy === 'test'}
            />
          )}
        </>
      }>
      <View style={styles.tag}>
        <Icon name="pro" size={20} color={c.accent} />
        <Text variant="overline" color="accent">
          Get Paid Pro
        </Text>
      </View>
      <Text variant="display" accessibilityRole="header">
        Chase every client, not just {FREE_ACTIVE_CLIENT_LIMIT}.
      </Text>
      {reason === 'limit' && (
        <Text variant="bodyLg" color="inkMuted">
          You’ve reached {FREE_ACTIVE_CLIENT_LIMIT} active clients. Pro removes the limit, once and for good.
        </Text>
      )}
      <View style={[styles.rule, { backgroundColor: c.accent }]} />
      {points.map((p) => (
        <View key={p.title} style={styles.point}>
          <Icon name={p.icon} color={c.accent} />
          <View style={styles.flex}>
            <Text variant="title">{p.title}</Text>
            <Text variant="body" color="inkMuted">
              {p.body}
            </Text>
          </View>
        </View>
      ))}
      {!price && (
        <Text variant="caption" color="inkSubtle">
          {PRO_PRICE_PLACEHOLDER}, shown by Google Play.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  rule: { width: 48, height: 1 },
  point: { flexDirection: 'row', gap: space[4], paddingVertical: space[1] },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginTop: space[8] },
});
