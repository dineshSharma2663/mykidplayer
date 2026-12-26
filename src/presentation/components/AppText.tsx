import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';

const SIZES: Record<Variant, { fontSize: number; lineHeight: number; font: 'regular' | 'semibold' | 'bold' | 'heavy' }> = {
  display: { fontSize: 34, lineHeight: 40, font: 'heavy' },
  title: { fontSize: 26, lineHeight: 32, font: 'heavy' },
  heading: { fontSize: 20, lineHeight: 26, font: 'bold' },
  body: { fontSize: 16, lineHeight: 22, font: 'regular' },
  label: { fontSize: 15, lineHeight: 20, font: 'semibold' },
  caption: { fontSize: 13, lineHeight: 17, font: 'regular' },
};

export function AppText({
  variant = 'body',
  color,
  muted,
  center,
  style,
  ...rest
}: TextProps & { variant?: Variant; color?: string; muted?: boolean; center?: boolean }) {
  const t = useTheme();
  const s = SIZES[variant];
  const base: TextStyle = {
    fontFamily: t.fonts[s.font],
    fontSize: s.fontSize,
    lineHeight: s.lineHeight,
    color: color ?? (muted ? t.colors.textMuted : t.colors.text),
    textAlign: center ? 'center' : undefined,
  };
  return <Text {...rest} style={[base, style]} />;
}
