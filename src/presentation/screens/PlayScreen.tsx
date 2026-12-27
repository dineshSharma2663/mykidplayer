import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import { GAMES, type GameInfo, GROUPS } from '@/domain/games/catalog';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { RainbowTitle } from '../components/RainbowTitle';
import { ScreenBackground } from '../components/ScreenBackground';
import { DailyPuzzleCard } from '../games/puzzles/DailyPuzzleCard';
import { TouchOnlyNotice } from '../games/shell/TouchOnlyNotice';
import { useCanPlayGames } from '../hooks/useIsTouchDevice';
import { useMotion } from '../hooks/useMotion';
import { useResponsive } from '../hooks/useResponsive';
import { useStore } from '../hooks/useStore';
import { FloatingObjects } from '../motion/FloatingObjects';
import { useTheme } from '../theme/ThemeProvider';

const HERO = 190;

/** The Play tab: big game cards grouped by kind, each with the stars earned. Phones and tablets only. */
export function PlayScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const canPlay = useCanPlayGames();
  const motion = useMotion();
  const { gameProgress } = useServices();
  useStore(gameProgress); // re-render when stars change
  const { contentWidth, columns, gutter, isPhone } = useResponsive();

  if (!canPlay) return <TouchOnlyNotice />;

  const gap = 14;
  const cols = isPhone ? 2 : Math.min(columns, 4);
  const cardW = (contentWidth - gutter * 2 - gap * (cols - 1)) / cols;

  const open = (g: GameInfo) => {
    sfx.tap();
    voice.say(g.name);
    router.push(`/game/${g.id}`);
  };

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: HERO + insets.top, overflow: 'hidden' }}>
          <LinearGradient
            colors={t.colors.hero as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <FloatingObjects running={motion.running} enabled={motion.enabled} />
          <View style={[styles.heroText, { paddingTop: insets.top + 24 }]}>
            <View style={[styles.bubble, { backgroundColor: t.dark ? 'rgba(20,16,40,0.55)' : 'rgba(255,255,255,0.82)', borderRadius: t.radius.xl }]}>
              <RainbowTitle text="Let's Play!" size={isPhone ? 32 : 40} />
              <AppText muted>Draw, trace and count with your finger</AppText>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: gutter, gap: 18, paddingTop: 18, width: contentWidth, alignSelf: 'center' }}>
          {GROUPS.map((group) => {
            const games = GAMES.filter((g) => g.group === group.id);
            if (!games.length) return null;
            return (
              <View key={group.id} style={{ gap: 10 }}>
                <AppText variant="heading">
                  {group.emoji} {group.title}
                </AppText>
                {group.id === 'think' ? <DailyPuzzleCard /> : null}
                <View style={[styles.grid, { gap }]}>
                  {games.map((g, i) => (
                    <GameCard key={g.id} game={g} width={cardW} index={i + group.id.length} stars={gameProgress.stars(g.id)} onPress={() => open(g)} />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}

function GameCard({ game, width, index, stars, onPress }: { game: GameInfo; width: number; index: number; stars: number; onPress: () => void }) {
  const t = useTheme();
  const color = t.colors.accents[index % t.colors.accents.length];
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${game.name}. ${stars} stars`}
      style={[styles.card, { width, borderRadius: t.radius.xl, shadowColor: color }]}
    >
      <LinearGradient colors={[`${color}`, `${color}CC`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.gloss} />
      <Text style={styles.emoji}>{game.emoji}</Text>
      <Text style={[styles.name, { fontFamily: t.fonts.heavy }]} numberOfLines={2}>
        {game.name}
      </Text>
      <View style={styles.stars}>
        <Text style={[styles.starText, { fontFamily: t.fonts.bold }]}>
          ⭐ {stars} / {game.totalStars}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  heroText: { paddingHorizontal: 20 },
  bubble: { alignSelf: 'flex-start', paddingHorizontal: 18, paddingVertical: 12, gap: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: {
    aspectRatio: 0.95,
    overflow: 'hidden',
    padding: 14,
    justifyContent: 'space-between',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  gloss: { position: 'absolute', top: -40, right: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.18)' },
  emoji: { fontSize: 54, lineHeight: 64 },
  name: { color: '#fff', fontSize: 20, lineHeight: 24, textShadowColor: 'rgba(0,0,0,0.2)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  stars: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  starText: { fontSize: 13, color: '#3B2A6B' },
});
