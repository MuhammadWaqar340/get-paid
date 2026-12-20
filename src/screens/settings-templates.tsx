import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/chips';
import { TextField } from '@/components/fields';
import { AppBar, Card, Group, Row, Screen, SectionLabel } from '@/components/layout';
import { useSnackbar } from '@/components/snackbar';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { addDays, today } from '@/domain/dates';
import { toMinor } from '@/domain/money';
import { defaultTemplate, fillTemplate, PLACEHOLDERS } from '@/domain/templates';
import type { StageKey } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { radius, space, type } from '@/theme';

/** Pro: template sets, each with its own wording per stage, assignable per client. */
export function SettingsTemplates() {
  const store = useStore();
  const [editing, setEditing] = useState<number | 'new' | null>(null);

  if (!store.settings.proUnlocked) {
    return (
      <Screen header={<AppBar title="Templates" />}>
        <Text variant="titleLg">Custom templates are part of Pro</Text>
        <Button label="See Pro" onPress={() => router.replace('/pro')} />
      </Screen>
    );
  }

  if (editing != null) {
    return <TemplateEditor setId={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />;
  }

  return (
    <Screen header={<AppBar title="Templates" />}>
      <Text variant="titleLg" accessibilityRole="header">
        Template sets
      </Text>
      <Text variant="body" color="inkMuted">
        Write your own wording for each stage, then choose a set for a client on their profile. Clients without a set
        use the default templates in your tone.
      </Text>
      {store.templates.length > 0 && (
        <Group>
          {store.templates.map((t) => {
            const users = store.clients.filter((c) => c.templateSetId === t.id).length;
            return (
              <Row
                key={t.id}
                title={t.name}
                value={users ? `Used for ${users} ${users === 1 ? 'client' : 'clients'}` : 'Not used yet'}
                onPress={() => setEditing(t.id)}
              />
            );
          })}
        </Group>
      )}
      <Button label="New template set" variant="outline" onPress={() => setEditing('new')} />
    </Screen>
  );
}

function TemplateEditor({ setId, onDone }: { setId: number | null; onDone: () => void }) {
  const store = useStore();
  const { settings } = store;
  const { c } = useTheme();
  const snack = useSnackbar();
  const existing = setId != null ? store.templateSetById(setId) : undefined;
  const stages = store.ladder;
  const [name, setName] = useState(existing?.name ?? 'Regular clients');
  const [stage, setStage] = useState<StageKey>(stages[0].key);
  const [bodies, setBodies] = useState<Partial<Record<StageKey, string>>>(() =>
    Object.fromEntries(stages.map((s) => [s.key, existing?.bodies[s.key] ?? defaultTemplate(settings.tone, s.key)])),
  );
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const body = bodies[stage] ?? '';

  const insert = (token: string) => {
    const next = body.slice(0, selection.start) + token + body.slice(selection.end);
    setBodies((b) => ({ ...b, [stage]: next }));
    const pos = selection.start + token.length;
    setSelection({ start: pos, end: pos });
  };

  const preview = useMemo(() => {
    const stageInfo = stages.find((s) => s.key === stage)!;
    return fillTemplate(body, {
      client: 'Northwind Labs',
      amountMinor: toMinor(1200, settings.defaultCurrency),
      currency: settings.defaultCurrency,
      dueDate: addDays(today(), -stageInfo.offsetDays),
      daysLate: stageInfo.offsetDays,
      note: 'the landing page',
      paymentDetails: settings.includePaymentDetails ? settings.paymentDetails || '[your payment details]' : null,
      signOff: settings.signOff || settings.name || 'Your name',
    });
  }, [body, stage, stages, settings]);

  const save = async () => {
    if (!name.trim()) return snack('Give the set a name');
    await store.saveTemplateSet({ id: setId, name: name.trim(), bodies });
    snack('Templates saved');
    onDone();
  };

  return (
    <Screen
      header={
        <AppBar title="Edit template" onBack={onDone} right={<Button label="Save" variant="ghost" onPress={save} />} />
      }>
      <TextField label="Set name" value={name} onChangeText={setName} />
      <ChoiceChips<StageKey>
        scroll
        accessibilityLabel="Stage"
        value={stage}
        onChange={setStage}
        options={stages.map((s) => ({
          value: s.key,
          label: `${s.numeral} · ${s.name}`,
        }))}
      />
      <View style={[styles.box, { borderColor: c.outline, backgroundColor: c.surface }]}>
        <Text variant="overline" color="inkMuted">
          Message
        </Text>
        <TextInput
          multiline
          value={body}
          onChangeText={(t) => setBodies((b) => ({ ...b, [stage]: t }))}
          selection={selection}
          onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
          accessibilityLabel="Template message"
          selectionColor={c.accent}
          style={[type.bodyLg, styles.input, { color: c.ink }]}
        />
      </View>
      <Text variant="overline" color="inkMuted">
        Tap to insert
      </Text>
      <View style={styles.tokens}>
        {PLACEHOLDERS.map((p) => (
          <Pressable
            key={p}
            accessibilityRole="button"
            accessibilityLabel={`Insert ${p}`}
            onPress={() => insert(p)}
            style={[styles.token, { borderColor: c.outline }]}>
            <Text variant="label" color="accent">
              {p}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text variant="caption" color="inkSubtle">
        Wrap text in curly brackets to drop it when a value is empty, for example {'{ for [what it’s for]}'}.
      </Text>
      <Button
        label="Reset this stage to the default"
        variant="ghost"
        onPress={() =>
          setBodies((b) => ({
            ...b,
            [stage]: defaultTemplate(settings.tone, stage),
          }))
        }
        style={styles.left}
      />
      <SectionLabel>Preview</SectionLabel>
      <Card>
        <Text variant="body">{preview}</Text>
      </Card>
      {setId != null && (
        <Button
          label="Delete this set"
          variant="danger"
          onPress={async () => {
            await store.deleteTemplateSet(setId);
            snack('Template set deleted');
            onDone();
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  left: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  box: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space[4],
    gap: space[2],
  },
  input: { minHeight: 180, textAlignVertical: 'top', padding: 0 },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  token: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space[3],
    minHeight: 40,
    justifyContent: 'center',
  },
});
