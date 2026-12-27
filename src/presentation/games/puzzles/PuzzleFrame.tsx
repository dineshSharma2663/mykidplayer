import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { gameById, type PuzzleType } from '@/domain/games/catalog';
import type { Level } from '@/domain/games/puzzles/rng';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Celebrate } from '../shell/Celebrate';
import { GameShell, goBackToPlay } from '../shell/GameShell';

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/**
 * State shared by every brain puzzle: level (auto up/down, or picked), the puzzle seed,
 * hint taps (1st = voice, 2nd = glow, 3rd+ = "Show me" fills one step), solved state.
 * With `daily`, it is the Puzzle of the Day: the level is fixed when it opens and the
 * seed comes from the date.
 */
export function usePuzzleSession(type: PuzzleType, daily?: DailyPuzzle) {
  const { puzzles, gameProgress, daily: dailyService } = useServices();
  const progress = useStore(puzzles);
  const current = progress.byType[type]?.level ?? 1;
  const [dailyLevel] = useState(current);
  const level = daily ? dailyLevel : current;
  const [randomSeed, setSeed] = useState(newSeed);
  const seed = daily ? daily.seed(level) : randomSeed;
  const [round, setRound] = useState(0); // bumps on "start again" so boards reset
  const [hints, setHints] = useState(0);
  const [showMe, setShowMe] = useState(0);
  const [solved, setSolved] = useState<null | { earned: boolean; change: 'up' | 'down' | null; flower: boolean }>(null);

  const fresh = () => {
    setHints(0);
    setShowMe(0);
    setSolved(null);
    setRound((r) => r + 1);
  };

  return {
    level,
    seed,
    round,
    solved,
    daily: !!daily,
    /** Next hint step: 1 = say, 2 = glow, 3 = show me. */
    nextHint(): 1 | 2 | 3 {
      const step = Math.min(3, hints + 1) as 1 | 2 | 3;
      setHints(hints + 1);
      if (step === 3) setShowMe((s) => s + 1);
      return step;
    },
    async finish() {
      if (solved) return;
      const total = gameById(type)?.totalStars ?? 10;
      const earned = gameProgress.stars(type) < total ? await gameProgress.complete(type, `${level}-${seed}`) : false;
      const change = await puzzles.recordSolve(type, hints, showMe);
      const flower = daily ? await dailyService.markSolved() : false;
      setSolved({ earned, change, flower });
    },
    newPuzzle() {
      setSeed(newSeed());
      fresh();
    },
    restart: fresh,
    async pickLevel(l: Level) {
      await puzzles.setLevel(type, l);
      setSeed(newSeed());
      fresh();
    },
  };
}

export type PuzzleSession = ReturnType<typeof usePuzzleSession>;

/** Passed to a puzzle screen to play it as the Puzzle of the Day. */
export interface DailyPuzzle {
  seed: (level: Level) => number;
}

/** Props every puzzle screen takes. */
export interface PuzzleScreenProps {
  daily?: DailyPuzzle;
}

/**
 * Frame for a brain puzzle: game shell, level chips, the board, and the 💡 / ↩️ / 🔄
 * buttons. Shows the celebration when solved.
 */
