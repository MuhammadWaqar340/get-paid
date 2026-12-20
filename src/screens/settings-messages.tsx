import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChoiceChips } from '@/components/chips';
import { Icon } from '@/components/icons';
import { AppBar, Group, Row, Screen, SectionLabel } from '@/components/layout';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { TONE_INFO } from '@/domain/templates';
import type { Tone } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, size, space } from '@/theme';

export function SettingsMessages() {
  const store = useStore();
  const { settings } = store;
  const { c } = useTheme();
  const { firm, final, extra } = settings.ladder;

  const setLadder = (patch: Partial<typeof settings.ladder>) => {
    const next = { ...settings.ladder, ...patch };
    // Keep the stages in order: firm before final before the extra stage.
    next.firm = Math.max(1, Math.min(next.firm, 60));
    next.final = Math.max(next.firm + 1, Math.min(next.final, 90));
    if (next.extra != null) next.extra = Math.max(next.final + 1, Math.min(next.extra, 120));
    store.updateSettings({ ladder: next });
  };

  return (
    <Screen header={<AppBar title="Messages" />}>
      <SectionLabel>Tone</SectionLabel>
      <ChoiceChips<Tone>
        accessibilityLabel="Tone"
        value={settings.tone}
        onChange={(tone) => store.updateSettings({ tone })}
        options={(Object.keys(TONE_INFO) as Tone[]).map((t) => ({
          value: t,
          label: TONE_INFO[t].label,
        }))}
      />
      <Text variant="body" color="inkMuted">
        {TONE_INFO[settings.tone].blurb}. {TONE_INFO[settings.tone].sample}
      </Text>

      <SectionLabel>When each stage is ready</SectionLabel>
      <StageRow numeral="I" name="Friendly" value="On due date" />
      <Stepper numeral="II" name="Firm" days={firm} onChange={(d) => setLadder({ firm: d })} />
      <Stepper numeral="III" name="Final" days={final} onChange={(d) => setLadder({ final: d })} />
      {settings.proUnlocked &&
        (extra != null ? (
          <>
            <Stepper numeral="IV" name="Last word" days={extra} onChange={(d) => setLadder({ extra: d })} />
            <Pressable accessibilityRole="button" onPress={() => setLadder({ extra: null })}>
              <Text variant="label" color="accent">
                Remove the fourth stage
              </Text>
            </Pressable>
          </>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setLadder({ extra: final + 7 })}>
            <Text variant="label" color="accent">
              Add a fourth stage
            </Text>
          </Pressable>
        ))}

      <SectionLabel>Templates</SectionLabel>
      <Group>
        <Row
          title="Custom templates"
          value="Rewrite stages, add a fourth, sets per client"
          right={
            settings.proUnlocked ? undefined : (
              <View style={[styles.proTag, { backgroundColor: c.accentSoft }]}>
                <Icon name="pro" size={16} color={c.accent} />
                <Text variant="caption" color="accent">
                  Pro
                </Text>
              </View>
            )
          }
          onPress={() => router.push(settings.proUnlocked ? '/settings/templates' : '/pro')}
        />
        <Row title="Default templates" value="English, filled with client, amount and dates" />
      </Group>
    </Screen>
  );
}

function StageRow({ numeral, name, value }: { numeral: string; name: string; value: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.stage, { borderColor: c.line }]}>
      <Text variant="title" style={styles.flex}>
        {numeral} · {name}
      </Text>
      <Text variant="body" color="inkMuted">
        {value}
      </Text>
    </View>
  );
}

function Stepper({
  numeral,
  name,
  days,
  onChange,
}: {
  numeral: string;
  name: string;
  days: number;
  onChange: (d: number) => void;
}) {
  const { c } = useTheme();
  const btn = (label: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'More' : 'Fewer'} days for ${name}`}
      onPress={() => onChange(days + delta)}
      style={[styles.stepBtn, { borderColor: c.outline }]}>
      <Text variant="title">{label}</Text>
    </Pressable>
  );
  return (
    <View
      style={[styles.stage, { borderColor: c.line }]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${name} stage`}
      accessibilityValue={{ text: `${days} days late` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(days + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
      <Text variant="title" style={styles.flex}>
        {numeral} · {name}
      </Text>
      {btn('−', -1)}
      <Text variant="body" color="inkMuted" style={styles.days}>
        {days} days late
      </Text>
      {btn('+', 1)}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stepBtn: {
    width: size.touch - 4,
    height: size.touch - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  days: { minWidth: 92, textAlign: 'center' },
  proTag: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: space[2],
    paddingVertical: 2,
  },
});
