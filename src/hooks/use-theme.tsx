import { createContext, use, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import type { ThemePref } from '@/domain/types';
import { colors, type Colors, type ThemeName } from '@/theme';

interface ThemeValue {
  name: ThemeName;
  c: Colors;
}

const ThemeContext = createContext<ThemeValue>({ name: 'light', c: colors.light });

export function AppThemeProvider({ pref, children }: { pref: ThemePref | undefined; children: ReactNode }) {
  const system = useColorScheme();
  const name: ThemeName = pref === 'light' || pref === 'dark' ? pref : system === 'dark' ? 'dark' : 'light';
  const value = useMemo(() => ({ name, c: colors[name] }), [name]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeValue {
  return use(ThemeContext);
}
