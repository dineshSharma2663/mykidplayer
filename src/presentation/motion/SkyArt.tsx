import { memo, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, Polygon, RadialGradient, Rect, Stop, LinearGradient as SvgGradient } from 'react-native-svg';

import { webStyle } from './webStyle';

/*
 * Hand-drawn sky scene for the Home banner: moon, planet, stars, clouds, balloons,
 * an aeroplane and flowers on rolling hills. On the web the pieces move with CSS
 * animations (compositor only, paused when `running` is false); on native they stay still.
 * Far, middle and near layers shift at different speeds as the page scrolls (parallax).
 */

// ---------- Drawings ----------

export function Cloud({ size = 80, tint = '#ffffff' }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 100 60">
      <Ellipse cx="52" cy="54" rx="40" ry="5" fill="#000" opacity={0.08} />
      <Circle cx="27" cy="36" r="15" fill={tint} />
      <Circle cx="50" cy="26" r="21" fill={tint} />
      <Circle cx="73" cy="35" r="16" fill={tint} />
      <Rect x="22" y="34" width="56" height="17" rx="8.5" fill={tint} />
      <Path d="M24 46 C40 52 62 52 78 45" stroke="#000" strokeOpacity={0.07} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Circle cx="43" cy="19" r="6" fill="#fff" opacity={0.7} />
    </Svg>
  );
}

export function Balloon({ size = 40, color = '#FF5A5F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * 1.65} viewBox="0 0 60 100">
      <Path d="M30 67 C25 76 35 84 29 98" stroke="#fff" strokeOpacity={0.7} strokeWidth="1.6" fill="none" />
      <Path d="M30 4 C14 4 6 18 6 30 C6 46 20 58 30 62 C40 58 54 46 54 30 C54 18 46 4 30 4 Z" fill={color} />
      <Path d="M30 4 C40 4 54 14 54 30 C54 46 40 58 30 62 C38 52 44 40 44 28 C44 16 38 8 30 4 Z" fill="#000" opacity={0.12} />
      <Ellipse cx="19" cy="21" rx="5" ry="9" fill="#fff" opacity={0.55} transform="rotate(-20 19 21)" />
      <Path d="M26 62 L34 62 L30 68 Z" fill={color} />
    </Svg>
  );
}

export function Moon({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="55%" stopColor="#FFF4C7" stopOpacity={0.35} />
          <Stop offset="100%" stopColor="#FFF4C7" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="50" fill="url(#moonGlow)" />
      <Circle cx="50" cy="50" r="27" fill="#FFF1B8" />
      <Circle cx="41" cy="42" r="6" fill="#EBD58E" />
      <Circle cx="60" cy="58" r="8" fill="#EBD58E" />
      <Circle cx="58" cy="37" r="3.5" fill="#EBD58E" />
      <Circle cx="40" cy="62" r="3" fill="#EBD58E" />
    </Svg>
  );
}

export function Planet({ size = 56, color = '#9480FF', ring = '#FFD666' }: { size?: number; color?: string; ring?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <SvgGradient id="planetFill" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
          <Stop offset="0.45" stopColor={color} />
          <Stop offset="1" stopColor={color} />
        </SvgGradient>
      </Defs>
      <G transform="rotate(-18 50 50)">
        <Ellipse cx="50" cy="50" rx="40" ry="11" stroke={ring} strokeWidth="5" fill="none" opacity={0.9} />
        <Circle cx="50" cy="50" r="21" fill="url(#planetFill)" />
        <Path d="M33 44 C42 41 58 41 67 44" stroke="#fff" strokeOpacity={0.35} strokeWidth="3" fill="none" strokeLinecap="round" />
        <Path d="M10 50 A40 11 0 0 0 90 50" stroke={ring} strokeWidth="5" fill="none" />
      </G>
    </Svg>
  );
}

