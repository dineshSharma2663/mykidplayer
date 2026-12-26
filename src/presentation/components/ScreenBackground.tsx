import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

export function ScreenBackground({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.fill, { backgroundColor: t.colors.background }]}>
      <LinearGradient colors={t.colors.wash as [string, string]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
