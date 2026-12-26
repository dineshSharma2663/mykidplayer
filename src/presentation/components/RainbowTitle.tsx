import { Text } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

/** Each letter in the next accent colour. */
export function RainbowTitle({ text, size = 34 }: { text: string; size?: number }) {
  const t = useTheme();
  let i = 0;
  return (
    <Text accessibilityRole="header" style={{ fontFamily: t.fonts.heavy, fontSize: size, lineHeight: size * 1.2 }}>
      {[...text].map((ch, k) => (
        <Text key={k} style={{ color: ch === ' ' ? undefined : t.colors.accents[i++ % t.colors.accents.length] }}>
          {ch}
        </Text>
      ))}
    </Text>
  );
}