export function Star({ size = 18, color = '#FFE27A' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12,1.5 14.9,8.6 22.5,9.2 16.7,14.1 18.5,21.6 12,17.6 5.5,21.6 7.3,14.1 1.5,9.2 9.1,8.6"
        fill={color}
        stroke={color}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <Circle cx="9.5" cy="10" r="1.6" fill="#fff" opacity={0.7} />
    </Svg>
  );
}

export function Sparkle({ size = 12, color = '#ffffff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0 Z" fill={color} />
    </Svg>
  );
}

export function Flower({ size = 26, petal = '#FF8FA6', center = '#FFD666' }: { size?: number; petal?: string; center?: string }) {
  const petals = [0, 72, 144, 216, 288].map((a) => {
    const r = (a * Math.PI) / 180;
    return { cx: 20 + Math.sin(r) * 7, cy: 17 - Math.cos(r) * 7 };
  });
  return (
    <Svg width={size} height={size * 1.5} viewBox="0 0 40 60">
      <Path d="M20 60 C20 48 22 38 20 24" stroke="#3E9B5C" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M20 46 C11 43 8 36 10 33 C17 35 20 40 20 46 Z" fill="#4DB870" />
      <Path d="M21 40 C29 37 32 31 30 28 C24 30 21 34 21 40 Z" fill="#4DB870" />
      {petals.map((p, i) => (
        <Circle key={i} cx={p.cx} cy={p.cy} r="6.5" fill={petal} />
      ))}
      <Circle cx="20" cy="17" r="5" fill={center} />
      <Circle cx="18.5" cy="15.5" r="1.5" fill="#fff" opacity={0.7} />
    </Svg>
  );
}

export function Plane({ size = 70, color = '#FF5A5F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * 0.45} viewBox="0 0 120 54">
      <Path d="M0 30 L18 30" stroke="#fff" strokeOpacity={0.6} strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
      <Path d="M22 26 L14 6 L28 6 L40 20 Z" fill={color} />
      <Path d="M18 28 C18 21 30 17 48 17 L92 17 C105 17 115 22 115 28 C115 34 105 38 92 38 L48 38 C30 38 18 35 18 28 Z" fill="#ffffff" />
      <Path d="M18 28 C30 34 70 37 115 30 C113 35 104 38 92 38 L48 38 C30 38 18 35 18 28 Z" fill="#000" opacity={0.08} />
      <Path d="M56 30 L78 30 L64 50 L50 50 Z" fill={color} />
      <Circle cx="70" cy="25" r="3.5" fill="#7FC8FF" />
      <Circle cx="82" cy="25" r="3.5" fill="#7FC8FF" />
      <Circle cx="94" cy="25" r="3.5" fill="#7FC8FF" />
      <Path d="M101 20 C107 21 111 24 112 27 L101 27 Z" fill="#7FC8FF" />
      <Ellipse cx="117" cy="28" rx="2.5" ry="10" fill="#fff" opacity={0.7} />
    </Svg>
  );
}

export function Rocket({ size = 34, color = '#FF5A5F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * 2} viewBox="0 0 40 80">
      <Path d="M13 52 C13 64 20 78 20 78 C20 78 27 64 27 52 Z" fill="#FF9F1C" />
      <Path d="M16 52 C16 60 20 70 20 70 C20 70 24 60 24 52 Z" fill="#FFE27A" />
      <Path d="M9 32 L1 52 L10 48 Z" fill={color} />
      <Path d="M31 32 L39 52 L30 48 Z" fill={color} />
      <Path d="M20 2 C31 12 32 28 31 50 L9 50 C8 28 9 12 20 2 Z" fill="#ffffff" />
      <Path d="M20 2 C31 12 32 28 31 50 L24 50 C26 30 25 14 20 2 Z" fill="#000" opacity={0.08} />
      <Path d="M20 2 C25 6 28 11 29 16 L11 16 C12 11 15 6 20 2 Z" fill={color} />
      <Circle cx="20" cy="28" r="6.5" fill={color} />
      <Circle cx="20" cy="28" r="4.5" fill="#7FC8FF" />
      <Circle cx="18.5" cy="26.5" r="1.5" fill="#fff" />
      <Rect x="12" y="48" width="16" height="5" rx="2" fill="#9AA3B8" />
    </Svg>
  );
}

