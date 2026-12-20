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
      style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: insets.bottom }]}>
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
            <Icon name={tab.icon} color={focused ? c.ink : c.inkSubtle} />
            <Text variant="caption" color={focused ? 'ink' : 'inkSubtle'} style={styles.label}>
              {tab.label}
            </Text>
            <View style={[styles.dot, { backgroundColor: focused ? c.accent : 'transparent' }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  item: { flex: 1, alignItems: 'center', gap: 4, height: 72, justifyContent: 'center', paddingTop: space[2] },
  label: { fontFamily: 'Manrope_600SemiBold', fontSize: 11, letterSpacing: 0.4 },
  dot: { width: 4, height: 4, borderRadius: radius.full },
});