export function PuzzleFrame({
  type,
  session,
  rule,
  onHint,
  onUndo,
  canUndo,
  children,
  below,
  winEmoji,
  winSay,
}: {
  type: PuzzleType;
  session: PuzzleSession;
  /** The one-sentence rule, spoken at the start and by 🔊. */
  rule: string;
  onHint: () => void;
  onUndo: () => void;
  canUndo: boolean;
  children: ReactNode;
  /** Extra controls under the board (e.g. the fruit tray). */
  below?: ReactNode;
  winEmoji: string;
  /** Said at the win instead of "You solved it!", e.g. "Yes! It's a bus!" */
  winSay?: string;
}) {
  const t = useTheme();
  const info = gameById(type);
  const { solved } = session;
  const daily = session.daily;
  const said = solved
    ? `${winSay ?? 'You solved it!'} Your brain is so strong!${solved.change === 'up' && !daily ? " You're ready for bigger puzzles!" : ''}${
        daily ? `${solved.flower ? ' A new flower grew in your garden!' : ''} Come back tomorrow for a new puzzle!` : ''
      }`
    : '';

  return (
    <GameShell
      title={daily ? 'Puzzle of the Day' : (info?.name ?? 'Puzzle')}
      instruction={daily ? `It's puzzle time! Here's today's brain puzzle. ${rule}` : rule}
      subtitle={
        daily ? (
          <AppText variant="caption" muted>
            {info?.emoji} {info?.name}
          </AppText>
        ) : (
          <LevelChips level={session.level} onPick={(l) => void session.pickLevel(l)} />
        )
      }
      overlay={
        solved ? (
          <Celebrate
            emoji={winEmoji}
            title="You solved it!"
            speak={said}
            earned={solved.earned}
            nextLabel={daily ? 'My garden' : 'New puzzle'}
            onNext={daily ? goBackToPlay : session.newPuzzle}
            onAgain={session.restart}
          />
        ) : null
      }
    >
      <View style={styles.wrap}>
        <View style={styles.board}>{children}</View>
        {below}
        <View style={styles.tools}>
          <ToolButton emoji="💡" label="Hint" color={t.colors.accents[2]} onPress={onHint} pulse />
          <ToolButton emoji="↩️" label="Undo" color={t.colors.accents[4]} onPress={onUndo} disabled={!canUndo} />
          <ToolButton emoji="🔄" label="Start again" color={t.colors.accents[0]} onPress={() => (sfx.soft(), session.restart())} />
        </View>
      </View>
    </GameShell>
  );
}

function LevelChips({ level, onPick }: { level: Level; onPick: (l: Level) => void }) {
  const t = useTheme();
  return (
    <View style={styles.chips}>
      {([1, 2, 3] as Level[]).map((l) => {
        const on = l === level;
        return (
          <PressableScale
            key={l}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`Level ${l}`}
            onPress={() => {
              if (on) return;
              sfx.tap();
              voice.say(`Level ${l}!`);
              onPick(l);
            }}
            style={[
              styles.chip,
              { borderRadius: t.radius.pill, backgroundColor: on ? t.colors.primary : t.colors.surface, borderColor: on ? t.colors.primary : t.colors.border },
            ]}
          >
            <Text style={[styles.chipText, { fontFamily: t.fonts.heavy, color: on ? '#fff' : t.colors.text }]}>{l}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

function ToolButton({
  emoji,
  label,
  color,
  onPress,
  disabled,
  pulse,
}: {
  emoji: string;
  label: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
  pulse?: boolean;
}) {
  const t = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={() => !disabled && onPress()}
      style={[styles.tool, { borderRadius: t.radius.lg, backgroundColor: `${color}26`, borderColor: `${color}88`, opacity: disabled ? 0.4 : 1 }]}
    >
      {pulse ? <Glow /> : null}
      <Text style={styles.toolEmoji}>{emoji}</Text>
      <AppText variant="label">{label}</AppText>
    </PressableScale>
  );
}

/** Soft breathing glow on the hint button so children notice it. */
function Glow() {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.glow, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }) }]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 12, gap: 12 },
  board: { flex: 1 },
  tools: { flexDirection: 'row', gap: 10 },
  tool: { flex: 1, height: 64, alignItems: 'center', justifyContent: 'center', borderWidth: 2, overflow: 'hidden' },
  toolEmoji: { fontSize: 24, lineHeight: 28 },
  glow: { backgroundColor: '#FFD84D' },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  chipText: { fontSize: 15 },
});

/**
 * State that starts over whenever `key` changes (new puzzle, new level, start again),
 * without an effect: the stored key tells whether the value belongs to this puzzle.
 */
export function useKeyedState<T>(key: string, init: () => T): [T, (update: (value: T) => T) => void] {
  const [s, setS] = useState(() => ({ key, value: init() }));
  const value = s.key === key ? s.value : init();
  const set = (update: (value: T) => T) => setS((prev) => ({ key, value: update(prev.key === key ? prev.value : init()) }));
  return [value, set];
}
