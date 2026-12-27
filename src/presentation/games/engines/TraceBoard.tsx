import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';

import type { TraceItem } from '@/domain/games/content/traceContent';
import { type Pt, resample, toPixels, TraceFollower } from '@/domain/games/trace';
import { sfx } from '@/platform/sfx';
import { useTheme } from '../../theme/ThemeProvider';
import { TouchSurface } from '../shell/TouchSurface';

const IDLE_HELP_MS = 5000;

/** Remembers when the child last made progress (for the helper finger). */
class ProgressClock {
  private at = Date.now();
  private finished = false;
  mark(): void {
    this.at = Date.now();
  }
  finish(): void {
    this.finished = true;
  }
  stuck(): boolean {
    return !this.finished && Date.now() - this.at > IDLE_HELP_MS;
  }

}

const pathOf = (pts: readonly Pt[]) => (pts.length ? `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}` : '');

/**
 * Trace a guide with a finger. Strokes are done one at a time in order. The colour
 * fills in as the finger follows the guide in the right direction (generous ~36 px
 * tolerance); progress never resets. After 5 s without progress a finger shows how.
 * Give it key={item.key} so a new item starts fresh.
 */
export function TraceBoard({ item, color, onDone }: { item: TraceItem; color: string; onDone: () => void }) {
  const t = useTheme();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [stroke, setStroke] = useState(0);
  const [done, setDone] = useState(0);
  const [help, setHelp] = useState(false);
  const [complete, setComplete] = useState(false);
  const [clock] = useState(() => new ProgressClock());
  const [follower] = useState(() => new TraceFollower());

  const size = Math.max(0, Math.min(box.width, box.height) - 24);
  const ox = (box.width - size) / 2;
  const oy = (box.height - size) / 2;
  const spacing = Math.max(5, size * 0.022);
  const tolerance = Math.max(32, size * 0.11);
  const lineW = Math.max(26, size * 0.1);

  const samples = useMemo(
    () => (size ? item.strokes.map((s) => resample(toPixels(s, size, ox, oy), spacing)) : []),
    [item, size, ox, oy, spacing],
  );

  // Show the helper finger when stuck.
  useEffect(() => {
    const id = setInterval(() => {
      if (clock.stuck()) setHelp(true);
    }, 1000);
    return () => clearInterval(id);
  }, [clock]);

  const cur = samples[stroke] ?? [];

  const onFinger = (p: { x: number; y: number }, fresh = false) => {
    if (complete || !cur.length) return;
    if (fresh) follower.reset();
    const next = follower.move(cur, done, p, tolerance, spacing);
    if (next === done) return;
    clock.mark();
    if (help) setHelp(false);
    if (next >= cur.length - 1) {
      // Stroke finished.
      sfx.chime();
      follower.reset();
      if (stroke + 1 < samples.length) {
        setStroke(stroke + 1);
        setDone(0);
      } else {
        setDone(cur.length);
        setComplete(true);
        clock.finish();
        setTimeout(onDone, 350);
      }
      return;
    }
    if (Math.floor(next / 6) > Math.floor(done / 6)) sfx.tap();
    setDone(next);
  };

  // Where to continue and which way to go.
  const here = cur[Math.min(done, cur.length - 1)];
  const ahead = cur[Math.min(done + 3, cur.length - 1)];
  const angle = here && ahead ? Math.atan2(ahead[1] - here[1], ahead[0] - here[0]) : 0;
  const arrowAt = cur[Math.min(done + Math.ceil(lineW / spacing) + 2, cur.length - 1)];
  const guide = t.dark ? 'rgba(255,255,255,0.14)' : 'rgba(80,60,160,0.10)';

  return (
    <TouchSurface style={styles.fill} onLayout={setBox} onStart={(p) => onFinger(p, true)} onMove={onFinger}>
      {size ? (
        <Svg width={box.width} height={box.height}>
          {/* Guides */}
          {samples.map((s, i) => (
            <G key={`g${i}`}>
              <Path d={pathOf(s)} stroke={guide} strokeWidth={lineW} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d={pathOf(s)} stroke={t.dark ? 'rgba(255,255,255,0.45)' : 'rgba(80,60,160,0.35)'} strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" fill="none" />
            </G>
          ))}
          {/* Traced so far */}
          {samples.slice(0, stroke).map((s, i) => (
            <Path key={`d${i}`} d={pathOf(s)} stroke={color} strokeWidth={lineW * 0.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ))}
          {done > 0 ? <Path d={pathOf(cur.slice(0, done + 1))} stroke={color} strokeWidth={lineW * 0.8} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
          {/* Stroke numbers */}
          {samples.length > 1
            ? samples.map((s, i) =>
                i >= stroke && s[0] ? (
                  <G key={`n${i}`}>
                    <Circle cx={s[0][0] - lineW * 0.7} cy={s[0][1] - lineW * 0.7} r={13} fill={t.colors.surface} stroke={color} strokeWidth={2} />
                    <SvgText x={s[0][0] - lineW * 0.7} y={s[0][1] - lineW * 0.7 + 5} fontSize={14} fontWeight="bold" fill={t.colors.text} textAnchor="middle">
                      {i + 1}
                    </SvgText>
                  </G>
                ) : null,
              )
            : null}
          {/* Direction arrow */}
          {!complete && arrowAt && done < cur.length - 3 ? (
            <Polygon
              points={`${arrowAt[0] + 14 * Math.cos(angle)},${arrowAt[1] + 14 * Math.sin(angle)} ${arrowAt[0] + 10 * Math.cos(angle + 2.3)},${arrowAt[1] + 10 * Math.sin(angle + 2.3)} ${arrowAt[0] + 10 * Math.cos(angle - 2.3)},${arrowAt[1] + 10 * Math.sin(angle - 2.3)}`}
              fill={t.colors.primary}
              opacity={0.8}
            />
          ) : null}
          {/* Green "start here" dot */}
          {!complete && here ? <Circle cx={here[0]} cy={here[1]} r={lineW * 0.42} fill="#2ECC71" stroke="#fff" strokeWidth={4} /> : null}
        </Svg>
      ) : null}
      {help && !complete && cur.length ? <HelperFinger path={cur.slice(done)} /> : null}
    </TouchSurface>
  );
}

/** A 👆 that glides along the part still to trace. */
function HelperFinger({ path }: { path: Pt[] }) {
  const [p] = useState(() => new Animated.Value(0));
  const pts = useMemo(() => {
    const step = Math.max(1, Math.floor(path.length / 24));
    const out = path.filter((_, i) => i % step === 0);
    if (out[out.length - 1] !== path[path.length - 1]) out.push(path[path.length - 1]);
    return out.length > 1 ? out : [path[0], path[0]];
  }, [path]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1, duration: 600 + pts.length * 70, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
        Animated.delay(500),
        Animated.timing(p, { toValue: 0, duration: 0, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [p, pts]);

  const input = pts.map((_, i) => i / (pts.length - 1));
  return (
    <Animated.View
      style={[
        styles.finger,
        {
          transform: [
            { translateX: p.interpolate({ inputRange: input, outputRange: pts.map((q) => q[0] - 8) }) },
            { translateY: p.interpolate({ inputRange: input, outputRange: pts.map((q) => q[1] - 4) }) },
          ],
        },
      ]}
    >
      <Text style={styles.fingerEmoji}>👆</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  finger: { position: 'absolute', left: 0, top: 0 },
  fingerEmoji: { fontSize: 40 },
});
