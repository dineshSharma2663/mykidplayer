import { memo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';

import type { DrawItem } from '@/domain/services/PicturesService';
import { type Point, TouchSurface } from '../shell/TouchSurface';

export const PAPER = '#FFFFFF';

export type Brush = 'pen' | 'rainbow' | 'sparkle' | 'eraser';
export interface Tool {
  mode: 'brush' | 'stamp';
  brush: Brush;
  color: string;
  size: number;
  stamp: string;
}

type Stroke = Extract<DrawItem, { kind: 'stroke' }>;
type Stamp = Extract<DrawItem, { kind: 'stamp' }>;

// ---------- Rendering (shared by the canvas and the gallery thumbnails) ----------

/** Smooth path through points [x0,y0,x1,y1,…] using midpoints as curve ends. */
function smoothPath(p: number[], from = 0, to = p.length): string {
  const n = (to - from) / 2;
  if (n < 1) return '';
  let d = `M${p[from]} ${p[from + 1]}`;
  if (n === 2) return `${d} L${p[from + 2]} ${p[from + 3]}`;
  for (let i = from + 2; i < to - 2; i += 2) {
    const mx = (p[i] + p[i + 2]) / 2;
    const my = (p[i + 1] + p[i + 3]) / 2;
    d += ` Q${p[i]} ${p[i + 1]} ${mx} ${my}`;
  }
  return `${d} L${p[to - 2]} ${p[to - 1]}`;
}

const STAR = [0, -1, 0.29, -0.4, 0.95, -0.31, 0.47, 0.15, 0.59, 0.81, 0, 0.5, -0.59, 0.81, -0.47, 0.15, -0.95, -0.31, -0.29, -0.4];
const starPoints = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => `${x + STAR[i * 2] * r},${y + STAR[i * 2 + 1] * r}`).join(' ');

function StrokeView({ s }: { s: Stroke }) {
  const p = s.points;
  const color = s.brush === 'eraser' ? PAPER : s.color;
  if (p.length <= 2) return <Circle cx={p[0]} cy={p[1]} r={s.size / 2} fill={s.brush === 'rainbow' ? '#FF5A5F' : color} />;

  if (s.brush === 'rainbow') {
    // Colour cycles along the line: one short piece per hue.
    const CHUNK = 8;
    const parts = [];
    for (let i = 0, k = 0; i < p.length - 2; i += CHUNK, k++) {
      const end = Math.min(p.length, i + CHUNK + 2);
      parts.push(
        <Path key={k} d={smoothPath(p, i, end)} stroke={`hsl(${(k * 32) % 360}, 90%, 58%)`} strokeWidth={s.size} strokeLinecap="round" strokeLinejoin="round" fill="none" />,
      );
    }
    return <G>{parts}</G>;
  }

  const line = <Path d={smoothPath(p)} stroke={color} strokeWidth={s.size} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
  if (s.brush !== 'sparkle') return line;

  // Sparkle: little stars along the line, every ~26 px.
  const stars = [];
  let since = 0;
  for (let i = 2; i < p.length; i += 2) {
    since += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    if (since >= 26) {
      since = 0;
      const r = s.size * 0.55 + 4;
      const ox = ((i * 7) % 11) - 5;
      const oy = ((i * 13) % 11) - 5;
      stars.push(<Polygon key={i} points={starPoints(p[i] + ox, p[i + 1] + oy, r)} fill={i % 4 === 0 ? '#FFD84D' : '#FFFFFF'} stroke="#F5B400" strokeWidth={1} />);
    }
  }
  return (
    <G>
      {line}
      {stars}
    </G>
  );
}

function StampView({ s }: { s: Stamp }) {
  return (
    <SvgText x={s.x} y={s.y + s.size * 0.35} fontSize={s.size} textAnchor="middle">
      {s.emoji}
    </SvgText>
  );
}

/** Draws a picture's items. Used live on the canvas and small in the gallery. */
export const DrawingSvg = memo(function DrawingSvg({
  items,
  width,
  height,
  viewBox,
}: {
  items: DrawItem[];
  width: number | string;
  height: number | string;
  viewBox?: string;
}) {
  return (
    <Svg width={width} height={height} viewBox={viewBox}>
      {items.map((it, i) => (it.kind === 'stroke' ? <StrokeView key={i} s={it} /> : <StampView key={i} s={it} />))}
    </Svg>
  );
});

// ---------- The live canvas ----------

/**
 * Finger/mouse drawing surface. Strokes are kept as points (small to save, easy to
 * undo one by one). In stamp mode a tap places the chosen sticker, and dragging an
 * existing sticker moves it. The page never scrolls while drawing.
 */
export function DrawCanvas({
  items,
  onItems,
  tool,
  onSize,
}: {
  items: DrawItem[];
  onItems: (update: (items: DrawItem[]) => DrawItem[]) => void;
  tool: Tool;
  onSize?: (size: { width: number; height: number }) => void;
}) {
  const [live, setLive] = useState<Stroke | null>(null);
  const liveRef = useRef<Stroke | null>(null);
  const dragging = useRef<number | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const start = ({ x, y }: Point) => {
    if (tool.mode === 'stamp') {
      // Grab the top-most sticker under the finger, or place a new one.
      const hit = [...items].reverse().findIndex((it) => it.kind === 'stamp' && Math.hypot(it.x - x, it.y - y) < it.size * 0.6);
      if (hit >= 0) {
        dragging.current = items.length - 1 - hit;
        return;
      }
      const stampSize = 56;
      onItems((prev) => [...prev, { kind: 'stamp', emoji: tool.stamp, x, y, size: stampSize }]);
      dragging.current = items.length;
      return;
    }
    const s: Stroke = { kind: 'stroke', brush: tool.brush, color: tool.color, size: tool.size, points: [Math.round(x), Math.round(y)] };
    liveRef.current = s;
    setLive(s);
  };

  const move = ({ x, y }: Point) => {
    if (tool.mode === 'stamp') {
      const i = dragging.current;
      if (i === null) return;
      onItems((prev) => prev.map((it, k) => (k === i && it.kind === 'stamp' ? { ...it, x, y } : it)));
      return;
    }
    const s = liveRef.current;
    if (!s) return;
    const p = s.points;
    // Skip tiny moves: fewer points, smoother lines, smaller saves.
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 2.5) return;
    const next = { ...s, points: [...p, Math.round(x), Math.round(y)] };
    liveRef.current = next;
    setLive(next);
  };

  const end = () => {
    dragging.current = null;
    const s = liveRef.current;
    liveRef.current = null;
    setLive(null);
    if (s) onItems((prev) => [...prev, s]);
  };

  return (
    <TouchSurface
      style={styles.fill}
      onStart={start}
      onMove={move}
      onEnd={end}
      onLayout={(sz) => {
        setSize(sz);
        onSize?.(sz);
      }}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: PAPER }]} />
      {/* Absolute layers so they stack in order on web (positioned boxes paint above in-flow ones). */}
      {size.width ? (
        <View style={StyleSheet.absoluteFill}>
          <DrawingSvg items={items} width={size.width} height={size.height} />
        </View>
      ) : null}
      {live ? (
        <View style={StyleSheet.absoluteFill}>
          <DrawingSvg items={[live]} width={size.width} height={size.height} />
        </View>
      ) : null}
    </TouchSurface>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
