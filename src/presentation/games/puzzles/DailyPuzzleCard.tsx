import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { gameById } from '@/domain/games/catalog';
import { dayNumber, hashString, puzzleOfTheDay } from '@/domain/games/puzzles/daily';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';

const FLOWERS = ['🌸', '🌻', '🌷', '🌼', '🌺', '🪻'];
const flowerFor = (day: string) => FLOWERS[hashString(day) % FLOWERS.length];

/** "YYYY-MM-DD" for n days before `day`. */
function daysBefore(day: string, n: number): string {
  return new Date((dayNumber(day) - n) * 86400000).toISOString().slice(0, 10);
}

/**
 * 🌱 Streak garden: the last 7 days as garden plots. A solved day grows a flower; other
 * days are plain soil, never wilted or sad. The count shows every flower ever grown.
 */
export function StreakGarden({ compact }: { compact?: boolean }) {
  const t = useTheme();
  const { daily } = useServices();
  const { solvedDays, today } = useStore(daily);
  const solved = new Set(solvedDays);
  const plots = Array.from({ length: 7 }, (_, i) => daysBefore(today, 6 - i));
  const size = compact ? 26 : 34;
  return (
    <View style={{ gap: 4 }} accessibilityLabel={`Your garden has ${solvedDays.length} flowers`}>
      <View style={styles.plots}>
        {plots.map((d) => (
          <View
            key={d}
            style={[
              styles.plot,
              { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2, borderColor: d === today ? t.colors.primary : 'transparent' },
            ]}
          >
            {solved.has(d) || d === today ? <Text style={{ fontSize: size * 0.8 }}>{solved.has(d) ? flowerFor(d) : '🌱'}</Text> : <View style={styles.soil} />}
          </View>
        ))}
      </View>
      <AppText variant="caption" muted>
        {solvedDays.length
          ? `🌼 ${solvedDays.length} ${solvedDays.length === 1 ? 'flower' : 'flowers'} in your garden`
          : '🌱 Solve a puzzle to grow your first flower!'}
      </AppText>
    </View>
  );
}

/** Card that opens today's puzzle. Same puzzle for everyone on the same day and level. */
export function DailyPuzzleCard() {
  const t = useTheme();
  const { daily } = useServices();
  const state = useStore(daily);
  const today = puzzleOfTheDay(state.today);
  const info = gameById(today.type);
  const done = state.solvedDays.includes(state.today);

  const open = () => {
    sfx.tap();
    voice.say(done ? 'You already solved today’s puzzle! Want to play it again?' : "It's puzzle time!");
    router.push('/game/daily');
  };

  return (
    <PressableScale
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Puzzle of the Day: ${info?.name}. ${done ? 'Solved today.' : ''}`}
      style={[styles.card, { borderRadius: t.radius.xl }]}
    >
      <LinearGradient colors={['#FFF6D6', '#FFE3F1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.row}>
        <Text style={styles.emoji}>{done ? '🏆' : info?.emoji}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading" style={{ color: '#3B2A6B' }}>
            Puzzle of the Day
          </AppText>
          <AppText style={{ color: '#5B4A8B' }}>{done ? 'Solved! Come back tomorrow 🌙' : `Today: ${info?.name}`}</AppText>
        </View>
      </View>
      <StreakGarden compact />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', padding: 14, gap: 10, borderWidth: 2, borderColor: '#F5C9E0' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { fontSize: 44, lineHeight: 52 },
  plots: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  soil: { width: '45%', height: '22%', borderRadius: 99, backgroundColor: '#E9D8C3' },
  plot: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 2 },
});
