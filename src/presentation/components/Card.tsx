import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export function Card({ title, emoji, children, style }: { title?: string; emoji?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.colors.surface, borderRadius: t.radius.lg, borderColor: t.colors.border }, style]}>
      {title ? (
        <AppText variant="heading" style={styles.title}>
          {emoji ? `${emoji}  ` : ''}
          {title}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, borderWidth: 1, gap: 12 },
  title: { marginBottom: 2 },
});
