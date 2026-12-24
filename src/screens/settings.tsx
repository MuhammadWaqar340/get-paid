import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ChoiceChips } from '@/components/chips';
import { Icon } from '@/components/icons';
import { Card, Group, Row, Screen, SectionLabel } from '@/components/layout';
import { MadeBy } from '@/components/made-by';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useAuth } from '@/data/auth';
import { useStore } from '@/data/store';
import { activeClientIds } from '@/domain/history';
import { TONE_INFO } from '@/domain/templates';
import { FREE_ACTIVE_CLIENT_LIMIT, type ThemePref } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { SITE_HOST, SITE_PAGES, SUPPORT_EMAIL, supportMailto } from '@/lib/site';
import { radius, space } from '@/theme';

export function SettingsScreen() {
  const store = useStore();
  const { session } = useAuth();
  const { settings } = store;
  const { c } = useTheme();
  const snack = useSnackbar();
  const active = activeClientIds(store.payments).size;
  const time = `${settings.reminderHour}:${String(settings.reminderMinute).padStart(2, '0')}`;

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="headline" accessibilityRole="header">
          Settings
        </Text>
      </View>

      <Card style={[styles.pro, { backgroundColor: c.hero, borderColor: c.hero }]}>
        <Icon name="pro" color={c.heroAccent} />
        <View style={styles.flex}>
          <Text variant="title" color="onHero">
            Get Paid Pro
          </Text>
          <Text variant="caption" color="heroMuted">
            {settings.proUnlocked
              ? 'Unlocked on your account. Thank you.'
              : `Free plan · ${active} of ${FREE_ACTIVE_CLIENT_LIMIT} clients`}
          </Text>
        </View>
        {!settings.proUnlocked && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/pro')}
            style={({ pressed }) => [styles.unlock, { borderColor: c.heroAccent }, pressed && { opacity: 0.8 }]}>
            <Text variant="label" color="heroAccent">
              Unlock
            </Text>
          </Pressable>
        )}
      </Card>

      <Group>
        <Row
          icon={<Icon name="user" color={c.accent} />}
          title="Profile and payment details"
          value={
            settings.name
              ? `${settings.name}${settings.signOff ? ` · signs as ${settings.signOff}` : ''}`
              : 'Add your name'
          }
          onPress={() => router.push('/settings/profile')}
        />
        <Row
          icon={<Icon name="send" color={c.accent} />}
          title="Messages and timing"
          value={`${TONE_INFO[settings.tone].label} tone · firm at ${settings.ladder.firm} days, final at ${settings.ladder.final}`}
          onPress={() => router.push('/settings/messages')}
        />
        <Row
          icon={<Icon name="bell" color={c.accent} />}
          title="Reminders"
          value={settings.dailyDigest ? `Daily summary at ${time}` : `Notes at ${time}`}
          onPress={() => router.push('/settings/reminders')}
        />
      </Group>

      <SectionLabel>Theme</SectionLabel>
      <ChoiceChips<ThemePref>
        accessibilityLabel="Theme"
        value={settings.theme}
        onChange={(theme) => store.updateSettings({ theme })}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />

      <Group>
        <Row
          icon={<Icon name="account" color={c.accent} />}
          title="Account"
          value={session?.user.email ?? ''}
          onPress={() => router.push('/settings/account')}
        />
        <Row
          icon={<Icon name="privacy" color={c.accent} />}
          title="Privacy"
          value="Private to your account"
          onPress={() => router.push('/settings/privacy')}
        />
      </Group>

      <SectionLabel>Help and support</SectionLabel>
      <Group>
        <Row
          icon={<Icon name="help" color={c.accent} />}
          title="Help and questions"
          onPress={() => openPage(SITE_PAGES.help)}
        />
        <Row
          icon={<Icon name="email" color={c.accent} />}
          title="Email support"
          value={SUPPORT_EMAIL}
          onPress={() =>
            Linking.openURL(
              supportMailto(`Get Paid ${Constants.expoConfig?.version ?? ''} · ${Platform.OS} ${Platform.Version}`),
            ).catch(() => snack(`No email app found. Write to ${SUPPORT_EMAIL}`))
          }
        />
        <Row
          icon={<Icon name="web" color={c.accent} />}
          title="Get Paid website"
          value={SITE_HOST}
          onPress={() => openPage(SITE_PAGES.home)}
        />
        <Row
          icon={<Icon name="privacy" color={c.accent} />}
          title="Privacy policy"
          onPress={() => openPage(SITE_PAGES.privacy)}
        />
        <Row
          icon={<Icon name="terms" color={c.accent} />}
          title="Terms of use"
          onPress={() => openPage(SITE_PAGES.terms)}
        />
        <Row
          icon={<Icon name="delete" color={c.accent} />}
          title="Delete my data"
          value="How deleting your account works"
          onPress={() => openPage(SITE_PAGES.deleteData)}
        />
      </Group>

      <MadeBy />
    </Screen>
  );
}

/** Opens a page of the Get Paid website in the phone's browser. */
function openPage(url: string) {
  Linking.openURL(url).catch(() => {});
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingTop: space[4] },
  pro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[5],
  },
  unlock: {
    minHeight: 40,
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
