import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { useStore } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';
import { radius, space } from '@/theme';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Board', icon: 'board' },
  { name: 'clients', label: 'Clients', icon: 'clients' },
  { name: 'settings', label: 'Settings', icon: 'settings' },
];

export default function TabsLayout() {
  const { settings } = useStore();
  if (!settings.onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}

interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}

function TabBar({ state, navigateToTab }: TabBarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: insets.bottom + space[2] }]}>
      {state.routes.map((route, i) => {
        const tab = TABS.find((t) => t.name === route.name);
        if (!tab) return null;
        const focused = state.index === i;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            onPress={() => {
              if (!focused) navigateToTab(route.key);
            }}
            style={styles.item}>
            <View style={[styles.pill, focused && { backgroundColor: c.goldSoft }]}>
              <Icon name={tab.icon} color={focused ? c.gold : c.inkMuted} />
            </View>
            <Text variant="caption" color={focused ? 'ink' : 'inkMuted'} style={focused && styles.bold}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space[2] },
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 56, justifyContent: 'center' },
  pill: { paddingHorizontal: space[5], paddingVertical: 4, borderRadius: radius.full },
  bold: { fontFamily: 'Manrope_700Bold' },
});