export function ShootingStar({ size = 110 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.4} viewBox="0 0 120 48">
      <Defs>
        <SvgGradient id="tail" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={1} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </SvgGradient>
      </Defs>
      <Path d="M10 38 L118 4" stroke="url(#tail)" strokeWidth="3.5" strokeLinecap="round" />
      <Circle cx="10" cy="38" r="7" fill="#FFF6C2" opacity={0.35} />
      <Polygon points="10,30 12.2,35.6 18,36 13.4,39.6 15,45 10,42 5,45 6.6,39.6 2,36 7.8,35.6" fill="#FFE27A" />
    </Svg>
  );
}

function Hills({ back, front }: { back: string; front: string }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 70" preserveAspectRatio="none">
      <Path d="M0 38 C60 16 120 20 180 32 C240 44 300 14 400 26 L400 70 L0 70 Z" fill={back} />
      <Path d="M0 50 C80 34 160 42 220 52 C280 60 340 38 400 46 L400 70 L0 70 Z" fill={front} />
    </Svg>
  );
}

// ---------- Scene ----------

type Anim = 'twinkle' | 'bob' | 'drift' | 'fly' | 'rise' | 'sway' | 'glow';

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
        styles.piece,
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

function SkyArtBase({
  dark,
  accents,
  scrollY,
  running,
  enabled,
}: {
  dark: boolean;
  accents: string[];
  scrollY: Animated.Value;
  running: boolean;
  enabled: boolean;
}) {
  const a = (i: number) => accents[i % accents.length];
  const p = { running, enabled };
  const shift = (px: number) =>
    enabled
      ? { transform: [{ translateY: scrollY.interpolate({ inputRange: [0, 500], outputRange: [0, px], extrapolate: 'clamp' }) }] }
      : null;
  const star = dark ? '#FFE27A' : '#FFFFFF';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
      {/* Far layer: moon, planet, stars */}
      <Animated.View style={[StyleSheet.absoluteFill, shift(70)]}>
        <Piece at={{ top: -4, right: '6%' }} anim="glow" seconds={5} {...p}>
          <Moon size={86} />
        </Piece>
        <Piece at={{ top: 14, left: '30%' }} anim="bob" seconds={9} delay={1} {...p}>
          <Planet size={48} color={a(5)} ring={a(2)} />
        </Piece>
        {[
          { top: 10, left: '6%', s: 14, d: 0 },
          { top: 40, left: '18%', s: 10, d: 1.2 },
          { top: 8, left: '50%', s: 12, d: 0.6 },
          { top: 44, left: '62%', s: 9, d: 2 },
          { top: 20, left: '74%', s: 11, d: 1.6 },
          { top: 56, left: '90%', s: 13, d: 0.3 },
        ].map((s, i) => (
          <Piece key={i} at={{ top: s.top, left: s.left as `${number}%` }} anim="twinkle" seconds={2.6 + (i % 3)} delay={s.d} {...p}>
            {i % 2 ? <Sparkle size={s.s} color={star} /> : <Star size={s.s + 4} color={star} />}
          </Piece>
        ))}
      </Animated.View>

      {/* Middle layer: clouds, aeroplane */}
      <Animated.View style={[StyleSheet.absoluteFill, shift(40)]}>
        <Piece at={{ top: 22, left: '-4%' }} anim="drift" seconds={22} {...p}>
          <Cloud size={96} tint={dark ? '#E7E3FF' : '#ffffff'} />
        </Piece>
        <Piece at={{ top: 4, left: '56%' }} anim="drift" seconds={30} delay={3} {...p}>
          <Cloud size={64} tint={dark ? '#D8D2FF' : '#ffffff'} />
        </Piece>
        <Piece at={{ bottom: 34, right: '-6%' }} anim="drift" seconds={26} delay={6} {...p}>
          <Cloud size={80} tint={dark ? '#CFC8FF' : '#ffffff'} />
        </Piece>
        <Piece at={{ top: 30, left: '-20%' }} anim="fly" seconds={16} delay={1} {...p}>
          <Plane size={74} color={a(0)} />
        </Piece>
      </Animated.View>

      {/* Near layer: balloons, hills, flowers */}
      <Animated.View style={[StyleSheet.absoluteFill, shift(14)]}>
        <Piece at={{ bottom: 38, left: '5%' }} anim="rise" seconds={6} {...p}>
          <Balloon size={20} color={a(0)} />
        </Piece>
        <Piece at={{ bottom: 46, left: '12%' }} anim="rise" seconds={7.5} delay={1.4} {...p}>
          <Balloon size={16} color={a(4)} />
        </Piece>
        <Piece at={{ bottom: 40, right: '22%' }} anim="rise" seconds={6.8} delay={0.7} {...p}>
          <Balloon size={19} color={a(2)} />
        </Piece>
        <View style={styles.hills}>
          <Hills back={dark ? '#2C2A63' : '#A8E6C1'} front={dark ? '#3B2F72' : '#7FD3A0'} />
        </View>
        {[
          { left: '3%', petal: a(6), s: 22 },
          { left: '17%', petal: a(1), s: 18 },
          { left: '33%', petal: a(0), s: 20 },
          { left: '52%', petal: a(2), s: 17 },
          { left: '68%', petal: a(5), s: 22 },
          { left: '84%', petal: a(3), s: 19 },
          { left: '94%', petal: a(1), s: 16 },
        ].map((f, i) => (
          <Piece key={i} at={{ bottom: -4, left: f.left as `${number}%` }} anim="sway" seconds={3.5 + (i % 3)} delay={i * 0.4} {...p}>
            <Flower size={f.s} petal={f.petal} />
          </Piece>
        ))}
      </Animated.View>
    </View>
  );
}

