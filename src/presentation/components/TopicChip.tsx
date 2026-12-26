import { StyleSheet } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { shortTopicName, topicStyle } from '../theme/topicStyle';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export function TopicChip({
  topic,
  onPress,
  selected,
  compact,
}: {
  topic: string;
  onPress: () => void;
  selected?: boolean;
  /** Smaller chip, for fitting many on a phone screen. */
  compact?: boolean;
}) {
  const t = useTheme();
  const s = topicStyle(topic, t.colors);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={topic}
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        compact && styles.compact,
        { backgroundColor: selected ? s.color : `${s.color}22`, borderRadius: t.radius.pill },
      ]}
    >
      <AppText
        variant={compact ? 'caption' : 'label'}
        color={selected ? '#fff' : t.colors.text}
        style={compact ? { fontFamily: t.fonts.semibold } : undefined}
      >
        {s.emoji} {compact ? shortTopicName(topic) : topic}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: 'center' },
  compact: { paddingHorizontal: 10, paddingVertical: 5, minHeight: 32 },
});
