import { Text as RNText, type TextProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { type, type Colors } from '@/theme';

export type TextVariant = keyof typeof type;

interface Props extends TextProps {
  variant?: TextVariant;
  color?: keyof Colors;
}

/** Text in the design's type scale. Defaults to body, in ink. */
export function Text({ variant = 'body', color = 'ink', style, ...rest }: Props) {
  const { c } = useTheme();
  return <RNText {...rest} style={[type[variant], { color: c[color] }, style]} />;
}
