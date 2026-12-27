import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { PressableScale } from '../../components/PressableScale';

export interface GridLayout {
  cell: number;
  gap: number;
  /** top-left of the grid inside the board */
  ox: number;
  oy: number;
  width: number;
  height: number;
  /** cell index under a point, or -1 */
  cellAt: (x: number, y: number) => number;
  center: (i: number) => { x: number; y: number };
}

/** Big cells (72–110 px when there's room), centred in the board. */
export function gridLayout(box: { width: number; height: number }, rows: number, cols: number, gap = 8): GridLayout {
  const cell = Math.max(44, Math.min(110, Math.floor((box.width - gap * (cols - 1)) / cols), Math.floor((box.height - gap * (rows - 1)) / rows)));
  const width = cols * cell + gap * (cols - 1);
  const height = rows * cell + gap * (rows - 1);
  const ox = (box.width - width) / 2;
  const oy = (box.height - height) / 2;
  const step = cell + gap;
  return {
    cell,
    gap,
    ox,
    oy,
    width,
    height,
    cellAt: (x, y) => {
      const c = Math.floor((x - ox + gap / 2) / step);
      const r = Math.floor((y - oy + gap / 2) / step);
      return r < 0 || c < 0 || r >= rows || c >= cols ? -1 : r * cols + c;
    },
    center: (i) => ({ x: ox + (i % cols) * step + cell / 2, y: oy + Math.floor(i / cols) * step + cell / 2 }),
  };
}

/** Measures the board and hands the layout to the children. */
export function Board({ rows, cols, gap = 8, children }: { rows: number; cols: number; gap?: number; children: (l: GridLayout) => ReactNode }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  return (
    <View style={styles.fill} onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {box.width ? children(gridLayout(box, rows, cols, gap)) : null}
    </View>
  );
}

/** A tappable grid of cells (for puzzles you play by tapping). */
export function TapGrid({
  rows,
  cols,
  layout,
  onPress,
  renderCell,
  label,
  wiggle,
}: {
  rows: number;
  cols: number;
  layout: GridLayout;
  onPress: (i: number) => void;
  renderCell: (i: number, size: number) => { content: ReactNode; style: object };
  label: (i: number) => string;
  /** cell → token; the cell shakes whenever its token changes */
  wiggle: Record<number, number>;
}) {
  return (
    <View style={[styles.grid, { left: layout.ox, top: layout.oy, width: layout.width, height: layout.height, gap: layout.gap }]}>
      {Array.from({ length: rows * cols }, (_, i) => {
        const { content, style } = renderCell(i, layout.cell);
        return (
          <Wiggle key={i} token={wiggle[i] ?? 0}>
            <PressableScale accessibilityRole="button" accessibilityLabel={label(i)} onPress={() => onPress(i)} style={[{ width: layout.cell, height: layout.cell }, style]}>
              {content}
            </PressableScale>
          </Wiggle>
        );
      })}
    </View>
  );
}

/** Shakes its child gently each time `token` changes (a broken rule). */
export function Wiggle({ token, children }: { token: number; children: ReactNode }) {
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!token) return;
    const native = Platform.OS !== 'web';
    Animated.sequence(
      [8, -8, 6, -6, 3, 0].map((toValue) => Animated.timing(x, { toValue, duration: 55, useNativeDriver: native })),
    ).start();
  }, [token, x]);
  return <Animated.View style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>;
}

/** Wiggle the cells, play a soft "boop" and say the reminder (not more than every 2.5 s). */
export class RuleNudge {
  private lastSaid = 0;
  private lastText = '';
  private token = 1;

  nudge(cells: number[], say: string, wiggle: Record<number, number>): Record<number, number> {
    sfx.soft();
    const now = Date.now();
    if (say !== this.lastText || now - this.lastSaid > 2500) {
      voice.say(say);
      this.lastSaid = now;
      this.lastText = say;
    }
    const next = { ...wiggle };
    this.token++;
    for (const c of cells) next[c] = this.token;
    return next;
  }
}

/** Gold outline for the hint cell. */
export const HINT_STYLE = { borderColor: '#F5B400', borderWidth: 5, backgroundColor: '#FFF4C2' };

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grid: { position: 'absolute', flexDirection: 'row', flexWrap: 'wrap' },
});