export const SkyArt = memo(SkyArtBase);

const loop = { animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out', willChange: 'transform' };
const alt = { ...loop, animationDirection: 'alternate' };

// Keyframes must be declared in StyleSheet.create for react-native-web.
const styles = StyleSheet.create({
  piece: { position: 'absolute' },
  hills: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 62 },
  twinkle: webStyle({
    ...alt,
    animationKeyframes: [
      { '0%': { transform: 'scale(0.6) rotate(0deg)', opacity: 0.35 }, '100%': { transform: 'scale(1.1) rotate(20deg)', opacity: 1 } },
    ],
  }),
  bob: webStyle({ ...alt, animationKeyframes: [{ '0%': { transform: 'translateY(0px)' }, '100%': { transform: 'translateY(-10px)' } }] }),
  drift: webStyle({
    ...alt,
    animationTimingFunction: 'linear',
    animationKeyframes: [{ '0%': { transform: 'translateX(0px)' }, '100%': { transform: 'translateX(70px)' } }],
  }),
  fly: webStyle({
    ...loop,
    animationTimingFunction: 'linear',
    animationKeyframes: [
      {
        '0%': { transform: 'translate(0px, 0px) rotate(-4deg)' },
        '50%': { transform: 'translate(70vw, -16px) rotate(2deg)' },
        '100%': { transform: 'translate(140vw, 4px) rotate(-4deg)' },
      },
    ],
  }),
  rise: webStyle({
    ...alt,
    animationKeyframes: [{ '0%': { transform: 'translateY(0px) rotate(-5deg)' }, '100%': { transform: 'translateY(-16px) rotate(5deg)' } }],
  }),
  sway: webStyle({
    ...alt,
    transformOrigin: '50% 100%',
    animationKeyframes: [{ '0%': { transform: 'rotate(-7deg)' }, '100%': { transform: 'rotate(7deg)' } }],
  }),
  glow: webStyle({
    ...alt,
    animationKeyframes: [{ '0%': { transform: 'scale(0.96)', opacity: 0.85 }, '100%': { transform: 'scale(1.05)', opacity: 1 } }],
  }),
});
