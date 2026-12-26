import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { PressableScale } from './PressableScale';

export function IconButton({
  name,
  onPress,
  label,
  size = 48,
  color,
  background,
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
  size?: number;
  color?: string;
  background?: string;
}) {
  const t = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      scaleTo={0.88}
      style={[styles.btn, { width: size, height: size, borderRadius: size / 2, backgroundColor: background ?? t.colors.surface }]}
    >
      <Ionicons name={name} size={size * 0.5} color={color ?? t.colors.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({ btn: { alignItems: 'center', justifyContent: 'center' } });
