import { router } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { voice } from '@/platform/voice';
import { AppText } from '../../components/AppText';
import { IconButton } from '../../components/IconButton';
import { ScreenBackground } from '../../components/ScreenBackground';
import { useTheme } from '../../theme/ThemeProvider';
import { useGameTime } from './useGameTime';

export const goBackToPlay = () => (router.canGoBack() ? router.back() : router.replace('/play'));

/**
 * Common frame for every game: big back button, title, 🔊 to hear the instruction
 * again, level dots, and an optional slot on the right. Speaks the instruction when it
 * changes, counts game time toward the daily limit, and hosts the celebration overlay.
 */
export function GameShell({
  title,
  instruction,
  level,
  onBack = goBackToPlay,
  right,
  subtitle,
  overlay,
  children,
}: {
  title: string;
  /** Spoken when shown and when 🔊 is tapped. */
  instruction?: string;
  /** Current level (0-based) and total, shown as dots. */
  level?: { index: number; total: number };
  onBack?: () => void;
  right?: ReactNode;
  /** Shown under the title (instead of level dots), e.g. level chips. */
  subtitle?: ReactNode;
  /** Shown on top of the game (e.g. the celebration). */
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  useGameTime();

  useEffect(() => {
    if (instruction) voice.say(instruction);
  }, [instruction]);
  useEffect(() => () => voice.stop(), []);

  return (
    <ScreenBackground>
      <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
        <IconButton name="arrow-back" label="Back" onPress={onBack} size={52} background={t.colors.surface} />
        <View style={styles.titleBox}>
          <AppText variant="heading" numberOfLines={1}>
            {title}
          </AppText>
          {subtitle ?? (level && level.total > 1 ? <LevelDots index={level.index} total={level.total} /> : null)}
        </View>
        {right}
        {instruction ? (
          <IconButton name="volume-high" label="Say it again" onPress={() => voice.say(instruction)} size={52} color={t.colors.primary} />
        ) : null}
      </View>
      <View style={[styles.body, { paddingBottom: insets.bottom + 8 }]}>{children}</View>
      {overlay}
    </ScreenBackground>
  );
}

function LevelDots({ index, total }: { index: number; total: number }) {
  const t = useTheme();
  // Long games (A–Z) show a short "4 / 26" instead of 26 dots.
  if (total > 12)
    return (
      <AppText variant="caption" muted>
        {index + 1} / {total}
      </AppText>
    );
  return (
    <View style={styles.dots} accessibilityLabel={`Level ${index + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            { backgroundColor: i < index ? t.colors.accents[3] : i === index ? t.colors.primary : t.colors.border },
            i === index && styles.dotNow,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 8 },
  titleBox: { flex: 1, gap: 4 },
  body: { flex: 1 },
  dots: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotNow: { width: 18 },
});
