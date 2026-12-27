import { type ReactNode, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import type { PuzzleType } from '@/domain/games/catalog';
import { checkStep, isLadybugSolved, type LadybugPuzzle, ladybugHint, nextNumber, startCell, type StepResult } from '@/domain/games/puzzles/ladybug';
import type { Level } from '@/domain/games/puzzles/rng';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { type Point, TouchSurface } from '../shell/TouchSurface';
import { type DailyPuzzle, PuzzleFrame, usePuzzleSession, useKeyedState } from './PuzzleFrame';
import { Board, type GridLayout, HINT_STYLE, RuleNudge, Wiggle } from './PuzzleGrid';

/** How a path game looks and talks. Ladybug Trail and Number Hop share everything else. */
export interface PathSkin {
  type: PuzzleType;
  winEmoji: string;
  /** Emoji at the end of the line (🐞, 🐸). */
  mover: string;
  /** 'corner': small, in the box's top-left corner, so it doesn't hide the box's number. */
  moverAt?: 'top' | 'corner';
  generate: (level: Level, seed: number) => LadybugPuzzle;
  rule: (p: LadybugPuzzle) => string;
  /** Text for number n on the board and in speech ("7" or "G"). */
  label: (n: number) => string;
  say: { visited: string; wall: string; lonely: string; start: string; hint: (next: string) => string; glow: string };
  /** Box look. `number` is the box's number, if it has one. */
  tile: (s: { visited: boolean; solved: boolean; number?: number }) => { bg: string; border: string; content?: string; contentScale?: number; faded?: boolean };
  /** Small round badges for numbered boxes (Ladybug) instead of numbers inside the box. */
  badges: boolean;
  line: { color: string; dotted: boolean };
  /** Extra controls under the board. */
  below?: ReactNode;
  /** Changes when the puzzle must be rebuilt for reasons other than level/seed (e.g. ABC mode). */
  variant?: string;
}

/** Remembers the last pointer point during one drag. */
class DragState {
  private last: Point | null = null;
  private on = false;
  begin(p: Point, active: boolean): void {
    this.last = p;
    this.on = active;
  }
  /** Previous point of an active drag (and remember this one), or null. */
  move(p: Point): Point | null {
    if (!this.on || !this.last) return null;
    const prev = this.last;
    this.last = p;
    return prev;
  }
  end(): void {
    this.on = false;
  }
}

/** One path from 1 through every box: drag box to box; going back erases. */
export function PathGame({ skin, daily }: { skin: PathSkin; daily?: DailyPuzzle }) {
  const session = usePuzzleSession(skin.type, daily);
  const { generate } = skin;
  const p = useMemo(() => generate(session.level, session.seed), [generate, session.level, session.seed]);
  const key = `${session.level}-${session.seed}-${session.round}-${skin.variant ?? ''}`;
  const [trail, setTrail] = useKeyedState(key, () => [startCell(p)]);
  const [glow, setGlow] = useKeyedState<number | null>(key, () => null);
  const [wiggle, setWiggle] = useKeyedState<Record<number, number>>(key, () => ({}));
  const [nudger] = useState(() => new RuleNudge());
  const [drag] = useState(() => new DragState());
  const solved = isLadybugSolved(p, trail);
  const say: Record<Exclude<StepResult, 'ok' | 'far' | 'wrongNumber'>, string> = skin.say;

  const apply = (next: number[]) => {
    setTrail(() => next);
    setGlow(() => null);
    if (isLadybugSolved(p, next)) {
      sfx.success();
      setTimeout(() => void session.finish(), 900);
    }
  };

  /** Moves the trail as the finger passes over boxes; returns the new trail. */
  const walk = (start: number[], from: Point, to: Point, layout: GridLayout): number[] => {
    let t = [...start];
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (layout.cell / 4)));
    for (let s = 1; s <= steps; s++) {
      const cell = layout.cellAt(from.x + ((to.x - from.x) * s) / steps, from.y + ((to.y - from.y) * s) / steps);
      const end = t[t.length - 1];
      if (cell < 0 || cell === end) continue;
      if (t.length > 1 && cell === t[t.length - 2]) {
        t = t.slice(0, -1); // walking back erases the last step
        sfx.tap();
        continue;
      }
      const res = checkStep(p, t, cell);
      if (res === 'ok') {
        t = [...t, cell];
        sfx.pop();
        if (p.numbers[cell] !== undefined) voice.say(`${skin.label(p.numbers[cell])}!`);
        else if (t.length === p.rows * p.cols - 1) voice.say('Almost there!');
      } else if (res !== 'far') {
        const line = res === 'wrongNumber' ? `Go to ${skin.label(nextNumber(p, t))} next!` : say[res];
        setWiggle((w) => nudger.nudge([cell], line, w));
      }
    }
    return t;
  };

  const onStart = (pt: Point, layout: GridLayout) => {
    if (solved) return;
    const cell = layout.cellAt(pt.x, pt.y);
    const at = trail.indexOf(cell);
    drag.begin(pt, at >= 0);
    if (at < 0) {
      if (cell >= 0) setWiggle((w) => nudger.nudge([trail[trail.length - 1]], skin.say.start, w));
      return;
    }
    if (at < trail.length - 1) apply(trail.slice(0, at + 1)); // touching the line picks up from there
  };

  const onMove = (pt: Point, layout: GridLayout) => {
    if (solved) return;
    const prev = drag.move(pt);
    if (!prev) return;
    const next = walk(trail, prev, pt, layout);
    if (next.length !== trail.length || next.some((c, i) => c !== trail[i])) apply(next);
  };

  const onHint = () => {
    if (solved) return;
    const step = session.nextHint();
    const h = ladybugHint(p, trail);
    if (step === 1) voice.say(skin.say.hint(skin.label(nextNumber(p, trail))));
    else if (step === 2) {
      setGlow(() => ('next' in h ? h.next : trail[h.keep - 1]));
      voice.say('next' in h ? skin.say.glow : "Hmm, let's go back to the glowing box and try another way.");
    } else {
      voice.say('Let me show you one step!');
      apply('next' in h ? [...trail, h.next] : trail.slice(0, h.keep));
    }
  };

  return (
    <PuzzleFrame
      type={skin.type}
      session={session}
      rule={skin.rule(p)}
      winEmoji={skin.winEmoji}
      onHint={onHint}
      canUndo={trail.length > 1 && !solved}
      onUndo={() => (sfx.tap(), apply(trail.slice(0, -1)))}
      below={skin.below}
    >
      <Board rows={p.rows} cols={p.cols}>
        {(layout) => (
          <TouchSurface style={styles.fill} onStart={(pt) => onStart(pt, layout)} onMove={(pt) => onMove(pt, layout)} onEnd={() => drag.end()}>
            <PathBoard skin={skin} p={p} layout={layout} trail={trail} glow={glow} wiggle={wiggle} solved={solved} />
          </TouchSurface>
        )}
      </Board>
    </PuzzleFrame>
  );
}

