import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Kind = 'primary' | 'soft' | 'ghost' | 'danger';

export function AppButton({
  label,
  onPress,
  icon,
  kind = 'primary',
  color,
  disabled,
  loading,
  compact,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  kind?: Kind;
  color?: string;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
}) {
  const t = useTheme();
  const main = color ?? (kind === 'danger' ? t.colors.danger : t.colors.primary);
  const bg = kind === 'primary' || kind === 'danger' ? main : kind === 'soft' ? `${main}22` : 'transparent';
  const fg = kind === 'primary' || kind === 'danger' ? t.colors.onPrimary : main;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.btn,
        { backgroundColor: bg, borderRadius: t.radius.pill, opacity: disabled ? 0.5 : 1 },
        compact && styles.compact,
        kind === 'ghost' && { borderWidth: 2, borderColor: `${main}55` },
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={compact ? 18 : 20} color={fg} /> : null}
        <AppText variant="label" color={fg}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, paddingHorizontal: 22, justifyContent: 'center' },
  compact: { minHeight: 42, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
