/**
 * Noir & Champagne — design tokens for Get Paid.
 * Mirrors project/tokens.json in the design system one-to-one. Change a value
 * there first, then here, so the two stay in step.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export type ThemeName = 'light' | 'dark';

const palette = {
  light: {
    canvas: '#F6F3EE',
    surface: '#FDFBF8',
    surfaceSunken: '#EEEAE3',
    ink: '#141210',
    inkMuted: '#4D4741',
    inkSubtle: '#686158',
    line: '#E4DED4',
    outline: '#8C8479',
    primary: '#141210',
    onPrimary: '#F6F3EE',
    gold: '#7A5C2B',
    goldSoft: '#F2EADB',
    onGoldSoft: '#4A3615',
    hero: '#141210',
    onHero: '#F6F3EE',
    heroGold: '#D8BC8A',
    heroMuted: '#B5AC9F',
    heroAlert: '#F0A1A8',
    heroLine: 'rgba(216,188,138,0.28)',
    due: '#5C554B',
    dueSoft: '#ECE7DF',
    overdue: '#8E2433',
    overdueSoft: '#F6E5E5',
    scrim: 'rgba(13,12,11,0.52)',
  },
  dark: {
    canvas: '#0D0C0B',
    surface: '#171513',
    surfaceSunken: '#211E1B',
    ink: '#F4EFE7',
    inkMuted: '#BDB4A8',
    inkSubtle: '#968D82',
    line: '#2C2824',
    outline: '#776F65',
    primary: '#D8BC8A',
    onPrimary: '#1A1408',
    gold: '#D8BC8A',
    goldSoft: '#2E2516',
    onGoldSoft: '#EEDDBE',
    hero: '#1D1A16',
    onHero: '#F4EFE7',
    heroGold: '#D8BC8A',
    heroMuted: '#A89F93',
    heroAlert: '#F0A1A8',
    heroLine: 'rgba(216,188,138,0.28)',
    due: '#D3C9BC',
    dueSoft: '#26221E',
    overdue: '#F0A1A8',
    overdueSoft: '#3D1A1F',
    scrim: 'rgba(0,0,0,0.64)',
  },
} as const;

export type Colors = { [K in keyof (typeof palette)['light']]: string };

export const colors: Record<ThemeName, Colors> = palette;

/** Font family names as registered with expo-font (one file per weight). */
export const fonts = {
  display: 'CormorantGaramond_600SemiBold',
  sans: 'Manrope_400Regular',
  sansMedium: 'Manrope_500Medium',
  sansSemiBold: 'Manrope_600SemiBold',
  sansBold: 'Manrope_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -0.5 },
  headline: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.3 },
  titleLg: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30 },
  amountXl: { fontFamily: fonts.display, fontSize: 48, lineHeight: 52, fontVariant: ['lining-nums'] },
  title: { fontFamily: fonts.sansSemiBold, fontSize: 16, lineHeight: 22 },
  amount: { fontFamily: fonts.sansSemiBold, fontSize: 17, lineHeight: 24, fontVariant: ['tabular-nums'] },
  bodyLg: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21 },
  label: { fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0.2 },
  overline: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  caption: { fontFamily: fonts.sansMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
} satisfies Record<string, TextStyle>;

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  12: 48,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 18,
  xl: 28,
  full: 9999,
} as const;

export const size = {
  touch: 48,
  icon: 24,
  iconSm: 20,
  avatar: 40,
} as const;

/** Motion durations in ms. Skip motion when the system asks for reduced motion. */
export const motion = {
  press: 150,
  enter: 250,
  sheet: 400,
} as const;

/**
 * React Native can't read CSS box-shadow strings on every Android version, so
 * each shadow token is expressed as boxShadow (new architecture) with an
 * elevation fallback.
 */
export function shadow(name: 'card' | 'raised' | 'sheet', theme: ThemeName): ViewStyle {
  const values = {
    card: {
      light: '0 1px 2px rgba(20,18,16,0.04), 0 8px 24px rgba(20,18,16,0.05)',
      dark: '0 1px 2px rgba(0,0,0,0.5)',
      elevation: 1,
    },
    raised: {
      light: '0 10px 28px rgba(20,18,16,0.18)',
      dark: '0 10px 28px rgba(0,0,0,0.6)',
      elevation: 6,
    },
    sheet: {
      light: '0 -12px 32px rgba(20,18,16,0.10)',
      dark: '0 -12px 32px rgba(0,0,0,0.6)',
      elevation: 12,
    },
  }[name];
  return Platform.select({
    android: { boxShadow: values[theme] } as ViewStyle,
    default: { boxShadow: values[theme] } as ViewStyle,
  });
}
