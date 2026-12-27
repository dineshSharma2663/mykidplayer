import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';

import { useServices } from '@/di/ContainerProvider';
import { DOT_PICTURES, type DotPicture, numberName } from '@/domain/games/content/traceContent';
import { distanceToPath } from '@/domain/games/trace';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Celebrate } from '../shell/Celebrate';
import { GameShell } from '../shell/GameShell';
import { LevelPicker } from '../shell/LevelPicker';
import { type Point, TouchSurface } from '../shell/TouchSurface';

/** Last pointer position, so a quick mouse/finger sweep over a dot still counts. */
class Trail {
  private last: Point | null = null;
  segment(p: Point, fresh: boolean): [number, number][] {
    const from = fresh || !this.last ? p : this.last;
    this.last = p;
    return [
      [from.x, from.y],
      [p.x, p.y],
    ];
  }
}

/** Game: connect numbered dots in order to reveal a picture. */
export function DotsGame() {
  const { gameProgress } = useServices();
  useStore(gameProgress);
  const [index, setIndex] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(false);
  const [earned, setEarned] = useState(false);

  const open = (i: number) => {
    setIndex(i);
    setFinished(false);
    setRound((r) => r + 1);
  };

  if (index === null) {
    return (
      <GameShell title="Connect Dots" instruction="Pick a picture! Join the dots to see what it is.">
        <LevelPicker
          items={DOT_PICTURES.map((p, i) => ({
            key: p.key,
            face: gameProgress.isDone('dots', p.key) ? p.emoji : String(i + 1),
            label: `Picture ${i + 1}`,
            done: gameProgress.isDone('dots', p.key),
          }))}
          onPick={open}
        />
      </GameShell>
    );
  }

  const pic = DOT_PICTURES[index];
  return (
    <GameShell
      title="Connect Dots"
      instruction="Start at number one, and slide your finger to the next number!"
      level={{ index, total: DOT_PICTURES.length }}
      onBack={() => setIndex(null)}
      overlay={
        finished ? (
          <Celebrate
            emoji={pic.emoji}
            title={`A ${pic.name}!`}
            speak={pic.say}
            earned={earned}
            onAgain={() => open(index)}
            onNext={() => (index + 1 < DOT_PICTURES.length ? open(index + 1) : setIndex(null))}
            nextLabel={index + 1 < DOT_PICTURES.length ? 'Next' : 'All done'}
          />
        ) : null
      }
    >
      <DotsBoard
        key={`${pic.key}-${round}`}
        pic={pic}
        onDone={async () => {
          setEarned(await gameProgress.complete('dots', pic.key));
          setTimeout(() => setFinished(true), 1200);
        }}
      />
    </GameShell>
  );
}

function DotsBoard({ pic, onDone }: { pic: DotPicture; onDone: () => void }) {
  const t = useTheme();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [reached, setReached] = useState(0); // dots joined so far (first tap = 1)
  const [finger, setFinger] = useState<Point | null>(null);
  const [pulse] = useState(() => new Animated.Value(0));
  const [reveal] = useState(() => new Animated.Value(0));
  const [trail] = useState(() => new Trail());
  const native = Platform.OS !== 'web';

  const size = Math.max(0, Math.min(box.width, box.height) - 32);
  const ox = (box.width - size) / 2;
  const oy = (box.height - size) / 2;
  const pts = pic.dots.map(([x, y]) => [ox + x * size, oy + y * size] as const);
  const n = pts.length;
  const complete = reached > n; // closing back to dot 1 counts as the last step
  const hitR = Math.max(34, size * 0.08);
  const dotR = Math.max(16, size * 0.04);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: native,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, native]);

  // The dot to reach next (after the last dot, back to the first to close the shape).
  const target = reached < n ? reached : 0;

  const touch = (p: Point, fresh = false) => {
    if (complete || !size) return;
    const moved = trail.segment(p, fresh);
    setFinger(reached > 0 ? p : null);
    const [tx, ty] = pts[target];
    if (distanceToPath(moved, tx, ty) > hitR) return;
    const next = reached + 1;
    setReached(next);
    if (next > n) {
      sfx.success();
      setFinger(null);
      Animated.timing(reveal, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.back(1.6)),
        useNativeDriver: native,
      }).start();
      onDone();
    } else {
      sfx.pop();
      voice.say(numberName(next));
    }
  };

  const from = reached > 0 ? pts[(reached - 1) % n] : null;
  const poly = pts.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <TouchSurface style={styles.fill} onLayout={setBox} onStart={(p) => touch(p, true)} onMove={touch} onEnd={() => setFinger(null)}>
      {/* Pulsing ring behind the next dot */}
      {size && !complete ? (
        <Animated.View
          style={[
            styles.ring,
            {
              left: pts[target][0] - dotR * 2,
              top: pts[target][1] - dotR * 2,
              width: dotR * 4,
              height: dotR * 4,
              borderRadius: dotR * 2,
              backgroundColor: `${pic.color}40`,
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.9, 0.3],
              }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.6, 1],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {size ? (
        <View style={StyleSheet.absoluteFill}>
          <Svg width={box.width} height={box.height}>
            {complete ? <Polygon points={poly} fill={`${pic.color}55`} stroke={pic.color} strokeWidth={8} strokeLinejoin="round" /> : null}
            {/* Lines joined so far */}
            {!complete
              ? pts
                  .slice(1, reached)
                  .map(([x, y], i) => <Line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={x} y2={y} stroke={pic.color} strokeWidth={8} strokeLinecap="round" />)
              : null}
            {/* Rubber band to the finger */}
            {from && finger && !complete ? (
              <Line
                x1={from[0]}
                y1={from[1]}
                x2={finger.x}
                y2={finger.y}
                stroke={pic.color}
                strokeWidth={6}
                strokeDasharray="10 8"
                strokeLinecap="round"
                opacity={0.7}
              />
            ) : null}
            {/* Dots */}
            {pts.map(([x, y], i) => {
              const done = i < reached;
              const isNext = !complete && i === target;
              return (
                <G key={`d${i}`}>
                  <Circle
                    cx={x}
                    cy={y}
                    r={dotR}
                    fill={done ? pic.color : isNext ? '#2ECC71' : t.colors.surface}
                    stroke={done ? '#fff' : pic.color}
                    strokeWidth={3}
                  />
                  <SvgText
                    x={x}
                    y={y + dotR * 0.38}
                    fontSize={dotR * 1.05}
                    fontWeight="bold"
                    fill={done || isNext ? '#fff' : t.colors.text}
                    textAnchor="middle"
                  >
                    {i + 1}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
        </View>
      ) : null}
      {complete ? (
        <Animated.Text
          style={[
            styles.emoji,
            {
              left: box.width / 2 - 60,
              top: box.height / 2 - 60,
              opacity: reveal,
              transform: [
                {
                  scale: reveal.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.2, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {pic.emoji}
        </Animated.Text>
      ) : null}
    </TouchSurface>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  ring: { position: 'absolute' },
  emoji: {
    position: 'absolute',
    fontSize: 96,
    width: 120,
    height: 120,
    textAlign: 'center',
    lineHeight: 120,
  },
});
