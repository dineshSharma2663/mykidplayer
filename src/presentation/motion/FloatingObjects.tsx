import { memo, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { Balloon, Cloud, Plane, Rocket, ShootingStar, Sparkle, Star } from './SkyArt';
import { webStyle } from './webStyle';

/*
 * The busy sky behind the Home hero: clouds, two aeroplanes, rockets, shooting stars,
 * big balloons and twinkling stars. On the web they use CSS animations (handled by the
 * browser's compositor, no JavaScript per frame), only transform/opacity, and they
 * pause whenever `running` is false. Native apps show them still.
 */

type Anim = 'bob' | 'drift' | 'sway' | 'twinkle' | 'fly' | 'flyHigh' | 'launch' | 'shoot' | 'rise';

function Piece({
  at,
  anim,
  seconds,
  delay = 0,
  running,
  enabled,
  children,
}: {
  at: ViewStyle;
  anim: Anim;
  seconds: number;
  delay?: number;
  running: boolean;
  enabled: boolean;
  children: ReactNode;
}) {
  const moving = enabled && Platform.OS === 'web';
  return (
    <View
      style={[
        styles.item,
        at,
        moving ? styles[anim] : null,
        moving &&
          webStyle({ animationDuration: `${seconds}s`, animationDelay: `${delay}s`, animationPlayState: running ? 'running' : 'paused' }),
      ]}
    >
      {children}
    </View>
  );
}

const pct = (n: number) => `${n}%` as `${number}%`;

function FloatingObjectsBase({ running, enabled }: { running: boolean; enabled: boolean }) {
  const { colors } = useTheme();
  const a = (i: number) => colors.accents[i % colors.accents.length];
  const p = { running, enabled };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden importantForAccessibility="no-hide-descendants">
      {/* Clouds: faster now, and they travel further */}
      <Piece at={{ top: pct(4), left: pct(-6) }} anim="drift" seconds={11} {...p}>
        <Cloud size={92} />
      </Piece>
      <Piece at={{ top: pct(34), left: pct(52) }} anim="drift" seconds={14} delay={2} {...p}>
        <Cloud size={66} />
      </Piece>
      <Piece at={{ top: pct(70), left: pct(-4) }} anim="drift" seconds={12} delay={4} {...p}>
        <Cloud size={78} />
      </Piece>

      {/* Twinkling stars and sparkles */}
      {[
        { top: 10, left: 80, s: 22 },
        { top: 56, left: 22, s: 14 },
        { top: 22, left: 46, s: 12 },
        { top: 80, left: 70, s: 16 },
        { top: 44, left: 92, s: 12 },
      ].map((s, i) => (
        <Piece key={`s${i}`} at={{ top: pct(s.top), left: pct(s.left) }} anim="twinkle" seconds={2 + (i % 3) * 0.7} delay={i * 0.5} {...p}>
          {i % 2 ? <Sparkle size={s.s} /> : <Star size={s.s} />}
        </Piece>
      ))}

      {/* Shooting stars: a quick streak, then a pause */}
      <Piece at={{ top: pct(2), left: pct(70) }} anim="shoot" seconds={5} delay={0.5} {...p}>
        <ShootingStar size={110} />
      </Piece>
      <Piece at={{ top: pct(12), left: pct(38) }} anim="shoot" seconds={7} delay={3.2} {...p}>
        <ShootingStar size={80} />
      </Piece>

      {/* Two aeroplanes crossing at different heights and speeds */}
      <Piece at={{ top: pct(18), left: pct(-25) }} anim="fly" seconds={10} {...p}>
        <Plane size={78} color={a(0)} />
      </Piece>
      <Piece at={{ top: pct(62), left: pct(-25) }} anim="flyHigh" seconds={14} delay={5} {...p}>
        <Plane size={58} color={a(4)} />
      </Piece>

      {/* Rockets blasting off from the bottom */}
      <Piece at={{ bottom: -70, left: pct(12) }} anim="launch" seconds={7} delay={1} {...p}>
        <Rocket size={30} color={a(5)} />
      </Piece>
      <Piece at={{ bottom: -70, left: pct(78) }} anim="launch" seconds={9} delay={4.5} {...p}>
        <Rocket size={24} color={a(3)} />
      </Piece>

      {/* Bigger balloons that rise and sway faster */}
      <Piece at={{ top: pct(40), left: pct(86) }} anim="rise" seconds={3.2} {...p}>
        <Balloon size={42} color={a(0)} />
      </Piece>
      <Piece at={{ top: pct(52), left: pct(3) }} anim="rise" seconds={3.8} delay={0.6} {...p}>
        <Balloon size={36} color={a(2)} />
      </Piece>
      <Piece at={{ top: pct(60), left: pct(64) }} anim="rise" seconds={3.5} delay={1.2} {...p}>
        <Balloon size={32} color={a(5)} />
      </Piece>

      {/* A few friendly extras */}
      <Piece at={{ top: pct(22), left: pct(30) }} anim="sway" seconds={6} delay={0.8} {...p}>
        <Text style={{ fontSize: 28 }}>🪁</Text>
      </Piece>
      <Piece at={{ top: pct(78), left: pct(34) }} anim="bob" seconds={3} delay={1.6} {...p}>
        <Text style={{ fontSize: 22 }}>🦋</Text>
      </Piece>
    </View>
  );
}

