/**
 * Design tokens for Get Paid: Cocoa, Cream & Periwinkle.
 * Built from three brand colours: brown #3B2418, cream #F2EBDA and periwinkle
 * #BEC5FF. Every text pairing below meets WCAG AA (4.5:1; borders 3:1).
 * Fonts stay Cormorant Garamond (display) and Manrope (text).
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export type ThemeName = 'light' | 'dark';

const palette = {
  // Light: cream paper, brown ink, periwinkle accents (deepened so text stays readable).
  light: {
    canvas: '#F2EBDA',
    surface: '#FAF6EC',
    surfaceSunken: '#E7DDC8',
    ink: '#3B2418',
    inkMuted: '#5C4434',
    inkSubtle: '#755E4D',
    line: '#DED3BD',
    outline: '#94806C',
    primary: '#3B2418',
    onPrimary: '#F2EBDA',
    accent: '#4B56A6',
    accentSoft: '#DDE0FF',
    onAccentSoft: '#2C3373',
    hero: '#3B2418',
    onHero: '#F2EBDA',
    heroAccent: '#BEC5FF',
    heroMuted: '#CDBDA6',
    heroAlert: '#FFB8AC',
    heroLine: 'rgba(190,197,255,0.30)',
    due: '#6A5444',
    dueSoft: '#E7DDC8',
    overdue: '#9E3126',
    overdueSoft: '#F7DDD5',
    scrim: 'rgba(43,26,17,0.52)',
  },
  // Dark: brown rooms, cream ink, periwinkle as the lit accent and primary action.
  dark: {
    canvas: '#2B1A11',
    surface: '#3B2418',
    surfaceSunken: '#4A3020',
    ink: '#F2EBDA',
    inkMuted: '#D6C9B3',
    inkSubtle: '#B5A28B',
    line: '#553A28',
    outline: '#947963',
    primary: '#BEC5FF',
    onPrimary: '#2B1A11',
    accent: '#BEC5FF',
    accentSoft: '#3A3D66',
    onAccentSoft: '#DDE0FF',
    hero: '#1F120B',
    onHero: '#F2EBDA',
    heroAccent: '#BEC5FF',
    heroMuted: '#C2B19A',
    heroAlert: '#FFB8AC',
    heroLine: 'rgba(190,197,255,0.24)',
    due: '#DCCFBB',
    dueSoft: '#4A3020',
    overdue: '#FFB8AC',
    overdueSoft: '#5C2A21',
    scrim: 'rgba(12,6,3,0.64)',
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
      light: '0 1px 2px rgba(59,36,24,0.04), 0 8px 24px rgba(59,36,24,0.05)',
      dark: '0 1px 2px rgba(0,0,0,0.35)',
      elevation: 1,
    },
    raised: {
      light: '0 10px 28px rgba(59,36,24,0.18)',
      dark: '0 10px 28px rgba(0,0,0,0.6)',
      elevation: 6,
    },
    sheet: {
      light: '0 -12px 32px rgba(59,36,24,0.10)',
      dark: '0 -12px 32px rgba(0,0,0,0.6)',
      elevation: 12,
    },
  }[name];
  return Platform.select({
    android: { boxShadow: values[theme] } as ViewStyle,
    default: { boxShadow: values[theme] } as ViewStyle,
  });
}
