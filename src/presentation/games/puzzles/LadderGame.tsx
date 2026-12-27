import { useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { generateLadder, type LadderItem, type LadderPuzzle, wrongStepHint } from '@/domain/games/puzzles/ladder';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { useTheme } from '../../theme/ThemeProvider';
import { type Point, TouchSurface } from '../shell/TouchSurface';
import { PuzzleFrame, type PuzzleScreenProps, usePuzzleSession, useKeyedState } from './PuzzleFrame';
import { RuleNudge, Wiggle } from './PuzzleGrid';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const inside = (r: Rect, p: Point) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Ladder in the middle, card tray underneath, all sized to the board. */
function ladderLayout(box: { width: number; height: number }, steps: number, trayCount: number) {
  const g = 10;
  const fit = (rows: number) => Math.max(48, Math.min(96, (box.height - 60 - (steps - 1) * g - rows * g) / (steps + rows)));
  let rows = 1;
  let s = fit(1);
  if (trayCount * (s + g) - g > box.width) {
    rows = 2;
    s = fit(2);
  }
  const slotW = s * 1.8;
  const cx = box.width / 2;
  const ladderH = steps * s + (steps - 1) * g;
  const total = ladderH + 28 + rows * s + (rows - 1) * g;
  const top = Math.max(16, (box.height - total) / 2);
  const perRow = rows === 1 ? trayCount : Math.ceil(trayCount / 2);
  const trayTop = top + ladderH + 28;
  return {
    s,
    slotW,
    cx,
    top,
    ladderH,
    step: (i: number): Rect => ({ x: cx - slotW / 2, y: top + (steps - 1 - i) * (s + g), w: slotW, h: s }),
    home: (k: number): Rect => {
      const row = Math.floor(k / perRow);
      const inRow = row === 0 ? Math.min(perRow, trayCount) : trayCount - perRow;
      const col = k % perRow;
      return { x: cx - (inRow * (s + g) - g) / 2 + col * (s + g), y: trayTop + row * (s + g), w: s, h: s };
    },
  };
}

/** The card being dragged: which one, where it was grabbed, whether it moved. */
class Drag {
  private card = -1;
  private grab = { x: 0, y: 0 };
  private start = { x: 0, y: 0 };
  private moved = false;
  begin(card: number, p: Point, r: Rect): void {
    this.card = card;
    this.grab = { x: p.x - r.x, y: p.y - r.y };
    this.start = p;
    this.moved = false;
  }
  /** Top-left of the card for pointer p, or null when nothing is held. */
  move(p: Point): { card: number; x: number; y: number } | null {
    if (this.card < 0) return null;
    if (Math.hypot(p.x - this.start.x, p.y - this.start.y) > 8) this.moved = true;
    return { card: this.card, x: p.x - this.grab.x, y: p.y - this.grab.y };
  }
  end(): { card: number; moved: boolean } | null {
    if (this.card < 0) return null;
    const out = { card: this.card, moved: this.moved };
    this.card = -1;
    return out;
  }
}

function ruleFor(p: LadderPuzzle): string {
  return `Put the pictures on the ladder in order, from the bottom to the top! ${p.set.say}`;
}

/** 🪜 Growing Ladder: put the pictures in order from the bottom step to the top. */
export function LadderGame({ daily }: PuzzleScreenProps = {}) {
  const t = useTheme();
  const session = usePuzzleSession('ladder', daily);
  const p = useMemo(() => generateLadder(session.level, session.seed), [session.level, session.seed]);
  const key = `${session.level}-${session.seed}-${session.round}`;
  const n = p.items.length;
  const start = () => Array.from({ length: n }, (_, i) => (p.preplaced.includes(i) ? i : -1));
  const [history, setHistory] = useKeyedState<number[][]>(key, () => [start()]);
  const [selected, setSelected] = useKeyedState<number | null>(key, () => null);
  const [held, setHeld] = useKeyedState<{ card: number; x: number; y: number } | null>(key, () => null);
  const [glow, setGlow] = useKeyedState<number | null>(key, () => null);
  const [wiggle, setWiggle] = useKeyedState<Record<number, number>>(key, () => ({}));
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [drag] = useState(() => new Drag());
  const [nudger] = useState(() => new RuleNudge());
  const [climb] = useState(() => new Animated.Value(0));
  const placed = history[history.length - 1]; // step → item index (-1 empty)
  const done = placed.every((v, i) => v === i);
  const L = ladderLayout(box, n, p.tray.length);

  const cardRect = (item: number): Rect => {
    const step = placed.indexOf(item);
    if (step >= 0) {
      const r = L.step(step);
      return { x: r.x + (r.w - L.s) / 2, y: r.y, w: L.s, h: L.s };
    }
    return L.home(p.tray.indexOf(item));
  };

  const place = (item: number, step: number) => {
    setSelected(() => null);
    setGlow(() => null);
    if (placed[step] >= 0) return; // step already taken
    if (item !== step) {
      setWiggle((w) => nudger.nudge([step], wrongStepHint(item, step), w));
      return;
    }
    const next = placed.map((v, i) => (i === step ? item : v));
    setHistory((h) => [...h, next]);
    sfx.chime();
    voice.say(p.items[item].name);
    if (next.every((v, i) => v === i)) {
      // A little friend climbs to the top, then the celebration.
      climb.setValue(0);
      Animated.timing(climb, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(() => {
        voice.say('You did it! All the way to the top!');
        setTimeout(() => void session.finish(), 900);
      });
    }
  };

  const trayCards = p.tray.filter((i) => !placed.includes(i));

  const onStart = (pt: Point) => {
    if (done) return;
    const card = trayCards.find((i) => inside(cardRect(i), pt));
    if (card !== undefined) {
      drag.begin(card, pt, cardRect(card));
      return;
    }
    const step = Array.from({ length: n }, (_, i) => i).find((i) => inside(L.step(i), pt));
    if (step !== undefined && selected !== null) place(selected, step);
  };

  const onMove = (pt: Point) => {
    const h = drag.move(pt);
    if (h) setHeld(() => h);
  };

  const onEnd = () => {
    const d = drag.end();
    const h = held;
    setHeld(() => null);
    if (!d) return;
    if (!d.moved || !h) {
      // A tap: choose this card, then tap a step.
      sfx.tap();
      voice.say(p.items[d.card].name);
      setSelected((s) => (s === d.card ? null : d.card));
      return;
    }
    const center = { x: h.x + L.s / 2, y: h.y + L.s / 2 };
    const step = Array.from({ length: n }, (_, i) => i).find((i) => inside({ ...L.step(i), x: L.step(i).x - 20, w: L.step(i).w + 40 }, center));
    if (step === undefined) sfx.soft();
    else place(d.card, step);
  };

  const onHint = () => {
    if (done) return;
    const step = session.nextHint();
    const lowest = placed.findIndex((v) => v < 0);
    if (step === 1) voice.say(`Let's look carefully. Start at the bottom: what comes first? ${p.set.say}`);
    else if (step === 2) {
      setGlow(() => lowest);
      voice.say('This picture goes on the glowing step!');
    } else {
      voice.say('Let me show you!');
      place(lowest, lowest);
    }
  };

  const face = (it: LadderItem, size: number) => {
    const many = [...it.face].length > 2 ? 0.28 : 0.55;
    return <Text style={[styles.face, { fontSize: size * many * (it.scale ?? 1), fontFamily: t.fonts.heavy, color: t.colors.text }]}>{it.face}</Text>;
  };

  const lastHistory = history.length > 1 && !done;

  return (
    <PuzzleFrame
      type="ladder"
      session={session}
      rule={ruleFor(p)}
      winEmoji="🪜"
      onHint={onHint}
      canUndo={lastHistory}
      onUndo={() => (sfx.tap(), setHistory((h) => h.slice(0, -1)))}
    >
      <TouchSurface style={styles.fill} onLayout={setBox} onStart={onStart} onMove={onMove} onEnd={onEnd}>
        {box.width ? (
          <View style={StyleSheet.absoluteFill}>
            {/* Rails */}
            {[-1, 1].map((side) => (
              <View
                key={side}
                style={[styles.rail, { left: L.cx + side * (L.slotW / 2 + 9) - 5, top: L.top - 10, height: L.ladderH + 20, backgroundColor: '#B07A45' }]}
              />
            ))}
            {/* Steps */}
            {p.items.map((_, i) => {
              const r = L.step(i);
              const lit = placed[i] === i;
              return (
                <View key={`s${i}`} style={[styles.abs, { left: r.x, top: r.y }]}>
                  <Wiggle token={wiggle[i] ?? 0}>
                    <View
                      style={[
                        styles.step,
                        {
                          width: r.w,
                          height: r.h,
                          borderRadius: t.radius.md,
                          backgroundColor: lit ? '#FFF1B8' : '#F6EBDD',
                          borderColor: lit ? '#F5B400' : '#D9B98F',
                        },
                        glow === i && styles.glowStep,
                      ]}
                    />
                  </Wiggle>
                </View>
              );
            })}
            {/* Cards */}
            {p.items.map((it, i) => {
              const isHeld = held?.card === i;
              const r = isHeld && held ? { x: held.x, y: held.y, w: L.s, h: L.s } : cardRect(i);
              const onLadder = placed.includes(i);
              return (
                <View
                  key={`c${i}`}
                  style={[
                    styles.card,
                    {
                      left: r.x,
                      top: r.y,
                      width: L.s,
                      height: L.s,
                      borderRadius: t.radius.md,
                      borderColor: selected === i ? t.colors.primary : onLadder ? '#F5B400' : t.colors.border,
                      borderWidth: selected === i ? 4 : 2,
                      zIndex: isHeld ? 10 : 1,
                      transform: [{ scale: isHeld ? 1.08 : 1 }],
                    },
                    glow !== null && glow === i && !onLadder && styles.glowCard,
                  ]}
                >
                  {face(it, L.s)}
                </View>
              );
            })}
            {/* The climber */}
            {done ? (
              <Animated.Text
                style={[
                  styles.climber,
                  {
                    left: L.cx - L.slotW / 2 - 52,
                    fontSize: L.s * 0.55,
                    transform: [{ translateY: climb.interpolate({ inputRange: [0, 1], outputRange: [L.top + L.ladderH - L.s * 0.6, L.top - L.s * 0.3] }) }],
                  },
                ]}
              >
                🐵
              </Animated.Text>
            ) : null}
          </View>
        ) : null}
      </TouchSurface>
    </PuzzleFrame>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  abs: { position: 'absolute' },
  rail: { position: 'absolute', width: 10, borderRadius: 5 },
  step: { borderWidth: 3, borderStyle: 'dashed' },
  glowStep: { borderColor: '#F5B400', borderStyle: 'solid', borderWidth: 5, backgroundColor: '#FFF4C2' },
  card: { position: 'absolute', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  glowCard: { borderColor: '#F5B400', borderWidth: 5, backgroundColor: '#FFF4C2' },
  face: { textAlign: 'center' },
  climber: { position: 'absolute', top: 0 },
});
