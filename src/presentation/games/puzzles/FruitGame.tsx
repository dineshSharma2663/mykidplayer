import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fruitHint, type FruitPuzzle, fruitProblems, generateFruit, isFruitSolved } from '@/domain/games/puzzles/fruit';
import { listWords } from '@/domain/games/puzzles/rng';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { PressableScale } from '../../components/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { PuzzleFrame, type PuzzleScreenProps, usePuzzleSession, useKeyedState } from './PuzzleFrame';
import { Board, HINT_STYLE, RuleNudge, TapGrid } from './PuzzleGrid';

const items = (p: FruitPuzzle) => p.theme.items.slice(0, p.size);

function ruleFor(p: FruitPuzzle): string {
  return `Every line needs ${listWords(items(p).map((it) => `one ${it.name}`))}. No twins in a line!`;
}

/** 🍎🍌🍇 Fruit Squares: one of each picture in every row and column. */
export function FruitGame({ daily }: PuzzleScreenProps = {}) {
  const t = useTheme();
  const session = usePuzzleSession('fruit', daily);
  const p = useMemo(() => generateFruit(session.level, session.seed), [session.level, session.seed]);
  const key = `${session.level}-${session.seed}-${session.round}`;
  const [history, setHistory] = useKeyedState<(number | null)[][]>(key, () => [[...p.givens]]);
  const [selCell, setSelCell] = useKeyedState<number | null>(key, () => null);
  const [selItem, setSelItem] = useKeyedState<number | null>(key, () => null);
  const [glow, setGlow] = useKeyedState<number | null>(key, () => null);
  const [wiggle, setWiggle] = useKeyedState<Record<number, number>>(key, () => ({}));
  const [nudger] = useState(() => new RuleNudge());
  const grid = history[history.length - 1];
  const solved = isFruitSolved(p, grid);

  const place = (cell: number, value: number | null) => {
    const next = grid.map((x, k) => (k === cell ? value : x));
    setHistory((h) => [...h, next]);
    setGlow(() => null);
    setSelCell(() => null);
    if (value === null) return;
    const pr = fruitProblems(p, next).find((x) => x.cells.includes(cell));
    if (pr) setWiggle((w) => nudger.nudge(pr.cells, `Two ${items(p)[pr.value].plural} in one line! Find a different one.`, w));
    if (isFruitSolved(p, next)) {
      sfx.success();
      setTimeout(() => void session.finish(), 700);
    } else if (!pr && next.filter((v) => v === null).length === 1) voice.say('Almost there!');
  };

  const tapCell = (i: number) => {
    if (solved) return;
    if (p.givens[i] !== null) {
      sfx.soft();
      return;
    }
    sfx.tap();
    if (selItem !== null) {
      // A picture is chosen: put it here (or take it away if it's already here).
      voice.say(items(p)[selItem].name);
      place(i, grid[i] === selItem ? null : selItem);
      return;
    }
    if (grid[i] !== null) {
      place(i, null); // tap a placed picture to take it back
      return;
    }
    setSelCell(() => i);
    voice.say('Which one goes here?');
  };

  const tapItem = (v: number) => {
    if (solved) return;
    sfx.tap();
    voice.say(items(p)[v].name);
    if (selCell !== null) {
      place(selCell, v);
      return;
    }
    setSelItem((s) => (s === v ? null : v));
  };

  const onHint = () => {
    if (solved) return;
    const step = session.nextHint();
    const h = fruitHint(p, grid);
    if (!h) return;
    if (step === 1) voice.say(`Let's look carefully. ${ruleFor(p)}`);
    else if (step === 2) {
      setGlow(() => h.cell);
      voice.say('Look at the glowing square. What is missing in its lines?');
    } else {
      voice.say(`The ${items(p)[h.value].name} goes here!`);
      place(h.cell, h.value);
    }
  };

  const tray = (
    <View style={styles.tray}>
      {items(p).map((it, v) => {
        const on = selItem === v;
        return (
          <PressableScale
            key={it.name}
            accessibilityRole="button"
            accessibilityLabel={it.name}
            accessibilityState={{ selected: on }}
            onPress={() => tapItem(v)}
            style={[styles.item, { borderRadius: t.radius.lg, backgroundColor: on ? `${t.colors.primary}26` : t.colors.surface, borderColor: on ? t.colors.primary : t.colors.border }]}
          >
            <Text style={styles.itemEmoji}>{it.emoji}</Text>
          </PressableScale>
        );
      })}
    </View>
  );

  return (
    <PuzzleFrame
      type="fruit"
      session={session}
      rule={ruleFor(p)}
      winEmoji="🥗"
      onHint={onHint}
      canUndo={history.length > 1 && !solved}
      onUndo={() => (sfx.tap(), setHistory((h) => h.slice(0, -1)))}
      below={tray}
    >
      <Board rows={p.size} cols={p.size}>
        {(layout) => (
          <TapGrid
            rows={p.size}
            cols={p.size}
            layout={layout}
            onPress={tapCell}
            wiggle={wiggle}
            label={(i) => (grid[i] === null ? 'empty' : items(p)[grid[i] as number].name) + (p.givens[i] !== null ? ', fixed' : '')}
            renderCell={(i, size) => {
              const locked = p.givens[i] !== null;
              const v = grid[i];
              return {
                style: [
                  styles.cell,
                  { borderRadius: size * 0.2, backgroundColor: solved ? '#E3F9D9' : locked ? '#F1E9DA' : '#FFFDF7', borderColor: selCell === i ? t.colors.primary : locked ? '#D8C7A6' : '#E9DFC9' },
                  selCell === i && { borderWidth: 5 },
                  glow === i && HINT_STYLE,
                ],
                content: v === null ? null : <Text style={{ fontSize: size * 0.55 }}>{items(p)[v].emoji}</Text>,
              };
            }}
          />
        )}
      </Board>
    </PuzzleFrame>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  tray: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  item: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  itemEmoji: { fontSize: 40, lineHeight: 48 },
});
