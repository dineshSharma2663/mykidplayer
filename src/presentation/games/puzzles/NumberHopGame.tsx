import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LadybugPuzzle } from '@/domain/games/puzzles/ladybug';
import { generateNumberHop, hopLabel } from '@/domain/games/puzzles/numberHop';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { PathGame, type PathSkin } from './PathGame';
import type { PuzzleScreenProps } from './PuzzleFrame';

const TILE_COLOURS = ['#FFE1E1', '#FFEBCC', '#FFF6BF', '#DDF6D8', '#D9EEFF', '#E9E0FF'];

function makeSkin(abc: boolean, below: ReactNode): PathSkin {
  const label = (n: number) => hopLabel(n, abc);
  const first = label(1);
  return {
    type: 'hop',
    winEmoji: '🐸',
    mover: '🐸',
    moverAt: 'corner',
    generate: generateNumberHop,
    rule: (p: LadybugPuzzle) => {
      const last = label(p.rows * p.cols);
      return abc
        ? `Help the frog hop from ${first} to ${last} in A B C order! Draw a line through every box.`
        : `Help the frog hop from ${first} to ${last}! Count as you draw a line through every box.`;
    },
    label,
    say: {
      visited: 'The frog already hopped there!',
      wall: 'The frog has to go around.',
      lonely: 'Some boxes are still waiting! Hop on every box.',
      start: 'Start from the frog!',
      hint: (next) => `Let's look carefully. Where is ${next}? It's right next to the frog.`,
      glow: 'Hop to the glowing box!',
    },
    tile: ({ visited, solved, number }) => ({
      bg: solved ? '#FFD6E7' : visited ? '#C9F2C2' : TILE_COLOURS[((number ?? 1) - 1) % TILE_COLOURS.length],
      border: visited ? '#7CC97A' : '#E2D6C6',
      content: number !== undefined ? label(number) : undefined,
      contentScale: 0.4,
      faded: false,
    }),
    badges: false,
    line: { color: '#7E57C2', dotted: false },
    below,
    variant: abc ? 'abc' : '123',
  };
}

/** 🔢 Number Hop: every box has a number (or letter); draw one zigzag line in order. */
export function NumberHopGame({ daily }: PuzzleScreenProps = {}) {
  const t = useTheme();
  const [abc, setAbc] = useState(false);

  const pickMode = (next: boolean) => {
    if (next === abc) return;
    sfx.tap();
    setAbc(next);
    voice.say(next ? 'Letters! A, B, C!' : 'Numbers! 1, 2, 3!');
  };

  const below = (
    <View style={styles.modes} accessibilityRole="radiogroup">
      {[false, true].map((m) => (
        <PressableScale
          key={String(m)}
          accessibilityRole="radio"
          accessibilityState={{ selected: abc === m }}
          accessibilityLabel={m ? 'Letters' : 'Numbers'}
          onPress={() => pickMode(m)}
          style={[
            styles.mode,
            {
              borderRadius: t.radius.lg,
              backgroundColor: abc === m ? t.colors.primary : t.colors.surface,
              borderColor: abc === m ? t.colors.primary : t.colors.border,
            },
          ]}
        >
          <AppText variant="label" style={{ color: abc === m ? '#fff' : t.colors.text }}>
            {m ? 'A B C' : '1 2 3'}
          </AppText>
        </PressableScale>
      ))}
    </View>
  );

  return <PathGame skin={makeSkin(abc, below)} daily={daily} />;
}

const styles = StyleSheet.create({
  modes: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  mode: { minWidth: 96, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 2, paddingHorizontal: 14 },
});
