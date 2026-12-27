import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { dayNightHint, type DayNightPuzzle, generateDayNight, gridProblems, isDayNightSolved, type SkyCell, type SkyProblem } from '@/domain/games/puzzles/dayNight';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { PuzzleFrame, type PuzzleScreenProps, usePuzzleSession, useKeyedState } from './PuzzleFrame';
import { Board, HINT_STYLE, RuleNudge, TapGrid } from './PuzzleGrid';

const ICON = ['🌞', '🌙'];
const NAME = ['sun', 'moon'];

function ruleFor(p: DayNightPuzzle): string {
  return p.rule === 'balance'
    ? 'Two suns and two moons in every line, going across and going down. Never three the same in a row!'
    : 'Sun, moon, sun, moon! The sun and the moon take turns. Fill the empty spaces!';
}

function sayProblem(pr: SkyProblem, grid: readonly SkyCell[]): string {
  const sym = grid[pr.cells[0]] ?? 0;
  const one = NAME[sym];
  const other = NAME[1 - sym];
  if (pr.reason === 'touching') return `Two ${one}s are touching! The ${one} needs a ${other} friend.`;
  if (pr.reason === 'three') return `Three ${one}s in a row! Make one a ${other}.`;
  return `Only two ${one}s in each line!`;
}

/** 🌞🌙 Day & Night: sun and moon take turns (level 3: two of each in every line). */
export function DayNightGame({ daily }: PuzzleScreenProps = {}) {
  const session = usePuzzleSession('daynight', daily);
  const p = useMemo(() => generateDayNight(session.level, session.seed), [session.level, session.seed]);
  const key = `${session.level}-${session.seed}-${session.round}`;
  const [history, setHistory] = useKeyedState<SkyCell[][]>(key, () => [[...p.givens]]);
  const [glow, setGlow] = useKeyedState<number | null>(key, () => null);
  const [wiggle, setWiggle] = useKeyedState<Record<number, number>>(key, () => ({}));
  const [nudger] = useState(() => new RuleNudge());
  const grid = history[history.length - 1];
  const solved = isDayNightSolved(p, grid);

  const commit = (next: SkyCell[], changed: number) => {
    setHistory((h) => [...h, next]);
    setGlow(() => null);
    const pr = gridProblems(p, next).find((x) => x.cells.includes(changed));
    if (pr) setWiggle((w) => nudger.nudge(pr.cells, sayProblem(pr, next), w));
    if (isDayNightSolved(p, next)) {
      sfx.success();
      setTimeout(() => void session.finish(), 700);
    } else if (!pr && next.filter((v) => v === null).length === 1 && next[changed] !== null) voice.say('Almost there!');
  };

  const tap = (i: number) => {
    if (solved) return;
    if (p.givens[i] !== null) {
      sfx.soft();
      return;
    }
    // empty → sun → moon → empty
    const v = grid[i];
    const nextValue: SkyCell = v === null ? 0 : v === 0 ? 1 : null;
    sfx.tap();
    if (nextValue !== null) voice.say(NAME[nextValue]);
    commit(
      grid.map((x, k) => (k === i ? nextValue : x)),
      i,
    );
  };

  const onHint = () => {
    if (solved) return;
    const step = session.nextHint();
    const h = dayNightHint(p, grid);
    if (!h) return;
    if (step === 1) voice.say(`Let's look carefully. ${ruleFor(p)}`);
    else if (step === 2) {
      setGlow(() => h.cell);
      voice.say(`What goes in the glowing spot? Look at its neighbours!`);
    } else {
      voice.say(`A ${NAME[h.value]} goes here!`);
      commit(
        grid.map((x, k) => (k === h.cell ? h.value : x)),
        h.cell,
      );
    }
  };

  return (
    <PuzzleFrame type="daynight" session={session} rule={ruleFor(p)} winEmoji="🌅" onHint={onHint} canUndo={history.length > 1 && !solved} onUndo={() => (sfx.tap(), setHistory((h) => h.slice(0, -1)))}>
      <Board rows={p.rows} cols={p.cols}>
        {(layout) => (
          <TapGrid
            rows={p.rows}
            cols={p.cols}
            layout={layout}
            onPress={tap}
            wiggle={wiggle}
            label={(i) => (grid[i] === null ? 'empty' : NAME[grid[i] as number]) + (p.givens[i] !== null ? ', fixed' : '')}
            renderCell={(i, size) => {
              const locked = p.givens[i] !== null;
              const v = grid[i];
              return {
                style: [
                  styles.cell,
                  { borderRadius: size * 0.22, backgroundColor: solved ? (v === 0 ? '#FFE9A8' : '#C9D3FF') : locked ? '#D9DEF5' : '#F4F6FF', borderColor: locked ? '#A9B3DC' : '#C8D0F0' },
                  glow === i && HINT_STYLE,
                ],
                content: v === null ? null : <Text style={{ fontSize: size * 0.55, opacity: locked && !solved ? 0.85 : 1 }}>{ICON[v]}</Text>,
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
});