export const FloatingObjects = memo(FloatingObjectsBase);

const loop = { animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out', willChange: 'transform' };
const alt = { ...loop, animationDirection: 'alternate' };
const linear = { ...loop, animationTimingFunction: 'linear' };

// Keyframes must be declared in StyleSheet.create for react-native-web.
const styles = StyleSheet.create({
  item: { position: 'absolute', opacity: 0.95 },
  bob: webStyle({ ...alt, animationKeyframes: [{ '0%': { transform: 'translateY(0px)' }, '100%': { transform: 'translateY(-18px)' } }] }),
  drift: webStyle({
    ...alt,
    animationTimingFunction: 'linear',
    animationKeyframes: [{ '0%': { transform: 'translateX(0px)' }, '100%': { transform: 'translateX(170px)' } }],
  }),
  sway: webStyle({
    ...alt,
    animationKeyframes: [
      { '0%': { transform: 'translate(0px,0px) rotate(-8deg)' }, '100%': { transform: 'translate(24px,-14px) rotate(8deg)' } },
    ],
  }),
  twinkle: webStyle({
    ...alt,
    animationKeyframes: [
      { '0%': { transform: 'scale(0.6) rotate(0deg)', opacity: 0.35 }, '100%': { transform: 'scale(1.15) rotate(18deg)', opacity: 1 } },
    ],
  }),
  fly: webStyle({
    ...linear,
    animationKeyframes: [
      {
        '0%': { transform: 'translate(0px, 0px) rotate(-3deg)' },
        '50%': { transform: 'translate(70vw, -14px) rotate(2deg)' },
        '100%': { transform: 'translate(140vw, 6px) rotate(-3deg)' },
      },
    ],
  }),
  flyHigh: webStyle({
    ...linear,
    animationKeyframes: [
      {
        '0%': { transform: 'translate(0px, 0px) rotate(-8deg)' },
        '100%': { transform: 'translate(140vw, -90px) rotate(-8deg)' },
      },
    ],
  }),
  launch: webStyle({
    ...loop,
    animationTimingFunction: 'ease-in',
    animationKeyframes: [
      {
        '0%': { transform: 'translate(0px, 0px) rotate(12deg)', opacity: 1 },
        '60%': { transform: 'translate(90px, -420px) rotate(18deg)', opacity: 1 },
        '61%': { transform: 'translate(90px, -420px) rotate(18deg)', opacity: 0 },
        '100%': { transform: 'translate(0px, 0px) rotate(12deg)', opacity: 0 },
      },
    ],
  }),
  shoot: webStyle({
    ...loop,
    animationTimingFunction: 'ease-out',
    animationKeyframes: [
      {
        '0%': { transform: 'translate(0px, 0px)', opacity: 0 },
        '4%': { transform: 'translate(-20px, 12px)', opacity: 1 },
        '22%': { transform: 'translate(-240px, 150px)', opacity: 0 },
        '100%': { transform: 'translate(-240px, 150px)', opacity: 0 },
      },
    ],
  }),
  rise: webStyle({
    ...alt,
    animationKeyframes: [{ '0%': { transform: 'translateY(0px) rotate(-6deg)' }, '100%': { transform: 'translateY(-60px) rotate(6deg)' } }],
  }),
});
