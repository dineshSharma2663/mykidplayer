import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { bunnyHint, bunnyProblems, type BunnyPuzzle, generateBunnies, isBunniesSolved } from '@/domain/games/puzzles/bunnies';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { PuzzleFrame, type PuzzleScreenProps, usePuzzleSession, useKeyedState } from './PuzzleFrame';
import { Board, HINT_STYLE, RuleNudge, TapGrid } from './PuzzleGrid';

/** Gardens: colour plus a picture, so they aren't told apart by colour alone. */
const GARDENS = [
  { color: '#FFE58A', border: '#E6B800', emoji: '🌻', name: 'sunflower' },
  { color: '#FFC9DE', border: '#E86A9A', emoji: '🌷', name: 'tulip' },
  { color: '#C6F0C9', border: '#4CAF50', emoji: '🍀', name: 'clover' },
  { color: '#C4E4FF', border: '#3A8DDE', emoji: '💧', name: 'water' },
];

const SAY = {
  garden: 'This garden has two bunnies! One has to hop away.',
  row: 'Only one bunny in each line going across!',
  col: 'Only one bunny in each line going down!',
  touch: "Bunnies need space. They can't touch!",
};

function ruleFor(p: BunnyPuzzle): string {
  if (p.rules.noTouch) return "One bunny in every garden, in every line across, and in every line down. And bunnies need space: they can't touch!";
  if (p.rules.row) return 'Every coloured garden needs one bunny, and only one bunny in each line going across!';
  return 'Every coloured garden needs one bunny. Give each garden one bunny!';
}

/** 🐰 Bunny Gardens: one bunny in every coloured garden (more rules at higher levels). */
export function BunnyGame({ daily }: PuzzleScreenProps = {}) {
  const session = usePuzzleSession('bunnies', daily);
  const p = useMemo(() => generateBunnies(session.level, session.seed), [session.level, session.seed]);
  const key = `${session.level}-${session.seed}-${session.round}`;
  const [history, setHistory] = useKeyedState<number[][]>(key, () => [[]]);
  const [glow, setGlow] = useKeyedState<number | null>(key, () => null);
  const [wiggle, setWiggle] = useKeyedState<Record<number, number>>(key, () => ({}));
  const [nudger] = useState(() => new RuleNudge());
  const bunnies = history[history.length - 1];
  const solved = isBunniesSolved(p, bunnies);
  const gardens = new Set(p.regions).size;

  const commit = (next: number[]) => {
    setHistory((h) => [...h, next]);
    setGlow(() => null);
    const problems = bunnyProblems(p, next);
    const fresh = problems.find((pr) => pr.cells.some((c) => !bunnies.includes(c)));
    if (fresh) setWiggle((w) => nudger.nudge(fresh.cells, SAY[fresh.reason], w));
    if (isBunniesSolved(p, next)) {
      sfx.success();
      setTimeout(() => void session.finish(), 700);
    } else if (!problems.length && next.length === gardens - 1 && next.length > bunnies.length) voice.say('Almost there!');
  };

  const tap = (i: number) => {
    if (solved) return;
    if (bunnies.includes(i)) {
      sfx.tap();
      commit(bunnies.filter((b) => b !== i));
    } else {
      sfx.pop();
      commit([...bunnies, i]);
    }
  };

  const onHint = () => {
    if (solved) return;
    const step = session.nextHint();
    const h = bunnyHint(p, bunnies);
    if (!h) return;
    const cell = 'add' in h ? h.add : h.remove;
    if (step === 1) voice.say(`Let's look carefully. ${ruleFor(p)}`);
    else if (step === 2) {
      setGlow(() => cell);
      voice.say('add' in h ? `Try a bunny in the glowing spot!` : 'This bunny should hop away!');
    } else {
      voice.say('Let me show you!');
      commit('add' in h ? [...bunnies, h.add] : bunnies.filter((b) => b !== h.remove));
    }
  };

  const border = (i: number, side: 'Top' | 'Bottom' | 'Left' | 'Right') => {
    const r = Math.floor(i / p.size);
    const c = i % p.size;
    const n = side === 'Top' ? (r > 0 ? i - p.size : -1) : side === 'Bottom' ? (r < p.size - 1 ? i + p.size : -1) : side === 'Left' ? (c > 0 ? i - 1 : -1) : c < p.size - 1 ? i + 1 : -1;
    return n < 0 || p.regions[n] !== p.regions[i] ? 4 : 0;
  };

  return (
    <PuzzleFrame type="bunnies" session={session} rule={ruleFor(p)} winEmoji="🥕" onHint={onHint} canUndo={history.length > 1 && !solved} onUndo={() => (sfx.tap(), setHistory((h) => h.slice(0, -1)))}>
      <Board rows={p.size} cols={p.size} gap={0}>
        {(layout) => (
          <TapGrid
            rows={p.size}
            cols={p.size}
            layout={layout}
            onPress={tap}
            wiggle={wiggle}
            label={(i) => `${GARDENS[p.regions[i]].name} garden${bunnies.includes(i) ? ', bunny' : ''}`}
            renderCell={(i, size) => {
              const g = GARDENS[p.regions[i]];
              const has = bunnies.includes(i);
              return {
                style: [
                  styles.cell,
                  {
                    backgroundColor: g.color,
                    borderColor: g.border,
                    borderTopWidth: border(i, 'Top'),
                    borderBottomWidth: border(i, 'Bottom'),
                    borderLeftWidth: border(i, 'Left'),
                    borderRightWidth: border(i, 'Right'),
                  },
                  glow === i && HINT_STYLE,
                ],
                content: (
                  <>
                    <Text style={[styles.mark, { fontSize: size * 0.2 }]}>{g.emoji}</Text>
                    {has ? <Text style={{ fontSize: size * 0.55 }}>{solved ? '🥕' : '🐰'}</Text> : null}
                    {has && solved ? <Text style={[styles.solvedBunny, { fontSize: size * 0.3 }]}>🐰</Text> : null}
                  </>
                ),
              };
            }}
          />
        )}
      </Board>
    </PuzzleFrame>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', top: 4, left: 5, opacity: 0.8 },
  solvedBunny: { position: 'absolute', bottom: 4, right: 6 },
});
