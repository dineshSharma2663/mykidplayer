import { StyleSheet } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { topicStyle } from '../theme/topicStyle';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export function TopicChip({ topic, onPress, selected }: { topic: string; onPress: () => void; selected?: boolean }) {
  const t = useTheme();
  const s = topicStyle(topic, t.colors);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, { backgroundColor: selected ? s.color : `${s.color}22`, borderRadius: t.radius.pill }]}
    >
      <AppText variant="label" color={selected ? '#fff' : t.colors.text}>
        {s.emoji} {topic}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({ chip: { paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: 'center' } });