function PathBoard({
  skin,
  p,
  layout,
  trail,
  glow,
  wiggle,
  solved,
}: {
  skin: PathSkin;
  p: LadybugPuzzle;
  layout: GridLayout;
  trail: number[];
  glow: number | null;
  wiggle: Record<number, number>;
  solved: boolean;
}) {
  const { cell } = layout;
  const visited = new Set(trail);
  const end = trail[trail.length - 1];
  const pts = trail
    .map((i) => layout.center(i))
    .map(({ x, y }) => `${x},${y}`)
    .join(' ');
  const fence = Math.max(8, cell * 0.12);

  return (
    <View style={StyleSheet.absoluteFill}>
      {Array.from({ length: p.rows * p.cols }, (_, i) => {
        const { x, y } = layout.center(i);
        const look = skin.tile({ visited: visited.has(i), solved, number: p.numbers[i] });
        return (
          <View key={i} style={[styles.abs, { left: x - cell / 2, top: y - cell / 2 }]}>
            <Wiggle token={wiggle[i] ?? 0}>
              <View
                style={[
                  styles.tile,
                  { width: cell, height: cell, borderRadius: cell * 0.22, backgroundColor: look.bg, borderColor: look.border },
                  i === trail[0] && !solved && styles.start,
                  glow === i && HINT_STYLE,
                ]}
              >
                {look.content ? (
                  <Text style={[styles.tileText, { fontSize: cell * (look.contentScale ?? 0.42), opacity: look.faded ? 0.35 : 1 }]}>{look.content}</Text>
                ) : null}
              </View>
            </Wiggle>
          </View>
        );
      })}

      {/* The line drawn so far */}
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        {trail.length > 1 ? (
          <Polyline
            points={pts}
            fill="none"
            stroke={skin.line.color}
            strokeOpacity={skin.line.dotted ? 1 : 0.75}
            strokeWidth={cell * (skin.line.dotted ? 0.1 : 0.16)}
            strokeDasharray={skin.line.dotted ? `0 ${cell * 0.2}` : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </Svg>

      {/* Numbered badges */}
      {skin.badges
        ? Object.entries(p.numbers).map(([k, n]) => {
            const { x, y } = layout.center(Number(k));
            const size = cell * 0.5;
            const reached = visited.has(Number(k));
            return (
              <View
                key={`n${k}`}
                pointerEvents="none"
                style={[
                  styles.badge,
                  {
                    left: x - size / 2,
                    top: y - size / 2,
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: reached ? '#FF8A3D' : '#FFFFFF',
                    borderColor: '#FF8A3D',
                  },
                ]}
              >
                <Text style={[styles.badgeText, { fontSize: size * 0.55, color: reached ? '#fff' : '#E8553B' }]}>{skin.label(n)}</Text>
              </View>
            );
          })
        : null}

      {/* Fences */}
      {p.walls.map((w) => {
        const [a, b] = w.split('-').map(Number);
        const ca = layout.center(a);
        const cb = layout.center(b);
        const vertical = ca.y === cb.y; // side-by-side boxes → upright fence between them
        const mx = (ca.x + cb.x) / 2;
        const my = (ca.y + cb.y) / 2;
        return (
          <View
            key={w}
            pointerEvents="none"
            style={[
              styles.fence,
              vertical
                ? { left: mx - fence / 2, top: my - cell / 2, width: fence, height: cell }
                : { left: mx - cell / 2, top: my - fence / 2, width: cell, height: fence },
            ]}
          />
        );
      })}

      {/* The mover at the end of the line */}
      {end !== undefined ? (
        <View
          pointerEvents="none"
          style={[
            styles.abs,
            skin.moverAt === 'corner'
              ? { left: layout.center(end).x - cell * 0.56, top: layout.center(end).y - cell * 0.62 }
              : { left: layout.center(end).x - cell * 0.3, top: layout.center(end).y - cell * 0.62 },
          ]}
        >
          <Text style={{ fontSize: cell * (skin.moverAt === 'corner' ? 0.34 : 0.5) }}>{skin.mover}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  abs: { position: 'absolute' },
  tile: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  tileText: { fontWeight: '800', color: '#3B2A6B' },
  start: { borderWidth: 4, borderColor: '#43A047' },
  badge: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  badgeText: { fontWeight: '800' },
  fence: { position: 'absolute', backgroundColor: '#8D5A2B', borderRadius: 4 },
});
